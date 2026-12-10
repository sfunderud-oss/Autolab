#!/usr/bin/env bash
set -Eeuo pipefail
shopt -s inherit_errexit
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
source ops/cloud-common.sh

[[ ${GITHUB_REPOSITORY:-} == "$github_repository" && ${GITHUB_EVENT_NAME:-} == push &&
    ${GITHUB_REF:-} == "refs/heads/$release_branch" && ${GITHUB_SHA:-} =~ ^[a-f0-9]{40}$ &&
    ${GITHUB_RUN_ID:-} =~ ^[0-9]+$ && ${GITHUB_RUN_ATTEMPT:-} =~ ^[0-9]+$ &&
    ${GITHUB_RUN_NUMBER:-} =~ ^[1-9][0-9]{0,3}$ ]] || fail 'Uventet GitHub-kontekst.'
[[ $(git rev-parse HEAD) == "$GITHUB_SHA" ]] || fail 'Testet commit og arbeidskopi er ulike.'

spec=$(run services describe "$cloud_service" --format=json)
access=$(service_access "$spec")
[[ $(jq -r '.metadata.labels["managed-by"]' <<< "$spec") == autolab ]] || fail 'Tjenesten er ikke merket for AutoLab.'
active=$(active_revision "$spec") ||
  fail 'Tjenesten må ha én aktiv, navngitt revisjon med 100 % trafikk.'
template=$(jq '.spec.template' <<< "$spec")
active_spec=$(run revisions describe "$active" --format=json)
mode=$(revision_value "$active_spec" AUTOLAB_ENV)
template_mode=$(revision_value "$template" AUTOLAB_ENV)
previous_audience=either
if [[ $access == public ]]; then previous_audience=all; fi
config_updates="AUTOLAB_ENV=$mode,AUTOLAB_AUDIENCE=all"
remove=()
pilot_fields='IN("AUTOLAB_RELEASE", "AUTOLAB_PILOT_CLASS", "AUTOLAB_PILOT_STATE", "AUTOLAB_SHEET_ID", "AUTOLAB_SHEETS_EMAIL", "AUTOLAB_SCHEDULER_EMAIL")'
case $mode in
  LOCAL)
    local_config "$active_spec" "$cloud_origin" "$previous_audience"
    if [[ $template_mode == PROD ]]; then
      # Et manuelt tilbakebytte av trafikk endrer ikke tjenestens revisjonsmal.
      central_config "$template" "$(revision_value "$template" AUTOLAB_PILOT_STATE)"
      remove=('--remove-env-vars=AUTOLAB_RELEASE,AUTOLAB_PILOT_CLASS,AUTOLAB_PILOT_STATE,AUTOLAB_SHEET_ID,AUTOLAB_SHEETS_EMAIL,AUTOLAB_SCHEDULER_EMAIL')
      template=$(jq -ce '.spec.containers[0].env |= (map(select(.name | ('"$pilot_fields"' | not)))
        | map(if .name == "AUTOLAB_ENV" then .value = "LOCAL" else . end))' <<< "$template")
    fi
    local_config "$template" "$cloud_origin"
    ;;
  PROD)
    [[ $access == public ]] || fail 'Forventet offentlig læringsplattform.'
    state=$(revision_value "$active_spec" AUTOLAB_PILOT_STATE)
    central_config "$active_spec" "$state"
    central_config "$template" "$(revision_value "$template" AUTOLAB_PILOT_STATE)"
    config_updates+=",AUTOLAB_PILOT_STATE=$state"
    template=$(jq -ce --arg state "$state" '(.spec.containers[0].env[] | select(.name == "AUTOLAB_PILOT_STATE") | .value) = $state' <<< "$template")
    ;;
  *) fail 'Uventet aktiv driftsmodus.' ;;
esac
fixed_config='[.spec.containers[0].env[] | select(.name != "AUTOLAB_VERSION" and .name != "AUTOLAB_UPDATED"
  and .name != "AUTOLAB_SOURCE_SHA" and .name != "AUTOLAB_AUDIENCE")] | sort_by(.name)'
[[ $(jq -ce "$fixed_config" <<< "$template") == "$(jq -ce "$fixed_config" <<< "$active_spec")" ]] ||
  fail 'Tjenestemalen og aktiv revisjon har ulik driftskonfigurasjon.'
active_sha=$(revision_value "$active_spec" AUTOLAB_SOURCE_SHA)
if [[ $active_sha == "$GITHUB_SHA" && $(revision_value "$active_spec" AUTOLAB_AUDIENCE) == all ]]; then
  if [[ $access == public ]]; then wait_public_site "$cloud_origin" "$(revision_value "$active_spec" AUTOLAB_VERSION)" "$mode"; fi
  printf 'Denne commiten er allerede i drift med tilgangsmodus %s.\n' "$access"
  exit 0
fi
base_version=$(cloud_version)
version="${base_version%.*}.$GITHUB_RUN_NUMBER"

# Kortlevd registerinnlogging. Oppdateringsjobben får tilgang først etter testene.
umask 077
export DOCKER_CONFIG
DOCKER_CONFIG=$(mktemp -d)
trap 'rm -rf -- "$DOCKER_CONFIG"' EXIT
suffix="gh-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT"
[[ $(docker image inspect autolab:ci --format '{{.Os}}/{{.Architecture}}') == linux/amd64 ]] ||
  fail 'Den testede containeren må bruke samme plattform som Cloud Run.'
published=$(push_image autolab:ci "$suffix")
manifest=$(docker buildx imagetools inspect --raw "$published")
image=$(registry_runtime_image "$published" "$manifest") || fail 'Fant ikke det publiserte linux/amd64-bildet.'
if [[ $published != "$image" ]]; then
  printf 'Publisert bildeindeks: %s\nValgt linux/amd64-bilde: %s\n' "$published" "$image"
fi
revision="$cloud_service-$suffix"
run deploy "$cloud_service" --image="$image" --revision-suffix="$suffix" --no-traffic \
  "${remove[@]}" --update-env-vars="$config_updates,AUTOLAB_VERSION=$version,AUTOLAB_UPDATED=$(TZ=Europe/Oslo date +%F),AUTOLAB_SOURCE_SHA=$GITHUB_SHA"

candidate=$(run revisions describe "$revision" --format=json)
if [[ $mode == PROD ]]; then central_config "$candidate" "$state"; else local_config "$candidate" "$cloud_origin" all; fi
[[ $(jq -ce "$fixed_config" <<< "$candidate") == "$(jq -ce "$fixed_config" <<< "$active_spec")" ]] ||
  fail 'Kandidaten endrer driftskonfigurasjonen til aktiv revisjon.'
if ! revision_has_image "$candidate" "$image"; then
  printf 'Forventet digest: %s\n' "${image##*@}" >&2
  jq -c '{ready: [.status.conditions[]? | select(.type == "Ready") | {status, reason}],
    imageDigest: .status.imageDigest, containerDigests: [.status.containerStatuses[]? | .imageDigest]}' <<< "$candidate" >&2
  fail 'Ny revisjon er ikke klar med den testede bildedigesten.'
fi
current=$(git ls-remote --heads origin "refs/heads/$release_branch" | cut -f1)
[[ $current == "$GITHUB_SHA" ]] || fail 'Utgivelsesgrenen har flyttet seg. Neste kjøring overtar.'
current_spec=$(run services describe "$cloud_service" --format=json)
[[ $(service_access "$current_spec") == "$access" ]] || fail 'Tilgangsmodusen endret seg under kjøringen.'
[[ $(active_revision "$current_spec") == "$active" ]] || fail 'Aktiv revisjon endret seg under kjøringen.'
run services update-traffic "$cloud_service" --to-revisions="$revision=100"
current_spec=$(run services describe "$cloud_service" --format=json)
[[ $(active_revision "$current_spec") == "$revision" ]] || fail 'Den nye revisjonen mottar ikke all trafikk.'
if [[ $access == public ]] && ! wait_public_site "$cloud_origin" "$version" "$mode"; then
  current_spec=$(run services describe "$cloud_service" --format=json)
  [[ $(active_revision "$current_spec") == "$revision" ]] || fail 'Trafikken er endret. Automatisk tilbakeføring stanses.'
  run services update-traffic "$cloud_service" --to-revisions="$active=100"
  fail "Offentlig kontroll feilet. Trafikken er tilbakeført til $active."
fi
printf 'AutoLab %s: %s/Autolab/\nTilgangsmodus: %s\nRevisjon: %s\nForrige revisjon: %s\nBilde: %s\n' \
  "$version" "$cloud_origin" "$access" "$revision" "$active" "$image"
