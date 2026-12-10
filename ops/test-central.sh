#!/usr/bin/env bash
set -Eeuo pipefail
shopt -s inherit_errexit
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
source ops/cloud-common.sh

(( $# >= 2 && $# <= 4 )) || fail 'Bruk bash ops/test-central.sh TEST_PROSJEKT TEST_ARK [TJENESTE] [REGION].'
project=$1
sheet=$2
service=${3:-autolab-test}
region=${4:-$cloud_region}
[[ $project =~ ^[a-z][a-z0-9-]{4,28}[a-z0-9]$ && $project != "$cloud_project" ]] ||
  fail 'Oppgi ID-en til et eget TEST-prosjekt. Produksjonsprosjektet er sperret her.'
[[ $sheet =~ ^[A-Za-z0-9_-]{25,100}$ && $service =~ ^[a-z][a-z0-9-]{0,47}[a-z0-9]$ && $region =~ ^europe-[a-z]+[0-9]+$ ]] ||
  fail 'Oppgi ID-en til TEST-arket, tjenestenavnet og en europeisk region.'
for binary in gcloud jq node curl; do command -v "$binary" >/dev/null || fail "Mangler $binary i Cloud Shell."; done

project_info=$(gcloud --quiet --project="$project" projects describe "$project" --format=json)
number=$(jq -er --arg project "$project" 'select(.projectId == $project and .lifecycleState == "ACTIVE")
  | .projectNumber | tostring | select(test("^[0-9]+$"))' <<< "$project_info") || fail 'TEST-prosjektet er ikke bekreftet.'
spec=$(gcloud --quiet --project="$project" run services describe "$service" --region="$region" --format=json)
jq -e '.metadata.annotations["run.googleapis.com/invoker-iam-disabled"] != "true"
  and .metadata.annotations["run.googleapis.com/iap-enabled"] != "true"' <<< "$spec" >/dev/null ||
  fail 'TEST-tjenesten må bruke privat Cloud Run IAM-tilgang for denne kontrollen.'
revision=$(active_revision "$spec") || fail 'TEST-tjenesten må ha én aktiv revisjon med all trafikk.'
candidate=$(gcloud --quiet --project="$project" run revisions describe "$revision" --region="$region" --format=json)
[[ $(revision_value "$candidate" AUTOLAB_ENV) == TEST && $(revision_value "$candidate" AUTOLAB_PROJECT_ID) == "$project"
    && $(revision_value "$candidate" AUTOLAB_SHEET_ID) == "$sheet" ]] ||
  fail 'Den aktive revisjonen peker ikke til det oppgitte TEST-prosjektet og TEST-arket.'
origin=$(revision_value "$candidate" AUTOLAB_ORIGIN)
[[ $origin =~ ^https://[a-z0-9.-]+\.run\.app$
    && ( $origin == "https://$service-$number.$region.run.app" || $origin == "$(jq -er '.status.url' <<< "$spec")" ) ]] ||
  fail 'TEST-origin samsvarer ikke med TEST-tjenesten.'
policy=$(gcloud --quiet --project="$project" run services get-iam-policy "$service" --region="$region" --format=json)
jq -e 'type == "object" and (any(.bindings[]?.members[]?;
  . == "allUsers" or . == "allAuthenticatedUsers") | not)' <<< "$policy" >/dev/null ||
  fail 'TEST-tjenesten har offentlig eller generell Google-tilgang.'
http=$(curl -q -sS --max-time 20 -o /dev/null -w '%{http_code}' "$origin/Autolab/data-config.js")
[[ $http == 401 || $http == 403 ]] || fail 'TEST-adressen må avvise anonyme forespørsler.'

token=$(gcloud --quiet auth print-identity-token)
IFS= read -rs -p 'TEST-administratorkode (skjult): ' key </dev/tty
printf '\n' >/dev/tty
printf '%s' "$key" | AUTOLAB_TEST_RUN_TOKEN="$token" node server-tests/cloud.js "$origin" "$sheet"
unset key token
