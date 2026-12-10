#!/usr/bin/env bash
set -Eeuo pipefail
shopt -s inherit_errexit
umask 077
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
source ops/cloud-common.sh

[[ $# == 2 && $1 =~ ^[A-Za-z0-9_-]{25,100}$ && $2 =~ ^[A-Za-z0-9_-]{25,100}$ && $1 != "$2" ]] ||
  fail 'Oppgi ID for produksjonsarket og et separat syntetisk kontrollark, i den rekkefølgen.'
live_sheet=$1 test_sheet=$2
for binary in gcloud gh git jq curl node; do command -v "$binary" >/dev/null || fail "Mangler $binary i Cloud Shell."; done
[[ $(git remote get-url origin) =~ ^https://github\.com/sfunderud-oss/Autolab(\.git)?$ && -z $(git status --porcelain) ]] ||
  fail 'Bruk en ren arbeidskopi fra AutoLabs GitHub-repo.'
sha=$(git rev-parse HEAD)
latest() { git ls-remote --heads origin "refs/heads/$release_branch" | cut -f1; }
[[ $(latest) == "$sha" ]] || fail 'Kjør fra nyeste commit på utgivelsesgrenen.'
[[ $(gh api "repos/$github_repository/branches/$release_branch" --jq '.protected') == true ]] || fail 'Utgivelsesgrenen må være beskyttet.'
runs=$(gh api "repos/$github_repository/actions/workflows/playwright.yml/runs?branch=$release_branch&event=push&head_sha=$sha&per_page=20")
workflow_run=$(jq -er --arg sha "$sha" '[.workflow_runs[] | select(.head_sha == $sha and .conclusion == "success")][0].id | numbers' <<< "$runs") ||
  fail 'Vent på grønn utrulling av denne commiten fra utgivelsesgrenen.'
jobs=$(gh api "repos/$github_repository/actions/runs/$workflow_run/jobs")
jq -e 'any(.jobs[]; .name == "browser-tests" and .conclusion == "success")
  and any(.jobs[]; .name == "cloud-run" and .conclusion == "success")' <<< "$jobs" >/dev/null ||
  fail 'Testene og Cloud Run-utrullingen må være fullført.'

spec=$(run services describe "$cloud_service" --format=json)
[[ $(jq -r '.metadata.labels["managed-by"]' <<< "$spec") == autolab && $(service_access "$spec") == public ]] ||
  fail 'Forventet offentlig AutoLab-tjeneste.'
active=$(active_revision "$spec") || fail 'Tjenesten må ha én aktiv revisjon med all trafikk.'
active_spec=$(run revisions describe "$active" --format=json)
[[ $(revision_value "$active_spec" AUTOLAB_SOURCE_SHA) == "$sha" ]] || fail 'Den testede commiten er ikke aktiv på Cloud Run.'
version=$(revision_value "$active_spec" AUTOLAB_VERSION)
mode=$(revision_value "$active_spec" AUTOLAB_ENV)
schedule=autolab-pilot-export
export_url="$cloud_origin/Autolab/api/export"

check_schedule() {
  local job
  job=$(cloud scheduler jobs describe "$schedule" --location="$cloud_region" --format=json) || return
  jq -e --arg url "$export_url" --arg audience "$cloud_origin" --arg account "$scheduler_account" '
    .httpTarget.uri == $url and .httpTarget.httpMethod == "POST"
    and .httpTarget.oidcToken.audience == $audience and .httpTarget.oidcToken.serviceAccountEmail == $account
    and .schedule == "*/5 * * * *" and .timeZone == "Europe/Oslo" and .state == "ENABLED"
  ' <<< "$job" >/dev/null || fail 'Eksportjobben avviker fra AutoLab-oppsettet.'
}

if [[ $mode == PROD ]]; then
  state=$(revision_value "$active_spec" AUTOLAB_PILOT_STATE)
  [[ $state == active || $state == paused ]] || fail 'Ukjent pilottilstand.'
  central_config "$active_spec" "$state"
  [[ $(revision_value "$active_spec" AUTOLAB_SHEET_ID) == "$live_sheet" ]] || fail 'Produksjonsarket er et annet enn det aktive arket.'
  if [[ $state == active ]]; then
    check_schedule
    wait_public_site "$cloud_origin" "$version" PROD
    printf 'Sentral innsamling for 2AUTB er allerede aktiv på %s/Autolab/.\n' "$cloud_origin"
    exit 0
  fi
else
  local_config "$active_spec" "$cloud_origin" all
  if ! jq -e 'any(.spec.containers[0].env[]; .name == "AUTOLAB_ADMIN_HASH")' <<< "$active_spec" >/dev/null; then
    bash ops/admin-key.sh --approved
    active=$(active_revision "$(run services describe "$cloud_service" --format=json)")
    active_spec=$(run revisions describe "$active" --format=json)
    local_config "$active_spec" "$cloud_origin" all
    [[ $(revision_value "$active_spec" AUTOLAB_SOURCE_SHA) == "$sha" ]] || fail 'Aktiv revisjon er endret.'
  fi
fi
digest=$(jq -er '.status.containerStatuses[0].imageDigest // .status.imageDigest' <<< "$active_spec")
[[ ${digest##*@} =~ ^sha256:[a-f0-9]{64}$ ]] || fail 'Cloud Run mangler gyldig bildedigest.'
image="$cloud_image@${digest##*@}"
revision_has_image "$active_spec" "$image" || fail 'Den aktive containeren er ikke klar.'

scratch=$(mktemp -d)
suffix="$(date +%s)-$BASHPID"
check_job="autolab-pilot-qa-$suffix"
owned_job='' rollback='' candidate=''
cleanup() {
  local status=$? live_revision
  trap - EXIT
  if (( status != 0 )) && [[ -n $candidate && -n $rollback ]]; then
    if live_revision=$(active_revision "$(run services describe "$cloud_service" --format=json)") && [[ $live_revision == "$candidate" ]]; then
      run services update-traffic "$cloud_service" --to-revisions="$rollback=100" >&2 ||
        printf 'Automatisk tilbakeføring feilet. Trafikken må kontrolleres i Cloud Run.\n' >&2
    fi
  fi
  if [[ -n $owned_job ]]; then
    run jobs delete "$owned_job" >&2 || printf 'Midlertidig kontrolljobb kunne ikke fjernes: %s\n' "$owned_job" >&2
  fi
  rm -rf -- "$scratch"
  exit "$status"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

run jobs create "$check_job" --image="$image" --service-account="$runtime_account" --command=node \
  --args=server/pilot-check.js --tasks=1 --parallelism=1 --max-retries=0 --task-timeout=180s \
  --set-env-vars="AUTOLAB_SHEET_ID=$live_sheet,AUTOLAB_CHECK_SHEET_ID=$test_sheet,AUTOLAB_VERSION=$version"
owned_job=$check_job
if ! run jobs execute "$check_job" --wait; then
  cloud logging read "resource.type=cloud_run_job AND resource.labels.job_name=$check_job AND textPayload:\"Syntetisk kontroll\"" \
    --freshness=10m --limit=5 --format='value(textPayload)' || true
  fail 'Den syntetiske kontrollen feilet. Overgangen er stoppet.'
fi
run jobs delete "$owned_job"
owned_job=

promote() {
  local name=$1 previous=$2 current
  [[ $(latest) == "$sha" ]] || fail 'Utgivelsesgrenen flyttet seg. Kjør fra nyeste utgivelse.'
  current=$(run services describe "$cloud_service" --format=json)
  [[ $(active_revision "$current") == "$previous" && $(service_access "$current") == public ]] ||
    fail 'Tilgang eller trafikk er endret. Overgangen er stoppet.'
  run services update-traffic "$cloud_service" --to-revisions="$name=100"
  [[ $(active_revision "$(run services describe "$cloud_service" --format=json)") == "$name" ]] ||
    fail 'Den klargjorte revisjonen mottar ikke all trafikk.'
  wait_public_site "$cloud_origin" "$version" PROD
}

stage() {
  local revision=$1 state=$2 config references
  run deploy "$cloud_service" --image="$image" --revision-suffix="${revision#"$cloud_service-"}" --no-traffic \
    --update-env-vars="AUTOLAB_ENV=PROD,AUTOLAB_RELEASE=approved,AUTOLAB_PILOT_CLASS=2AUTB,AUTOLAB_PILOT_STATE=$state,AUTOLAB_SHEET_ID=$live_sheet,AUTOLAB_SHEETS_EMAIL=$report_account,AUTOLAB_SCHEDULER_EMAIL=$scheduler_account"
  config=$(run revisions describe "$revision" --format=json)
  central_config "$config" "$state"
  references='[.spec.containers[0].env[] | select(.name | IN("AUTOLAB_TEACHER_HASH", "AUTOLAB_ADMIN_HASH", "AUTOLAB_VERSION", "AUTOLAB_UPDATED", "AUTOLAB_SOURCE_SHA"))] | sort_by(.name)'
  [[ $(revision_value "$config" AUTOLAB_SHEET_ID) == "$live_sheet" &&
      $(jq -ce "$references" <<< "$config") == "$(jq -ce "$references" <<< "$active_spec")" ]] ||
    fail 'Ny revisjon peker på feil ark, hemmelighet eller utgivelse.'
  revision_has_image "$config" "$image" || fail 'Ny revisjon ble ikke klar med den testede containeren.'
}

wait_export() {
  local document=$1 revision=$2 start_code http_code attempt
  start_code=$(( $(date +%s) * 1000 ))
  cloud scheduler jobs run "$schedule" --location="$cloud_region"
  for (( attempt=1; attempt<=20; attempt++ )); do
    http_code=$(cloud auth print-access-token | sed 's/^/Authorization: Bearer /' |
      curl -q -sS --max-time 15 -H @- -o "$scratch/marker.json" -w '%{http_code}' \
        "https://firestore.googleapis.com/v1/projects/$cloud_project/databases/$cloud_database/documents/exporter/$document")
    case $http_code in
      200)
        if jq -e --arg revision "$revision" --argjson since "$start_code" '
          .fields.revision.stringValue == $revision and (.fields.lastSuccess.integerValue | tonumber) >= $since
        ' "$scratch/marker.json" >/dev/null; then return 0; fi
        ;;
      404) ;;
      *) fail "Firestore-kontroll feilet med HTTP $http_code." ;;
    esac
    sleep 5
  done
  fail "Planlagt eksport ble ikke bekreftet for revisjon $revision."
}

paused=$active
if [[ $mode == LOCAL ]]; then
  paused="$cloud_service-pilot-pause-$suffix"
  stage "$paused" paused
  candidate=$paused rollback=$active
  promote "$paused" "$active"
fi
present=$(resource_present '.name | split("/") | last' "$schedule" cloud scheduler jobs list --location="$cloud_region")
if [[ $present == false ]]; then
  cloud scheduler jobs create http "$schedule" --location="$cloud_region" --uri="$export_url" \
    --http-method=POST --oidc-service-account-email="$scheduler_account" --oidc-token-audience="$cloud_origin" \
    --schedule='*/5 * * * *' --time-zone=Europe/Oslo --attempt-deadline=30s
fi
check_schedule
wait_export preflight "$paused"

next="$cloud_service-pilot-active-$suffix"
stage "$next" active
# Ved feil etter åpning, stans innsending på den sjekkede, pauserte revisjonen.
candidate=$next rollback=$paused
promote "$next" "$paused"
wait_export status "$next"
rollback=
printf '2AUTB AKTIV. Lærerstatistikk og automatisk Sheets-eksport bekreftet.\n%s/Autolab/laerer.html\n' "$cloud_origin"
