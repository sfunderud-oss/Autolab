#!/usr/bin/env bash
set -Eeuo pipefail
shopt -s inherit_errexit
umask 077
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
source ops/cloud-common.sh

[[ $# == 0 || ( $# == 1 && $1 == --approved ) ]] || fail 'Bruk bash ops/admin-key.sh fra utgivelsesgrenen.'
for binary in gcloud git jq curl node; do command -v "$binary" >/dev/null || fail "Mangler $binary i Cloud Shell."; done
[[ $(git remote get-url origin) =~ ^https://github\.com/sfunderud-oss/Autolab(\.git)?$ && -z $(git status --porcelain) ]] ||
  fail 'Bruk en ren arbeidskopi fra AutoLabs GitHub-repo.'
sha=$(git rev-parse HEAD)
[[ $(git ls-remote --heads origin "refs/heads/$release_branch" | cut -f1) == "$sha" ]] || fail 'Bruk nyeste utgivelsescommit.'
spec=$(run services describe "$cloud_service" --format=json)
[[ $(jq -r '.metadata.labels["managed-by"]' <<< "$spec") == autolab && $(service_access "$spec") == public ]] ||
  fail 'Forventet offentlig AutoLab-tjeneste.'
active=$(active_revision "$spec") || fail 'Tjenesten må ha én aktiv revisjon med all trafikk.'
active_spec=$(run revisions describe "$active" --format=json)
local_config "$active_spec" "$cloud_origin" all
[[ $(revision_value "$active_spec" AUTOLAB_SOURCE_SHA) == "$sha" ]] || fail 'Vent til denne utgivelsescommiten er aktiv.'
version=$(revision_value "$active_spec" AUTOLAB_VERSION)
if jq -e 'any(.spec.containers[0].env[]; .name == "AUTOLAB_ADMIN_HASH")' <<< "$active_spec" >/dev/null; then
  printf '%s\n' 'Administratorhemmeligheten er allerede koblet til den aktive revisjonen.'
  exit 0
fi

printf '%s\n' 'Klargjør en egen administratorkode for samme lærerpanel. Elevinnsamling forblir avstengt.'
if [[ $# == 0 ]]; then
  IFS= read -r -p 'Skriv ADMIN for å bekrefte: ' answer </dev/tty
  [[ $answer == ADMIN ]] || fail 'Ingen ressurs er endret.'
fi
present=$(resource_present '.name | split("/") | last' "$cloud_admin_secret" cloud secrets list)
if [[ $present == false ]]; then
  cloud secrets create "$cloud_admin_secret" --replication-policy=user-managed --locations="$cloud_region"
fi
versions=$(cloud secrets versions list "$cloud_admin_secret" --filter='state=ENABLED' --format=json)
if jq -e 'length == 0' <<< "$versions" >/dev/null; then
  code=$(node -e 'process.stdout.write(require("./server/credentials").freshToken())')
  printf '\nAdministratorkode. Lagre den i passordbehandleren.\n%s\n\n' "$code" >/dev/tty
  IFS= read -r -p 'Skriv LAGRET når koden er lagret: ' answer </dev/tty
  [[ $answer == LAGRET ]] || fail 'Ingen kode er lagt til i Secret Manager.'
  printf '%s' "$code" | node -e 'const c=require("./server/credentials"); process.stdout.write(c.teacherHash(require("node:fs").readFileSync(0,"utf8")))' |
    cloud secrets versions add "$cloud_admin_secret" --data-file=- >/dev/null
  unset code
  versions=$(cloud secrets versions list "$cloud_admin_secret" --filter='state=ENABLED' --format=json)
fi
secret_version=$(jq -er 'select(length == 1) | .[0].name | split("/") | last | select(test("^[1-9][0-9]*$"))' <<< "$versions") ||
  fail 'Forventet én aktiv administratorhemmelighet. Kontroller Secret Manager før videre oppsett.'
cloud secrets add-iam-policy-binding "$cloud_admin_secret" --member="serviceAccount:$runtime_account" \
  --role=roles/secretmanager.secretAccessor >/dev/null

current=$(run services describe "$cloud_service" --format=json)
[[ $(active_revision "$current") == "$active" && $(service_access "$current") == public ]] ||
  fail 'Trafikk eller tilgang er endret. Kjør kontrollen på nytt.'
suffix="admin-$(date +%s)"
revision="$cloud_service-$suffix"
resolved=$(jq -er '.status.containerStatuses[0].imageDigest // .status.imageDigest' <<< "$active_spec")
[[ ${resolved##*@} =~ ^sha256:[a-f0-9]{64}$ ]] || fail 'Cloud Run mangler gyldig digest for den aktive revisjonen.'
image="$cloud_image@${resolved##*@}"
run deploy "$cloud_service" --image="$image" --revision-suffix="$suffix" --no-traffic \
  --update-secrets="AUTOLAB_ADMIN_HASH=$cloud_admin_secret:$secret_version"
candidate=$(run revisions describe "$revision" --format=json)
local_config "$candidate" "$cloud_origin" all
jq -e --arg version "$secret_version" 'any(.spec.containers[0].env[];
  .name == "AUTOLAB_ADMIN_HASH" and .valueFrom.secretKeyRef.key == $version)' <<< "$candidate" >/dev/null ||
  fail 'Den klargjorte revisjonen bruker ikke riktig administratorhemmelighet.'
if [[ $(revision_value "$candidate" AUTOLAB_SOURCE_SHA) != "$sha" ]] || ! revision_has_image "$candidate" "$image"; then
  fail 'Den klargjorte revisjonen må bruke samme utgivelse og bildedigest.'
fi
teacher_reference='.spec.containers[0].env[] | select(.name == "AUTOLAB_TEACHER_HASH") | .valueFrom.secretKeyRef.key'
[[ $(jq -er "$teacher_reference" <<< "$candidate") == "$(jq -er "$teacher_reference" <<< "$active_spec")" ]] ||
  fail 'Den klargjorte revisjonen endrer den eksisterende lærerkoden.'
current=$(run services describe "$cloud_service" --format=json)
[[ $(active_revision "$current") == "$active" && $(service_access "$current") == public ]] ||
  fail 'Trafikk eller tilgang er endret. Kjør kontrollen på nytt.'
run services update-traffic "$cloud_service" --to-revisions="$revision=100"
[[ $(active_revision "$(run services describe "$cloud_service" --format=json)") == "$revision" ]] ||
  fail 'Den konfigurerte revisjonen mottar ikke all trafikk.'
if ! wait_public_site "$cloud_origin" "$version"; then
  current=$(run services describe "$cloud_service" --format=json)
  [[ $(active_revision "$current") == "$revision" ]] || fail 'Trafikk er endret. Automatisk tilbakeføring stanser.'
  run services update-traffic "$cloud_service" --to-revisions="$active=100"
  fail 'Offentlig kontroll feilet. Trafikken er tilbakeført.'
fi
printf 'Administratorkoden er koblet til lærerpanelet på %s/Autolab/laerer.html\n' "$cloud_origin"
