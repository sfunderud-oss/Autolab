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
private_service "$spec"
[[ $(jq -r '.metadata.labels["managed-by"]' <<< "$spec") == autolab ]] || fail 'Tjenesten er ikke merket for AutoLab.'
active=$(jq -er '[.status.traffic[]? | select(.percent == 100 and (.tag // "") == "").revisionName] | select(length == 1) | .[0]' <<< "$spec") ||
  fail 'Tjenesten må ha én aktiv, navngitt revisjon med 100 % trafikk.'
origin=$(jq -er '.spec.template.spec.containers[0].env[] | select(.name == "AUTOLAB_ORIGIN") | .value' <<< "$spec")
local_config "$(jq '.spec.template' <<< "$spec")" "$origin"
active_spec=$(run revisions describe "$active" --format=json)
local_config "$active_spec" "$origin"
active_sha=$(jq -er '.spec.containers[0].env[] | select(.name == "AUTOLAB_SOURCE_SHA") | .value' <<< "$active_spec")
if [[ $active_sha == "$GITHUB_SHA" ]]; then
  printf 'Denne commiten er allerede i drift på den private tjenesten.\n'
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
image=$(push_image autolab:ci "$suffix")
revision="$cloud_service-$suffix"
run deploy "$cloud_service" --image="$image" --revision-suffix="$suffix" --no-traffic \
  --update-env-vars="AUTOLAB_VERSION=$version,AUTOLAB_UPDATED=$(TZ=Europe/Oslo date +%F),AUTOLAB_SOURCE_SHA=$GITHUB_SHA"

candidate=$(run revisions describe "$revision" --format=json)
local_config "$candidate" "$origin"
jq -e --arg image "$image" 'any(.status.conditions[]; .type == "Ready" and .status == "True") and .spec.containers[0].image == $image' \
  <<< "$candidate" >/dev/null || fail 'Ny revisjon er ikke klar med den testede bildedigesten.'
current=$(git ls-remote --heads origin "refs/heads/$release_branch" | cut -f1)
[[ $current == "$GITHUB_SHA" ]] || fail 'Utgivelsesgrenen har flyttet seg. Neste kjøring overtar.'
current_spec=$(run services describe "$cloud_service" --format=json)
private_service "$current_spec"
jq -e --arg active "$active" 'any(.status.traffic[]?; .revisionName == $active and .percent == 100)' \
  <<< "$current_spec" >/dev/null || fail 'Aktiv revisjon endret seg under kjøringen.'
run services update-traffic "$cloud_service" --to-revisions="$revision=100"
run services describe "$cloud_service" --format=json | jq -e --arg revision "$revision" \
  'any(.status.traffic[]?; .revisionName == $revision and .percent == 100)' >/dev/null
printf 'Privat AutoLab %s: %s/Autolab/\nRevisjon: %s\nForrige revisjon: %s\nBilde: %s\n' "$version" "$origin" "$revision" "$active" "$image"
