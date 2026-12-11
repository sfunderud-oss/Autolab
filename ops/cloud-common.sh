#!/usr/bin/env bash
# Verdier som skal være identiske i Cloud Shell og GitHub Actions.
readonly cloud_project=autolab-517021 cloud_region=europe-west3 cloud_service=autolab
# shellcheck disable=SC2034
readonly cloud_origin=https://autolab-804438723447.europe-west3.run.app
readonly cloud_database=autolab cloud_repository=autolab-images cloud_secret=autolab-teacher-hash
readonly cloud_admin_secret=autolab-admin-hash
# Brukes av installasjonen og GitHub-jobben som leser denne filen.
# shellcheck disable=SC2034
readonly release_branch=autolab-release github_repository=sfunderud-oss/Autolab
readonly cloud_registry="$cloud_region-docker.pkg.dev"
readonly cloud_image="$cloud_registry/$cloud_project/$cloud_repository/autolab"
readonly runtime_account="autolab-runtime@$cloud_project.iam.gserviceaccount.com"
# shellcheck disable=SC2034
readonly deploy_account="autolab-github@$cloud_project.iam.gserviceaccount.com"
# shellcheck disable=SC2034
readonly report_account="autolab-pilot-sheets@$cloud_project.iam.gserviceaccount.com"
# shellcheck disable=SC2034
readonly scheduler_account="autolab-pilot-job@$cloud_project.iam.gserviceaccount.com"

fail() { printf 'Stoppet: %s\n' "$*" >&2; exit 1; }
cloud() { gcloud --quiet --project="$cloud_project" "$@"; }
run() { cloud run "$@" --region="$cloud_region"; }

# Fravær må komme fra en vellykket liste, aldri fra tekst på stderr.
resource_present() {
  local field=$1 expected=$2 inventory
  shift 2
  inventory=$("$@" --format=json) || return
  jq -ers --arg name "$expected" "
    if length == 1 and (.[0] | type == \"array\" and all(.[]; ($field | type) == \"string\"))
    then (.[0] | any(.[]; ($field) == \$name) | tostring)
    else error(\"Ugyldig ressursliste fra gcloud\") end
  " <<< "$inventory"
}

cloud_version() {
  jq -er '.version | select(type == "string" and test("^[0-9]{1,4}\\.[0-9]{1,4}\\.[0-9]{1,4}$"))' package.json
}

service_access() {
  local spec=$1 policy
  jq -e '.metadata.annotations["run.googleapis.com/invoker-iam-disabled"] != "true"' <<< "$spec" >/dev/null ||
    fail 'Cloud Run krever ikke IAM-invokering for denne tjenesten.'
  policy=$(run services get-iam-policy "$cloud_service" --format=json) || return
  jq -er '
    if type != "object" or ((.bindings // []) | type) != "array" then error("Ugyldig IAM-policy")
    elif any(.bindings[]?.members[]?; . == "allAuthenticatedUsers") then error("Uventet generell Google-tilgang")
    else [.bindings[]? | select(any(.members[]?; . == "allUsers"))]
      | if length == 0 then "private"
        elif length == 1 and .[0].role == "roles/run.invoker" and .[0].condition == null then "public"
        else error("Uventet offentlig rolle eller betingelse") end
    end' <<< "$policy"
}

local_config() {
  local config=$1 origin=$2 audience=${3:-either}
  jq -e --arg origin "$origin" --arg project "$cloud_project" --arg database "$cloud_database" \
    --arg runtime "$runtime_account" --arg secret "$cloud_secret" --arg admin "$cloud_admin_secret" --arg audience "$audience" '
    .spec as $spec | $spec.serviceAccountName == $runtime and ($spec.containers | length) == 1
    and ($spec.containers[0].env | map({key: .name, value: .}) | from_entries | (
      .AUTOLAB_ENV.value == "LOCAL" and (.AUTOLAB_AUDIENCE.value == "all"
        or ($audience == "either" and .AUTOLAB_AUDIENCE.value == "teachers"))
      and .AUTOLAB_PROJECT_ID.value == $project and .AUTOLAB_DATABASE_ID.value == $database
      and .AUTOLAB_ORIGIN.value == $origin
      and .AUTOLAB_TEACHER_HASH.valueFrom.secretKeyRef.name == $secret
      and (.AUTOLAB_TEACHER_HASH.valueFrom.secretKeyRef.key | test("^[1-9][0-9]*$"))
      and (if has("AUTOLAB_ADMIN_HASH") then .AUTOLAB_ADMIN_HASH.valueFrom.secretKeyRef.name == $admin
        and (.AUTOLAB_ADMIN_HASH.valueFrom.secretKeyRef.key | test("^[1-9][0-9]*$")) else true end)
      and (has("AUTOLAB_SHEET_ID") or has("AUTOLAB_SHEETS_EMAIL") or has("AUTOLAB_SCHEDULER_EMAIL")
        or has("AUTOLAB_RELEASE") or has("AUTOLAB_PILOT_CLASS") or has("AUTOLAB_PILOT_STATE") | not)
    ))' <<< "$config" >/dev/null || fail 'Avvik i lokal driftsmodus, adresse, kjøretidskonto eller hemmelighet.'
}

central_config() {
  local config=$1 state=$2
  [[ $state == paused || $state == active ]] || fail 'Ukjent pilottilstand.'
  jq -e --arg origin "$cloud_origin" --arg project "$cloud_project" --arg database "$cloud_database" \
    --arg runtime "$runtime_account" --arg secret "$cloud_secret" --arg admin "$cloud_admin_secret" \
    --arg reporter "$report_account" --arg scheduler "$scheduler_account" --arg state "$state" '
    .spec as $spec | $spec.serviceAccountName == $runtime and ($spec.containers | length) == 1
    and ($spec.containers[0].env | map({key: .name, value: .}) | from_entries | (
      .AUTOLAB_ENV.value == "PROD" and .AUTOLAB_AUDIENCE.value == "all" and .AUTOLAB_RELEASE.value == "approved"
      and .AUTOLAB_PILOT_CLASS.value == "2AUTB" and .AUTOLAB_PILOT_STATE.value == $state
      and .AUTOLAB_PROJECT_ID.value == $project and .AUTOLAB_DATABASE_ID.value == $database
      and .AUTOLAB_ORIGIN.value == $origin and .AUTOLAB_SHEETS_EMAIL.value == $reporter
      and .AUTOLAB_SCHEDULER_EMAIL.value == $scheduler
      and (.AUTOLAB_SHEET_ID.value | test("^[A-Za-z0-9_-]{25,100}$"))
      and .AUTOLAB_TEACHER_HASH.valueFrom.secretKeyRef.name == $secret
      and (.AUTOLAB_TEACHER_HASH.valueFrom.secretKeyRef.key | test("^[1-9][0-9]*$"))
      and .AUTOLAB_ADMIN_HASH.valueFrom.secretKeyRef.name == $admin
      and (.AUTOLAB_ADMIN_HASH.valueFrom.secretKeyRef.key | test("^[1-9][0-9]*$"))
    ))' <<< "$config" >/dev/null || fail 'Avvik i pilotklasse, driftsmodus, rapportkonto, database eller hemmelighet.'
}

active_revision() {
  jq -er '[.status.traffic[]? | select(.percent == 100 and (.tag // "") == "").revisionName]
    | select(length == 1) | .[0] | strings' <<< "$1"
}

revision_value() {
  jq -er --arg name "$2" '.spec.containers[0].env[] | select(.name == $name) | .value' <<< "$1"
}

registry_runtime_image() {
  local image=$1 manifest=$2 digest
  digest=$(jq -er --arg published "${image##*@}" '
    if .schemaVersion != 2 then error("Ukjent manifestversjon")
    elif .mediaType == "application/vnd.oci.image.index.v1+json"
      or .mediaType == "application/vnd.docker.distribution.manifest.list.v2+json" then
      [.manifests[] | select(.platform.os == "linux" and .platform.architecture == "amd64") | .digest]
      | if length == 1 then .[0] else error("Bildeindeksen må ha ett linux/amd64-bilde") end
    elif .mediaType == "application/vnd.oci.image.manifest.v1+json"
      or .mediaType == "application/vnd.docker.distribution.manifest.v2+json" then $published
    else error("Ukjent type containermanifest") end
    | select(type == "string" and test("^sha256:[0-9a-f]{64}$"))
  ' <<< "$manifest") || return
  printf '%s@%s\n' "${image%@*}" "$digest"
}

revision_has_image() {
  local config=$1 image=$2
  jq -e --arg digest "${image##*@}" '
    any(.status.conditions[]?; .type == "Ready" and (.status == "True" or .status == true))
    and ([.status.containerStatuses[0].imageDigest, .status.imageDigest]
      | map(select(type == "string" and length > 0))
      | length > 0 and all(.[]; (split("@") | last) == $digest))
  ' <<< "$config" >/dev/null
}

http_status() {
  local expected=$1 url=$2 status
  shift 2
  status=$(curl -q -sS --max-time 20 -o /dev/null -w '%{http_code}' "$@" "$url") || return
  if [[ $status != "$expected" ]]; then
    printf 'Forventet HTTP %s, fikk %s på %s\n' "$expected" "$status" "$url" >&2
    return 1
  fi
}

verify_public_site() {
  local origin=$1 version=$2 mode=${3:-LOCAL} page route body base="$1/Autolab/"
  body=$(curl -q -fsS --max-time 20 "$base") || return
  if [[ $body != *"AutoLab $version · Oppdatert "* ]]; then
    printf 'Forsiden viser ikke forventet versjon %s.\n' "$version" >&2
    return 1
  fi
  for page in maaleteknikk.html motorvern.html frekvens.html prosess.html systemer.html progresjon.html; do
    http_status 200 "$base$page" || return
  done
  http_status 401 "${base}api/teacher/session" || return
  http_status 200 "${base}laerer.html" || return
  if [[ $mode == PROD ]]; then
    body=$(curl -q -fsS --max-time 20 "${base}data-config.js") || return
    [[ $body == *'"mode":"central"'* && $body == *'"environment":"PROD"'* ]] || return 1
    for route in student/session teacher/classes teacher/export teacher/classes/2AUTB/statistics; do
      http_status 401 "${base}api/$route" || return
    done
    if [[ $body == *'"usage":true'* ]]; then
      http_status 401 "${base}api/teacher/usage" || return
      http_status 400 "${base}api/usage" --header "Origin: $origin" \
        --header 'Content-Type: application/json' --data '{}' || return
    fi
    http_status 403 "${base}api/export" --data '{}'
    return
  fi
  for route in events student/login teacher/classes export; do
    http_status 404 "${base}api/$route" --header "Origin: $origin" \
      --header 'Content-Type: application/json' --data '{}' || return
  done
}

wait_public_site() {
  local attempt
  for attempt in 1 2 3 4 5; do
    if verify_public_site "$@"; then return 0; fi
    if (( attempt < 5 )); then sleep 4; fi
  done
  return 1
}

wait_export_marker() {
  local document=$1 revision=$2 since=$3 response=$4 http_code
  # Vent gjennom en hel femminutters syklus, med margin for forsinket utsending.
  local deadline=$((SECONDS + 420))
  while (( SECONDS < deadline )); do
    http_code=$(cloud auth print-access-token | sed 's/^/Authorization: Bearer /' |
      curl -q -sS --max-time 15 -H @- -o "$response" -w '%{http_code}' \
        "https://firestore.googleapis.com/v1/projects/$cloud_project/databases/$cloud_database/documents/exporter/$document") ||
      fail 'Kunne ikke lese eksportstatus i Firestore.'
    case $http_code in
      200)
        if jq -e --arg revision "$revision" --arg since "$since" '
          .fields.revision.stringValue == $revision
          and (.fields.lastSuccess.integerValue | tonumber) >= ($since | tonumber)
        ' "$response" >/dev/null; then return 0; fi
        ;;
      404) ;;
      *) fail "Firestore-kontroll feilet med HTTP $http_code." ;;
    esac
    sleep 10
  done
  return 1
}

push_image() {
  local source=$1 tag=$2 digest attempt
  cloud auth print-access-token | docker login --username oauth2accesstoken --password-stdin "$cloud_registry" >&2
  docker tag "$source" "$cloud_image:$tag"
  docker push "$cloud_image:$tag" >&2
  for attempt in 1 2 3 4 5; do
    digest=$(cloud artifacts docker images describe "$cloud_image:$tag" --format='value(image_summary.digest)') || return
    if [[ $digest =~ ^sha256:[a-f0-9]{64}$ ]]; then
      printf '%s@%s\n' "$cloud_image" "$digest"
      return
    fi
    if (( attempt < 5 )); then sleep 2; fi
  done
  fail 'Artifact Registry bekreftet ingen gyldig bildedigest.'
}
