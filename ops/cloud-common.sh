#!/usr/bin/env bash
# Verdier som skal være identiske i Cloud Shell og GitHub Actions.
readonly cloud_project=autolab-517021 cloud_region=europe-west3 cloud_service=autolab
readonly cloud_database=autolab cloud_repository=autolab-images cloud_secret=autolab-teacher-hash
# Brukes av installasjonen og GitHub-jobben som leser denne filen.
# shellcheck disable=SC2034
readonly release_branch=autolab-release github_repository=sfunderud-oss/Autolab
readonly cloud_registry="$cloud_region-docker.pkg.dev"
readonly cloud_image="$cloud_registry/$cloud_project/$cloud_repository/autolab"
readonly runtime_account="autolab-runtime@$cloud_project.iam.gserviceaccount.com"
# shellcheck disable=SC2034
readonly deploy_account="autolab-github@$cloud_project.iam.gserviceaccount.com"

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

private_service() {
  local spec=$1 policy
  jq -e '.metadata.annotations["run.googleapis.com/invoker-iam-disabled"] != "true"' <<< "$spec" >/dev/null ||
    fail 'Cloud Run krever ikke IAM-invokering for denne tjenesten.'
  policy=$(run services get-iam-policy "$cloud_service" --format=json)
  jq -e '[.bindings[]?.members[]? | select(. == "allUsers" or . == "allAuthenticatedUsers")] | length == 0' <<< "$policy" >/dev/null ||
    fail 'Tjenestens IAM-policy inneholder offentlig eller generell Google-tilgang.'
}

local_config() {
  local config=$1 origin=$2
  jq -e --arg origin "$origin" --arg project "$cloud_project" --arg database "$cloud_database" \
    --arg runtime "$runtime_account" --arg secret "$cloud_secret" '
    .spec as $spec | $spec.serviceAccountName == $runtime and ($spec.containers | length) == 1
    and ($spec.containers[0].env | map({key: .name, value: .}) | from_entries | (
      .AUTOLAB_ENV.value == "LOCAL" and .AUTOLAB_AUDIENCE.value == "teachers"
      and .AUTOLAB_PROJECT_ID.value == $project and .AUTOLAB_DATABASE_ID.value == $database
      and .AUTOLAB_ORIGIN.value == $origin
      and .AUTOLAB_TEACHER_HASH.valueFrom.secretKeyRef.name == $secret
      and (.AUTOLAB_TEACHER_HASH.valueFrom.secretKeyRef.key | test("^[1-9][0-9]*$"))
      and (has("AUTOLAB_SHEET_ID") or has("AUTOLAB_SHEETS_EMAIL") or has("AUTOLAB_SCHEDULER_EMAIL") | not)
    ))' <<< "$config" >/dev/null || fail 'Avvik i lokal driftsmodus, adresse, kjøretidskonto eller hemmelighet.'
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
