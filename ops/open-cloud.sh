#!/usr/bin/env bash
set -Eeuo pipefail
shopt -s inherit_errexit
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
source ops/cloud-common.sh

(( $# == 0 )) || fail 'Bruk bash ops/open-cloud.sh fra utgivelsesgrenen.'
for binary in gcloud gh git jq curl; do command -v "$binary" >/dev/null || fail "Mangler $binary i Cloud Shell."; done
[[ $(git remote get-url origin) =~ ^https://github\.com/sfunderud-oss/Autolab(\.git)?$ ]] || fail 'Arbeidskopien må komme fra AutoLabs GitHub-repo.'
[[ -z $(git status --porcelain) ]] || fail 'Bruk en ren arbeidskopi fra GitHub.'
sha=$(git rev-parse HEAD)
[[ $(git ls-remote --heads origin "refs/heads/$release_branch" | cut -f1) == "$sha" ]] ||
  fail 'Oppdater til den nyeste commiten fra utgivelsesgrenen.'
[[ $(gh api "repos/$github_repository/branches/$release_branch" --jq '.protected') == true ]] ||
  fail 'Utgivelsesgrenen må være beskyttet.'
runs=$(gh api "repos/$github_repository/actions/workflows/playwright.yml/runs?branch=$release_branch&event=push&head_sha=$sha&per_page=20")
workflow_run=$(jq -er --arg sha "$sha" '[.workflow_runs[] | select(.head_sha == $sha and .conclusion == "success")][0].id | numbers' <<< "$runs") ||
  fail 'Vent på grønn utrulling av denne commiten fra utgivelsesgrenen.'
jobs=$(gh api "repos/$github_repository/actions/runs/$workflow_run/jobs")
jq -e 'any(.jobs[]; .name == "browser-tests" and .conclusion == "success")
  and any(.jobs[]; .name == "cloud-run" and .conclusion == "success")' <<< "$jobs" >/dev/null ||
  fail 'Både testene og Cloud Run-utrullingen må være fullført.'

spec=$(run services describe "$cloud_service" --format=json)
[[ $(jq -r '.metadata.labels["managed-by"]' <<< "$spec") == autolab ]] || fail 'Tjenesten er ikke merket for AutoLab.'
access=$(service_access "$spec")
active=$(active_revision "$spec") || fail 'Tjenesten må ha én aktiv, navngitt revisjon med 100 % trafikk.'
active_spec=$(run revisions describe "$active" --format=json)
local_config "$active_spec" "$cloud_origin" all
[[ $(revision_value "$active_spec" AUTOLAB_SOURCE_SHA) == "$sha" ]] || fail 'Den testede commiten er ikke aktiv på Cloud Run.'
version=$(revision_value "$active_spec" AUTOLAB_VERSION)

if [[ $access == private ]]; then
  printf 'Åpner %s/Autolab/ for offentlig læring. Bare denne tjenesten får offentlig invokertilgang.\n' "$cloud_origin"
  IFS= read -r -p 'Skriv ÅPNE for å bekrefte: ' answer </dev/tty
  [[ $answer == ÅPNE ]] || fail 'Ingen tilgang er endret.'
  spec=$(run services describe "$cloud_service" --format=json)
  [[ $(service_access "$spec") == private && $(active_revision "$spec") == "$active" ]] ||
    fail 'Tilgang eller aktiv revisjon er endret. Kjør kontrollen på nytt.'
  run services add-iam-policy-binding "$cloud_service" --member=allUsers --role=roles/run.invoker --condition=None
  if ! wait_public_site "$cloud_origin" "$version"; then
    run services remove-iam-policy-binding "$cloud_service" --member=allUsers --role=roles/run.invoker --condition=None
    fail 'Offentlig HTTP-kontroll feilet. Den nye offentlige tillatelsen er fjernet.'
  fi
else
  wait_public_site "$cloud_origin" "$version" || fail 'Eksisterende offentlig tilgang bestod ikke HTTP-kontrollen.'
fi
printf 'Offentlig AutoLab %s: %s/Autolab/\nRevisjon: %s\n' "$version" "$cloud_origin" "$active"
