#!/usr/bin/env bash
set -Eeuo pipefail
shopt -s inherit_errexit
umask 077
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
source ops/cloud-common.sh

if (( $# > 1 )) || [[ -n ${1:-} && $1 != --plan ]]; then
  fail 'Bruk bash ops/install-cloud.sh [--plan].'
fi
plan_only=${1:-}
for binary in gcloud git jq curl docker node; do command -v "$binary" >/dev/null || fail "Mangler $binary. Kjør fra Google Cloud Shell."; done
[[ $(git remote get-url origin) =~ ^https://github\.com/sfunderud-oss/Autolab(\.git)?$ ]] || fail 'Arbeidskopien må komme fra AutoLabs GitHub-repo.'
[[ -z $(git status --porcelain) ]] || fail 'Bruk en ren arbeidskopi fra GitHub.'
sha=$(git rev-parse HEAD)
version=$(cloud_version) || fail 'package.json mangler et gyldig AutoLab-versjonsnummer.'

scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
trap 'printf "Oppsettet stoppet på linje %s. Kjør samme kommando igjen etter at feilen er rettet.\n" "$LINENO" >&2' ERR
export DOCKER_CONFIG="$scratch/docker"
mkdir -p "$DOCKER_CONFIG"

# GitHub CLI brukes til oppsettet av den beskyttede utgivelsesgrenen.
if ! command -v gh >/dev/null; then
  gh_release=$(curl -fsSL https://api.github.com/repos/cli/cli/releases/latest)
  gh_tag=$(jq -er '.tag_name | select(test("^v[0-9]+\\.[0-9]+\\.[0-9]+$"))' <<< "$gh_release")
  case "$(uname -m)" in x86_64) architecture=amd64 ;; aarch64) architecture=arm64 ;; *) fail 'Ukjent Cloud Shell-arkitektur.' ;; esac
  archive="gh_${gh_tag#v}_linux_$architecture.tar.gz"
  release_url="https://github.com/cli/cli/releases/download/$gh_tag"
  curl -fsSL "$release_url/$archive" -o "$scratch/$archive"
  curl -fsSL "$release_url/gh_${gh_tag#v}_checksums.txt" -o "$scratch/sha256.txt"
  ( cd "$scratch"; awk -v file="$archive" '$2 == file { print }' sha256.txt > selected.txt
    sha256sum --check selected.txt
    tar -xzf "$archive" --strip-components=2 "gh_${gh_tag#v}_linux_$architecture/bin/gh"
  )
  export PATH="$scratch:$PATH"
fi
if ! gh auth status --hostname github.com >/dev/null 2>&1; then
  [[ -z $plan_only ]] || fail 'Logg inn med gh auth login for å kontrollere GitHub-oppsettet.'
  gh auth login --hostname github.com --git-protocol https --web --skip-ssh-key
fi

project=$(cloud projects describe "$cloud_project" --format=json)
project_number=$(jq -er --arg id "$cloud_project" 'select(.projectId == $id and .lifecycleState == "ACTIVE") | .projectNumber | tostring | select(test("^[0-9]+$"))' <<< "$project")
origin="https://$cloud_service-$project_number.$cloud_region.run.app"
repo=$(gh api "repos/$github_repository")
repo_id=$(jq -er --arg repo "$github_repository" 'select(.full_name == $repo and .permissions.admin == true) | .id | tostring' <<< "$repo") ||
  fail 'GitHub-kontoen trenger administratortilgang for grensebeskyttelse og variabler.'
owner_id=$(jq -er '.owner.id | tostring' <<< "$repo")
[[ $repo_id =~ ^[0-9]+$ && $owner_id =~ ^[0-9]+$ ]] || fail 'Ugyldig GitHub-repoidentitet.'
gh api "repos/$github_repository/actions/permissions" --jq '.enabled' | grep -qx true || fail 'GitHub Actions må være aktivert.'

scope="projects/$project_number/locations/global/workloadIdentityPools/autolab-github"
provider_path="$scope/providers/github"
principal="principalSet://iam.googleapis.com/$scope/attribute.repository_id/$repo_id"
condition="assertion.repository_owner_id == '$owner_id' && assertion.repository_id == '$repo_id' && assertion.ref == 'refs/heads/$release_branch' && assertion.event_name == 'push' && assertion.workflow_ref == '$github_repository/.github/workflows/playwright.yml@refs/heads/$release_branch'"
db_path="projects/$cloud_project/databases/$cloud_database"
db_condition="expression=resource.name == '$db_path',title=autolab-firestore"

enabled=$(cloud services list --enabled --format='value(config.name)')
missing=()
for api in run.googleapis.com firestore.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com; do
  if ! grep -Fxq "$api" <<< "$enabled"; then missing+=("$api"); fi
done
service_present=$(resource_present '.metadata.name' "$cloud_service" run services list)
if [[ $service_present == true ]]; then
  service=$(run services describe "$cloud_service" --format=json)
  private_service "$service"
  [[ $(jq -r '.metadata.labels["managed-by"]' <<< "$service") == autolab ]] || fail 'Tjenesten finnes fra før og er ikke merket for AutoLab.'
  local_config "$(jq '.spec.template' <<< "$service")" "$origin"
fi

release_sha=$(git ls-remote --heads origin "refs/heads/$release_branch" | cut -f1)
if [[ $service_present == false || -z $release_sha ]]; then
  checks=$(gh api "repos/$github_repository/actions/workflows/playwright.yml/runs?head_sha=$sha&per_page=20")
  jq -e --arg sha "$sha" 'any(.workflow_runs[]; .head_sha == $sha and .conclusion == "success")' <<< "$checks" >/dev/null ||
    fail "GitHub Actions må være grønn for commit $sha før førstegangsoppsett."
fi

declare -A desired_vars=( [AUTOLAB_WIF_PROVIDER]="$provider_path" [AUTOLAB_DEPLOY_ACCOUNT]="$deploy_account" [AUTOLAB_CLOUD_READY]=true )
declare -A missing_vars
repo_vars=$(gh api --paginate "repos/$github_repository/actions/variables?per_page=100" |
  jq -ces 'if length > 0 and all(.[]; (.variables | type) == "array") then .
    else error("GitHub returnerte en ugyldig variabelliste") end')
for name in AUTOLAB_WIF_PROVIDER AUTOLAB_DEPLOY_ACCOUNT AUTOLAB_CLOUD_READY; do
  current=$(jq -c --arg name "$name" '[.[].variables[] | select(.name == $name)] | first // null' <<< "$repo_vars")
  if [[ $current == null ]]; then
    missing_vars[$name]=1
  else
    jq -e --arg value "${desired_vars[$name]}" '.value == $value' <<< "$current" >/dev/null ||
      fail "GitHub-variabelen $name peker på et annet oppsett."
  fi
done

printf '\nProsjekt %s, region %s. Privat adresse: %s/Autolab/\n' "$cloud_project" "$cloud_region" "$origin"
if (( ${#missing[@]} )); then printf 'API-er som aktiveres: %s\n' "${missing[*]}"; fi
printf '%s\n' 'Oppsettet oppretter eller gjenbruker navngitt Firestore med slettingsvern, containerregister, lærerhemmelighet og to tjenestekontoer.'
printf '%s\n' 'Den valgte Firestore-regionen kan ikke endres. Cloud Run skalerer til null med maksimalt én instans per revisjon.'
printf '%s\n' 'Bruk av skytjenester kan koste penger. Budsjettvarsling begrenser ikke forbruket.'
printf '%s\n' 'GitHub får nøkkelfri tilgang til AutoLab-tjenesten fra den beskyttede utgivelsesgrenen. Kjøretidskontoen får tilgang til AutoLab-databasen og lærerhemmeligheten.'
printf '%s\n' 'Første utgave kjører med IAM-tilgang, lærerutprøving og lokal progresjon.'
if [[ -n $plan_only ]]; then exit 0; fi
IFS= read -r -p 'Skriv INSTALLER for å godkjenne dette oppsettet: ' answer </dev/tty
[[ $answer == INSTALLER ]] || fail 'Ingen skyressurser er endret i denne kjøringen.'
if (( ${#missing[@]} )); then cloud services enable "${missing[@]}"; fi

db_present=$(resource_present '.name | split("/") | last' "$cloud_database" cloud firestore databases list)
if [[ $db_present == false ]]; then
  cloud firestore databases create --database="$cloud_database" --location="$cloud_region" --type=firestore-native --delete-protection
else
  db=$(cloud firestore databases describe --database="$cloud_database" --format=json)
  jq -e --arg region "$cloud_region" '.locationId == $region and .type == "FIRESTORE_NATIVE" and .deleteProtectionState == "DELETE_PROTECTION_ENABLED"' <<< "$db" >/dev/null ||
    fail 'Firestore-databasen har uventet region, type eller slettingsvern.'
fi

registry_present=$(resource_present '.name | split("/") | last' "$cloud_repository" cloud artifacts repositories list --location="$cloud_region")
if [[ $registry_present == false ]]; then
  cloud artifacts repositories create "$cloud_repository" --location="$cloud_region" --repository-format=docker \
    --immutable-tags --labels=managed-by=autolab
else
  registry=$(cloud artifacts repositories describe "$cloud_repository" --location="$cloud_region" --format=json)
  jq -e '.format == "DOCKER" and .dockerConfig.immutableTags == true and .labels["managed-by"] == "autolab"' <<< "$registry" >/dev/null ||
    fail 'Containerregisteret finnes fra før med et annet oppsett.'
fi

for account in "$runtime_account" "$deploy_account"; do
  id=${account%%@*}
  account_present=$(resource_present '.email' "$account" cloud iam service-accounts list)
  if [[ $account_present == false ]]; then
    cloud iam service-accounts create "$id" --display-name="AutoLab $id"
  else
    existing=$(cloud iam service-accounts describe "$account" --format=json)
    jq -e --arg name "AutoLab $id" '.displayName == $name and .disabled != true' <<< "$existing" >/dev/null ||
      fail "Tjenestekontoen $id er deaktivert eller finnes fra et annet oppsett."
  fi
done

secret_present=$(resource_present '.name | split("/") | last' "$cloud_secret" cloud secrets list)
if [[ $secret_present == false ]]; then
  cloud secrets create "$cloud_secret" --replication-policy=user-managed --locations="$cloud_region" --labels=managed-by=autolab
else
  secret=$(cloud secrets describe "$cloud_secret" --format=json)
  jq -e --arg region "$cloud_region" '.labels["managed-by"] == "autolab" and [.replication.userManaged.replicas[].location] == [$region]' <<< "$secret" >/dev/null ||
    fail 'Lærerhemmeligheten har et annet oppsett.'
fi
secret_version=$(cloud secrets versions list "$cloud_secret" --filter='state=ENABLED' --sort-by=~createTime --limit=1 --format='value(name)')
teacher_code=''
if [[ -z $secret_version ]]; then
  versions=$(cloud secrets versions list "$cloud_secret" --format='value(name)')
  [[ -z $versions && $service_present == false ]] || fail 'Lærerhemmeligheten har tidligere versjoner, men ingen aktiv. Avklar dette før omkjøring.'
  teacher_code=$(node -e 'process.stdout.write(require("./server/credentials").freshToken())')
  printf '\nLærerkode for privat utprøving. Lagre den i passordbehandleren nå:\n%s\n\n' "$teacher_code" >/dev/tty
  IFS= read -r -p 'Trykk Enter når koden er lagret: ' answer </dev/tty
  secret_version=$(printf '%s' "$teacher_code" |
    node -e 'const fs = require("node:fs"); process.stdout.write(require("./server/credentials").teacherHash(fs.readFileSync(0, "utf8")));' |
    cloud secrets versions add "$cloud_secret" --data-file=- --format='value(name)')
fi
secret_version=${secret_version##*/}
[[ $secret_version =~ ^[1-9][0-9]*$ ]] || fail 'Ugyldig versjon av lærerhemmeligheten.'

# Legg til smale, idempotente medlemsbindinger. Behold eksisterende bindinger.
cloud projects add-iam-policy-binding "$cloud_project" --member="serviceAccount:$runtime_account" \
  --role=roles/datastore.user --condition="$db_condition" >/dev/null
cloud secrets add-iam-policy-binding "$cloud_secret" --member="serviceAccount:$runtime_account" --role=roles/secretmanager.secretAccessor >/dev/null
cloud artifacts repositories add-iam-policy-binding "$cloud_repository" --location="$cloud_region" \
  --member="serviceAccount:$deploy_account" --role=roles/artifactregistry.writer >/dev/null
cloud iam service-accounts add-iam-policy-binding "$runtime_account" --member="serviceAccount:$deploy_account" \
  --role=roles/iam.serviceAccountUser >/dev/null

pool_present=$(resource_present '.name' "$scope" cloud iam workload-identity-pools list --location=global)
if [[ $pool_present == false ]]; then
  cloud iam workload-identity-pools create autolab-github --location=global --display-name='AutoLab GitHub'
else
  pool=$(cloud iam workload-identity-pools describe autolab-github --location=global --format=json)
  jq -e '.displayName == "AutoLab GitHub" and .state == "ACTIVE" and .disabled != true' <<< "$pool" >/dev/null ||
    fail 'Identitetspuljen er deaktivert eller finnes fra et annet oppsett.'
fi
providers=$(cloud iam workload-identity-pools providers list --location=global --workload-identity-pool=autolab-github --format=json)
jq -e --arg name "$provider_path" 'type == "array" and all(.[]; .name == $name)' <<< "$providers" >/dev/null ||
  fail 'AutoLabs identitetspulje inneholder flere tilbydere.'
mapping='google.subject=assertion.sub,attribute.repository_id=assertion.repository_id'
provider_count=$(jq 'length' <<< "$providers")
if [[ $provider_count == 0 ]]; then
  cloud iam workload-identity-pools providers create-oidc github --location=global --workload-identity-pool=autolab-github \
    --display-name='AutoLab utgivelser' --issuer-uri=https://token.actions.githubusercontent.com \
    --attribute-mapping="$mapping" --attribute-condition="$condition"
else
  provider=$(cloud iam workload-identity-pools providers describe github --location=global --workload-identity-pool=autolab-github --format=json)
  jq -e --arg condition "$condition" '.state == "ACTIVE" and .disabled != true and .attributeCondition == $condition
    and .oidc.issuerUri == "https://token.actions.githubusercontent.com" and (.oidc.allowedAudiences // [] | length == 0)
    and .attributeMapping == {"google.subject":"assertion.sub","attribute.repository_id":"assertion.repository_id"}' <<< "$provider" >/dev/null ||
    fail 'Eksisterende OIDC-tilbyder har andre tillitsregler. Ingen regler erstattes.'
fi
cloud iam service-accounts add-iam-policy-binding "$deploy_account" --member="$principal" --role=roles/iam.workloadIdentityUser >/dev/null

if [[ $service_present == false ]]; then
  build_tag="install-$sha-$(date -u +%Y%m%d%H%M%S)-$$"
  docker build --platform=linux/amd64 --tag autolab:install .
  bash ops/check-image.sh autolab:install
  image=$(push_image autolab:install "$build_tag")
  vars="AUTOLAB_ENV=LOCAL,AUTOLAB_AUDIENCE=teachers,AUTOLAB_PROJECT_ID=$cloud_project,AUTOLAB_DATABASE_ID=$cloud_database"
  vars="$vars,AUTOLAB_ORIGIN=$origin,AUTOLAB_VERSION=$version,AUTOLAB_UPDATED=$(TZ=Europe/Oslo date +%F),AUTOLAB_SOURCE_SHA=$sha"
  run deploy "$cloud_service" --no-allow-unauthenticated --invoker-iam-check --image="$image" \
    --service-account="$runtime_account" --port=8080 --memory=512Mi --cpu=1 --min-instances=0 --max-instances=1 \
    --timeout=60s --labels=managed-by=autolab --set-env-vars="$vars" --set-secrets="AUTOLAB_TEACHER_HASH=$cloud_secret:$secret_version"
fi
service=$(run services describe "$cloud_service" --format=json)
private_service "$service"
local_config "$(jq '.spec.template' <<< "$service")" "$origin"
active=$(jq -er '[.status.traffic[] | select(.percent == 100 and (.tag // "") == "").revisionName] | select(length == 1) | .[0]' <<< "$service")
active_spec=$(run revisions describe "$active" --format=json)
local_config "$active_spec" "$origin"
run services add-iam-policy-binding "$cloud_service" --member="serviceAccount:$deploy_account" --role=roles/run.developer >/dev/null

# Test den kanoniske adressen. Token sendes inn via stdin og vises ikke.
form_url="$origin/Autolab/tilbakemelding.html"
http=$(curl --silent --show-error --max-time 20 --output /dev/null --write-out '%{http_code}' "$form_url")
[[ $http == 401 || $http == 403 ]] || fail "Anonym forespørsel fikk uventet status $http på Cloud Run."
if ! { printf 'Authorization: Bearer '; cloud auth print-identity-token; } |
    curl --fail --silent --show-error --max-time 20 --header @- --output "$scratch/live.html" "$form_url"; then
  fail 'Cloud Shell-kontoen må ha eksisterende rett til å åpne den private tjenesten (run.routes.invoke).'
fi
grep -Fq 'id="autolab-release"' "$scratch/live.html" || fail 'Tjenesten svarte uten AutoLabs versjonsvisning.'
for route in events student/login export; do
  http=$({ printf 'Authorization: Bearer '; cloud auth print-identity-token; } |
    curl --silent --show-error --max-time 20 --header @- --data '' --output /dev/null --write-out '%{http_code}' "$origin/Autolab/api/$route")
  [[ $http == 404 ]] || fail "Elev- eller eksportruten $route er ikke avstengt."
done

# På førstegangsoppsett prøver vi Secret Manager- og Firestore-tilgang gjennom innlogging.
if [[ ${missing_vars[AUTOLAB_CLOUD_READY]:-} == 1 ]]; then
  if [[ -z $teacher_code ]]; then
    IFS= read -rs -p 'Lærerkode for å fullføre den private verifiseringen: ' teacher_code </dev/tty
    printf '\n' >/dev/tty
    [[ ${#teacher_code} -ge 32 && ${#teacher_code} -le 80 ]] || fail 'Ugyldig lengde på lærerkoden.'
  fi
  { printf 'Authorization: Bearer '; cloud auth print-identity-token; } > "$scratch/auth"
  http=$(printf '%s' "$teacher_code" | node -e 'process.stdout.write(JSON.stringify({key:require("node:fs").readFileSync(0,"utf8")}));' |
    curl --silent --show-error --max-time 20 --header "@$scratch/auth" \
      --header "Origin: $origin" --header 'Content-Type: application/json' --data-binary @- \
      --cookie-jar "$scratch/session" --output "$scratch/login.json" --write-out '%{http_code}' "$origin/Autolab/api/teacher/login")
  unset teacher_code
  [[ $http == 200 ]] || fail "Lærerinnloggingen svarte $http. Kontroller Firestore og tilgangen til Secret Manager."
  curl --fail --silent --show-error --max-time 20 --header "@$scratch/auth" --header "Origin: $origin" \
    --header 'Content-Type: application/json' --cookie "$scratch/session" --data '{}' "$origin/Autolab/api/teacher/logout" >/dev/null
  rm -f -- "$scratch/auth" "$scratch/session" "$scratch/login.json"
  printf '%s\n' 'Lærerinnlogging bekreftet tilgang til Firestore og lærerhemmeligheten.'
fi
unset teacher_code

# Opprett bare den nye utgivelsesgrenen. Eksisterende grener og vern overskrives ikke.
if [[ -z $release_sha ]]; then
  gh api --method POST "repos/$github_repository/git/refs" -f ref="refs/heads/$release_branch" -f sha="$sha" >/dev/null
fi
protected=$(gh api "repos/$github_repository/branches/$release_branch" --jq '.protected')
[[ $protected == true || $protected == false ]] || fail 'GitHub returnerte ukjent status for grenvern.'
if [[ $protected == false ]]; then
  gh api --method PUT "repos/$github_repository/branches/$release_branch/protection" --input - >/dev/null <<'JSON'
{
  "required_status_checks": {"strict": true, "contexts": ["browser-tests"]},
  "enforce_admins": true,
  "required_pull_request_reviews": {"required_approving_review_count": 0},
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false
}
JSON
fi
gh api "repos/$github_repository/branches/$release_branch/protection" |
  jq -e '.enforce_admins.enabled and .required_pull_request_reviews != null and .required_status_checks.strict
    and (.required_status_checks.contexts | index("browser-tests") != null) and (.allow_force_pushes.enabled | not)
    and (.allow_deletions.enabled | not)' >/dev/null || fail 'Utgivelsesgrenen må ha godkjent grenvern før automatisk utrulling.'

for name in AUTOLAB_WIF_PROVIDER AUTOLAB_DEPLOY_ACCOUNT AUTOLAB_CLOUD_READY; do
  if [[ ${missing_vars[$name]:-} == 1 ]]; then
    gh variable set "$name" --repo "$github_repository" --body "${desired_vars[$name]}"
  fi
done

printf '\nPrivat AutoLab: %s/Autolab/\nAktiv revisjon: %s\n' "$origin" "$active"
printf 'GitHub Actions er konfigurert for %s. Første nye utgivelsescommit prøver den fødererte tilgangen i praksis.\n' "$release_branch"
