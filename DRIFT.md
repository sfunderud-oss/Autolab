# Oppsett og drift av AutoLab

Denne veiledningen bruker én skolegodkjent Google Cloud-konto som læreren eller den utpekte driftsansvarlige administrerer. Læreren kan gjøre engangsoppsettet i Google Cloud Console eller Cloud Shell. Den løpende driften krever bare nettleser og skytjenesten.

## Publiser den offisielle nettsiden

### Installer privat fra Cloud Shell

Bruk [Cloud Shell for autolab-517021](https://console.cloud.google.com/cloudshell/editor?project=autolab-517021) med en konto som kan administrere ressursene i prosjektet. Bruk en GitHub-konto med administratortilgang til AutoLab-repoet. Skriptet åpner GitHubs innlogging hvis den trengs. Kjør denne ene kommandoen fra en katalog der `AutoLab-install` kan opprettes.

```sh
git clone --single-branch --branch autolab-release https://github.com/sfunderud-oss/Autolab.git AutoLab-install && bash AutoLab-install/ops/install-cloud.sh
```

Skriptet viser prosjekt, region, nettadresse, nødvendige API-er, kostnader og rettigheter før du skriver `INSTALLER`. Bruk `bash AutoLab-install/ops/install-cloud.sh --plan` for en skrivebeskyttet kontroll av forutsetningene. Kjør `bash AutoLab-install/ops/install-cloud.sh` igjen etter en korrigerbar feil. Eksisterende ressurser med forventet oppsett gjenbrukes, og avvik gir stopp før de erstattes. Eksisterende bilder, Firestore-data og aktiv revisjon bevares ved omkjøring.

Skriptet avgjør om ressurser finnes ut fra vellykkede, strukturerte lister i riktig prosjekt og region. Et tomt Cloud Run-prosjekt kan derfor kjøre `--plan`. Feil fra et oppslag, for eksempel ved manglende rettigheter, nettverksproblemer eller en ressurs som forsvinner under kjøringen, stopper skriptet.

- Oppsettet bruker `europe-west3`, den navngitte Firestore-databasen `autolab` med slettingsvern, en privat Cloud Run-tjeneste `autolab` og ett register med uforanderlige bildetagger. Cloud Run skalerer til null og har maksimalt én instans per revisjon. Eksisterende budsjettvarsling på 50 NOK er et varsel. Bilder og data kan gi løpende kostnader.
- Skriptet krever grønn CI for første kildecommit, bygger og kontrollerer containeren, og installerer med bildedigest. Bruk den utskrevne Cloud Run-adressen som fast adresse. Skriptet verifiserer IAM-kravet, lærersiden og stengte elev- og eksportruter mot denne adressen. Ved første installasjon genereres en lærerkode i Cloud Shell som lagres i passordbehandleren. Bare hashen lagres i Secret Manager. Innlogging og utlogging prøves mot den private tjenesten.
- Kjøretidskontoen får Firestore-tilgang avgrenset til AutoLab-databasen og lesetilgang til lærerhemmeligheten. GitHub får nøkkelfri autentisering til en egen tjenestekonto med tilgang til bare containerregisteret, kjøretidskontoen og AutoLab-tjenesten. Workload Identity Federation godtar bare riktig GitHub-eier, repo, utgivelsesgren og arbeidsflyt. Ingen tjenestekontonøkler lagres.

### Fortløpende utgivelser og tilbakeføring

Integrer godkjente arbeidsgrener i `develop`. For utgivelse åpnes en PR mot den beskyttede grenen `autolab-release`. GitHub krever grønn kontroll og en PR også for administrator. Ved sammenslåing tester GitHub Actions den nye commiten, bygger og prøver containeren, og sender det testede bildet videre til utrullingsjobben. Jobben autentiserer med Workload Identity Federation, oppretter en revisjon uten trafikk og flytter trafikken når Cloud Run bekrefter at revisjonen er klar. Versjonsnummeret bruker hoved- og minorversjonen fra `package.json` og arbeidsflytens kjøringsnummer. Tidligere GitHub Pages og Sites berøres ikke av denne grenen.

GitHub Actions viser versjon, adresse, tilgangsmodus, ny og forrige revisjon og containerdigest ved utrulling. Forsiden viser versjon og oppdateringsdato. Den offentlige kontrollen dekker fagmoduler, lærerpanel og avvist uautorisert tilgang til data og eksport. Vanlige utrullinger viderefører innsamlingstilstand, pilotklasse, database, rapportmål og hemmeligheter fra aktiv revisjon. Ved feil flytter jobben trafikken tilbake til den forrige revisjonen dersom den nye fortsatt mottar all trafikk.

Bruk forrige fungerende og datakompatible revisjon ved tilbakeføring. Oppgi verifisert prosjekt, region, tjeneste og revisjonsnavn. Pause elevmottaket ved innsamling som må stanses mens en feil undersøkes.

```sh
gcloud run services update-traffic "$AUTOLAB_SERVICE" \
  --project "$AUTOLAB_PROJECT" --region "$AUTOLAB_REGION" \
  --to-revisions "$AUTOLAB_REVISION=100"
```

Overgangen fra `LOCAL` til sentral 2AUTB-innsamling følger den godkjente [aktiveringsrutinen](#aktiver-2autb-i-produksjon).

### Åpne for offentlig læring

Etter grønn utrulling fra `autolab-release` kjøres følgende engangskommando i Cloud Shell med en driftskonto som kan endre IAM på AutoLab-tjenesten. Skriptet kontrollerer aktiv commit, revisjon og driftskonfigurasjon før det ber om bekreftelse. Det gir `allUsers` rollen `roles/run.invoker` på bare AutoLab-tjenesten. Ved mislykket HTTP-kontroll fjernes den nye tillatelsen.

```sh
(set -e; autolab_checkout=$(mktemp -d); trap 'rm -rf -- "$autolab_checkout"' EXIT; git clone --quiet --depth 1 --single-branch --branch autolab-release https://github.com/sfunderud-oss/Autolab.git "$autolab_checkout"; bash "$autolab_checkout/ops/open-cloud.sh")
```

Del den permanente adressen etter bekreftet åpning. Alle kan åpne fagmodulene uten innlogging. Lærere bruker eksisterende lærerkode når de velger «Gi faglig tilbakemelding». Utlever koden gjennom skolens godkjente kanal, og be om faglige kommentarer uten personopplysninger. Elevinnsamling, klassestatistikk og Sheets-eksport er avstengt i `LOCAL`. [Permanent adresse](https://autolab-804438723447.europe-west3.run.app/Autolab/)

## Lærerpanel og administratorkode

Lærerpanel på forsiden samler lærerfunksjonene bak én AutoLab-økt. Den eksisterende delte koden gir tilgang til å sende faglige tilbakemeldinger. En personlig lærerkode gir bare tilgang til tildelte klasser og lærerens egne tilbakemeldinger. Administratoren kan forvalte lærertilganger, se alle faglige tilbakemeldinger og åpne det felles Google-regnearket når sentral drift er aktiv. Regnearket deles bare med godkjente administratorer.

Kjør engangskommandoen etter at utgivelsen med lærerpanelet er aktiv. Bruk den autentiserte Cloud Shell-økten med rett til å administrere AutoLab-tjenesten og dens Secret Manager-hemmeligheter.

```sh
(set -e; autolab_checkout=$(mktemp -d); trap 'rm -rf -- "$autolab_checkout"' EXIT; git clone --quiet --depth 1 --single-branch --branch autolab-release https://github.com/sfunderud-oss/Autolab.git "$autolab_checkout"; bash "$autolab_checkout/ops/admin-key.sh")
```

Lagre koden som vises i Cloud Shell i passordbehandler. Bare hashen lagres i Secret Manager. Skriptet kontrollerer at den konfigurerte revisjonen har samme kode, bildedigest og lokal datamodus før trafikkbytte. I den offentlige lokalmodusen gir administratorkoden tilgang til innsendte tilbakemeldinger. Klassefunksjoner og arkeksport er tilgjengelige i avgrenset TEST og i en særskilt godkjent sentral revisjon.

## Flytt lokal progresjon

`progresjon.html` og `progresjon.js` fungerer sammen på en statisk versjon og kan leveres som et lite tillegg på den nøyaktige origin der dataene ligger. Klargjør dette på GitHub Pages og Sites som del av den godkjente overgangen. Kontroller først med fiktive data fra begge kildene at eldre måle- og motorresultater, profiler, nyere kapittelresultater og fri MX2-øving blir med. En annen nettadresse kan ikke lese disse dataene direkte.

Brukeren laster ned sin lokale kopi på gammel adresse og importerer den på Cloud Run via «Flytt lokal progresjon». Kopien inneholder bare støttede profiler, progresjon og MX2-innstillinger. Importen sender ingen filer eller data over nett. Den gjentar en identisk import uten duplikater og stanser før overskriving hvis en progresjonsnøkkel har motstridende verdier. Ved konflikt beholdes kopiene og saken avklares før den gamle adressen avvikles. Vis progresjonen i fagmodulen og bekreft at den fortsatt vises etter revisjonsbytte på samme origin. Kopier fra delt utstyr kan inneholde flere lokale profiler og må oppbevares privat.

For en eldre Pages-kopi oppretter brukeren etter import en lokal profil med samme initialer som i Pages. Da kan måleteknikk og begge motornivåene hente de gamle resultatene. Ved import av en Sites-kopi kan brukeren velge den overførte profilen via «Bytt profil». En eksisterende aktiv profil forblir aktiv til brukeren velger en annen.

## Aktiver 2AUTB i produksjon

2AUTB var første klasse. I aktiv drift oppretter administrator flere godkjente skoleklasser under «Klasser» og tildeler ansvarlige lærere under «Lærertilganger». Under «Samlet bruk» vises uketall fra den åpne læringsdelen. Google Sheets rapporterer klasse- og elevdata via den etablerte eksporten.

Skoleeier og prosjekteier har godkjent sentral innsamling for 2AUTB i `autolab-517021`. Bruk den eksisterende offentlige tjenesten og Firestore-databasen `autolab`. Oppsettet krever den siste grønne utgivelsen, Shell-tilgang til Cloud Run, Firestore og Cloud Scheduler samt redigeringstilgang for `autolab-pilot-sheets@autolab-517021.iam.gserviceaccount.com` på produksjonsarket og på det syntetiske kontrollarket. Gi rapportkontoen tilgang direkte på de to arkene. Scheduler-kontoen signerer eksportkall og trenger ingen tilgang til Sheets eller Firestore. Kjøretidskontoen henter kortlivede rapporttoken fra IAM Credentials.

Kjør fra en ren kopi av `autolab-release` i Cloud Shell. Sett de to ark-ID-ene til de avtalte verdiene i Shell.

```sh
bash ops/start-pilot.sh "$AUTOLAB_PRODUCTION_SHEET" "$AUTOLAB_SYNTHETIC_SHEET"
```

Skriptet bruker det testede produksjonsbildet til en midlertidig privat Cloud Run-jobb. Jobben verifiserer klassetilgang, engangskoder, statistikk, duplikater, arkskriving og sletting. Testprofiler ligger i et eget, tilfeldig Firestore-navnerom og syntetiske rader går bare til kontrollarket. Produksjonsarket kontrolleres ved å lese faner og kolonneoverskrifter. Overgangen stanser ved avvik. Oppbevar en eventuell ny administratorkode som vises i den private terminalen i skolens godkjente passordbehandler.

Skriptet ruter deretter trafikk på samme adresse til en revisjon med elevmottaket pauset, tester anonyme avvisninger og verifiserer et signert Scheduler-kall. Etter bestått kontroll åpner det elevmottaket for 2AUTB og bekrefter en vellykket planlagt eksport. Eksporten kjører hvert femte minutt. Skriptet venter inntil sju minutter per eksportkontroll og kontrollerer at Firestore-bekreftelsen er fersk og kommer fra riktig revisjon. Ved tidsavbrudd vises Scheduler-loggen før skriptet prøver å rulle tilbake trafikkendringen. Når aktiveringen er bekreftet, finnes 2AUTB i læreradministrasjonen. Del personlige engangslenker direkte med hver elev. Ved glemt kode kan en lærer med klassetilgang velge «Gi ny tilgang». Den nye lenken lar eleven velge kode for samme profil. Andre besøkende bruker hele læringsdelen med lokal progresjon.

## Tidligere oppskrift for separat Google TEST

Denne oppskriften dokumenterer den tidligere, selvstendige TEST-installasjonen. For 2AUTB gjelder oppsettet i eksisterende prosjekt beskrevet over.

## Opprett isolerte miljøer

1. Bruk et separat, fakturert prosjekt for TEST. Velg en europeisk region som skolen har godkjent, og opprett en Firestore Native-database der. En senere godkjent sentral produksjonsrevisjon bruker den etablerte AutoLab-adressen i `autolab-517021`, med en annen database og et annet ark enn TEST.
2. Aktiver Cloud Run, Cloud Build, Artifact Registry, Firestore, Secret Manager, Sheets API, IAM Service Account Credentials API og Cloud Scheduler i prosjektet.
3. Opprett tre tjenestekontoer. Appens konto får Firestore-rollen **Cloud Datastore User** i riktig prosjekt og Secret Manager-lesetilgang på kun lærerskjemaets hemmelighet. En egen rapportkonto får **Redigerer** på bare riktig Google-regneark. Appens konto får **Service Account Token Creator** på bare rapportkontoen, slik at den kan hente et kortlivet Google-token med Sheets-scope. Scheduler-kontoen trenger ingen tilgang til Firestore eller arket. Bruk Googles administrerte Scheduler-tjenesteagent for signering av øktkallet. Ingen nedlastede tjenestenøkler inngår.
4. Bruk en avgrenset TEST-kopi av regnearket med fanene Testresultater, Aktivitet og Feilanalyse. Kontroller eksisterende kolonneoverskrifter i [DATA.md](DATA.md) og [serverens skjema](server/schema.js). Bruk den godkjente, eksisterende produksjonsboken først etter produksjonsgodkjenning. Del hver bok med riktig rapportkonto og autorisert personell. Ingen elev eller nettapp skal få Drive-tilgang. Dersom eierens Google-kontopolicy hindrer deling til rapportkontoen, må arktilgangen avklares før utrulling.

## Installer skytjenesten

1. Bruk den verifiserte utviklingsversjonen til TEST. Kjør `node server/credentials.js` to ganger i et privat terminalvindu for separate koder til faglig tilbakemelding og administrasjon. Legg TEST-kodene i passordbehandleren og de to hashene i Secret Manager som `autolab-teacher-hash` og `autolab-admin-hash`. Kjøretidskontoen trenger lesetilgang til disse hemmelighetene. Bruk administratorkoden for klassetest og opprett personlige lærerkoder til avgrenset tilgang. Terminalutskriften skal ikke lagres som CI-logg eller deles.
2. Bygg den medfølgende Dockerfile. I Cloud Run velger du appens egen tjenestekonto, null minimumsinstanser og for eksempel to maksimumsinstanser for piloten. Begrens TEST-tjenestens HTTPS-adresse med Cloud Run IAM. Gi testkontoene og Scheduler-kontoen invokertilgang på bare TEST-tjenesten. AutoLab håndhever i tillegg egne elev-, lærer- og eksportroller. Sett forespørselens tidsgrense til 90 sekunder. Bruk porten Cloud Run angir. [Dockerfile](Dockerfile)
3. Angi verdiene i tabellen. Bruk tjenestens eksakte HTTPS-origin uten skråstrek eller sti. Ved førstegangsopprettelse kan den forutsigbare Cloud Run-adressen med tjenestenavn, prosjektnummer og region settes, og deretter erstattes med verifisert origin fra tjenestens URL i Cloud Console ved behov. Bruk TEST-tjenestens interne adresse også når TEST-jobben i Cloud Scheduler opprettes.

| Innstilling | Verdi |
| --- | --- |
| AUTOLAB_ORIGIN | Eksakt HTTPS-origin for tjenesten, uten sti |
| AUTOLAB_PROJECT_ID | Google Cloud-prosjektets ID |
| AUTOLAB_ENV | TEST for fiktiv prøve. PROD bare etter godkjent innføring. |
| AUTOLAB_RELEASE | Utelates i TEST. Sett til approved bare i godkjent PROD-revisjon. |
| AUTOLAB_SHEET_ID | ID til arket som tilhører miljøet |
| AUTOLAB_TEACHER_HASH | Secret Manager-referanse til hashens gjeldende versjon |
| AUTOLAB_ADMIN_HASH | Secret Manager-referanse til en separat administratorhash |
| AUTOLAB_SHEETS_EMAIL | Rapportkontoens Google-tjenestekonto |
| AUTOLAB_SCHEDULER_EMAIL | Scheduler-kontoens Google-tjenestekonto |
| AUTOLAB_DATABASE_ID | Utelates ved normal bruk av standard Firestore. Angis kun etter godkjent, isolert gjenoppretting til en navngitt database. |

Eksempel for Cloud Shell inn i **TEST**. Variablene viser navn på ressurser, ikke tilgangskoder.

```sh
gcloud run deploy "$AUTOLAB_SERVICE" \
  --source . --project "$AUTOLAB_PROJECT" --region "$AUTOLAB_REGION" \
  --no-allow-unauthenticated --service-account "$AUTOLAB_RUNTIME_ACCOUNT" \
  --min-instances 0 --max-instances 2 --timeout 90 \
  --set-secrets AUTOLAB_TEACHER_HASH=autolab-teacher-hash:latest,AUTOLAB_ADMIN_HASH=autolab-admin-hash:latest \
  --set-env-vars "AUTOLAB_ENV=TEST,AUTOLAB_ORIGIN=$AUTOLAB_URL,AUTOLAB_PROJECT_ID=$AUTOLAB_PROJECT,AUTOLAB_SHEET_ID=$AUTOLAB_SHEET,AUTOLAB_SHEETS_EMAIL=$AUTOLAB_REPORT_ACCOUNT,AUTOLAB_SCHEDULER_EMAIL=$AUTOLAB_JOB_ACCOUNT"
```

Jobben kjøres for eksempel hvert femte minutt. Angi POST-metode og Scheduler-kontoens OIDC-token. AutoLab krever den eksakte eksportadressen som audience. I den private TEST-tjenesten må også Cloud Run godta denne adressen. Betjeningskallet returnerer bare driftsstatus.

```sh
gcloud run services update "$AUTOLAB_SERVICE" \
  --project "$AUTOLAB_PROJECT" --region "$AUTOLAB_REGION" \
  --add-custom-audiences "$AUTOLAB_URL/Autolab/api/export"

gcloud scheduler jobs create http autolab-export \
  --project "$AUTOLAB_PROJECT" --location "$AUTOLAB_REGION" \
  --schedule '*/5 * * * *' --time-zone Europe/Oslo \
  --uri "$AUTOLAB_URL/Autolab/api/export" --http-method POST \
  --oidc-service-account-email "$AUTOLAB_JOB_ACCOUNT" \
  --oidc-token-audience "$AUTOLAB_URL/Autolab/api/export" \
  --attempt-deadline 90s
```

Konfigurer TTL på feltet expiresAt for Firestore-gruppene sessions, codes og limits. Serveren kontrollerer utløp i sanntid. TTL er etterfølgende opprydding. Beskytt arkets rådatafaner mot manuell radsortering og flytting. Ved endring av ark-ID eller fane-ID må driftsansvarlig gjøre kontrollert migrering av journalens radiallokering. Tjenesten blokkerer automatisk bytte av miljø eller ark i samme database, og eksporten blokkerer oppdaget radkollisjon.

## Sjekk i faktisk TEST før 2AUTB

Etter utrulling kan læreren kjøre én kontroll fra repoet i Cloud Shell. Bruk ID-ene til det separate TEST-prosjektet og TEST-arket. Standardtjenesten heter `autolab-test` i `europe-west3`; oppgi tjeneste og region som siste to argumenter ved annet oppsett. Cloud Shell-kontoen trenger lesetilgang til TEST-tjenesten og invokertilgang. Administratorkoden leses skjult fra terminalen.

```sh
bash ops/test-central.sh "$AUTOLAB_TEST_PROJECT" "$AUTOLAB_TEST_SHEET"
```

Skriptet sperrer produksjonsprosjektet. Det kontrollerer aktiv TEST-revisjon, privat tilgang og ark-ID før innlogging. Kontrollen oppretter en fiktiv klasse med én elev, prøver engangskoden og elevrollen, sender ett testresultat, én aktivitet og ett svarutfall, og prøver omlevering og sperring. De tre hendelses-ID-ene vises når mottaket er bekreftet. Kommandoen venter inntil sju minutter på en vellykket eksport og tom kø. Bruk eventuelt «Kjør nå» på eksportjobben i Cloud Scheduler. Finn hver vist ID nøyaktig én gang i riktig TEST-fane, kontroller testandelen 2/3, og bestill sletting av den fiktive eleven fra lærerbildet etterpå.

1. Åpne AutoLab og velg Lærerpanel. Bruk TEST-administratorkoden og lag den fiktive klassen TEST-2AUTB. Registrer en fiktiv elev med QX og en med ZX. Opprett en fiktiv klasse til og forsøk å bruke en elevkode der. Bare riktig klasse og første innløsning skal godtas. Lag en personlig lærerkode som bare har tilgang til TEST-2AUTB. Kontroller at den kan vise egen klassestatistikk, og at andre klassers ruter avvises.
2. Fra to separate nettleserprofiler, utfør en mestringstest, en utforsking og et øvingssvar. Sjekk at lærerbildet oppdateres og at elevøkten overlever en omlasting. Sett eksportjobben på pause og gjenta. Slå på jobben, og sjekk at alle tre fanene kan motta faktiske TEST-rader med riktige felter og serverberegnet andel.
3. Prøv offline i en åpen fagmodul, gjenoppnå nett og kontroller at egen kø tømmes. Sperr eleven i lærerbildet og kontroller at innsending avvises og at læringsinnholdet fortsatt er tilgjengelig. Lag en ny kode til samme profil og prøv igjen.
4. Bestill sletting av én TEST-elev. Verifiser at profilen først sperres, at eksportarbeideren fjerner elevens rader og journal, og at den andre elevens data ligger der fortsatt. Sjekk sikkerhetskopi, arktilgang, kostnad og loggføring før eventuell produksjonsgodkjenning.

I PROD opprettes personlig elevkode fra en engangslenke for **2AUTB**. Synlige elevreferanser har uavhengig ID, også ved like initialer. Elevene får ingen tilgang til arket. Skift lærerens nøkkel ved endring av driftsansvar eller mistanke om innsyn. Distribuer ny hash og flytt trafikken til ny revisjon, slik at eldre lærerøkter avvises.

Utviklere kan kjøre `npm run test:data` og `npm test` uten skytilgang. De bruker fiktive profiler, et lokalt HTTP-oppsett og en erstatning for Google-arket. Med Firestore Emulator på lokal port 8080 kan adapteren også prøves med `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npm run test:firestore`. Emulatoren er bare et testverktøy.

## Oppbevaring, sletting og gjenoppretting

- Velg oppbevaringstid før PROD. Planlegg organisatorisk kontroll ved skoleårsbytte. Læreren kan bestille sletting per elev gjennom administrasjonen. Fullført sletting krever at eksportjobben får kjøre ferdig. En kortlivet kopi kan fortsatt finnes i avtalte sikkerhetskopier til de utløper. Lokale nettleserdata må fjernes på den aktuelle enheten separat. Hendelser eldre enn 90 dager avvises ved ettersending.
- Opprett sikkerhetskopier av Firestore etter godkjent rutine. For en liten pilot kan daglig backup med sju dagers oppbevaring være startpunktet. Hold en beskyttet kopi av godkjent rapport ved behov. Sikkerhetskopier er elevdata og skal ha samme tilgangs- og sletteregler som journalen.
- Ved gjenoppretting, pause innsamling og eksport og gjenopprett databasen i et isolert miljø eller til en navngitt Firestore-database. Avstem arkposisjoner, ID-er og godkjente slettinger før data brukes. Fjern eller sperr gamle økter. Bruk navngitt database i tjenesten først etter skoleeiers avklaring. Ved dobbeltføring, flyttede rader eller uavklart arktilgang skal eksporten fortsatt være pauset frem til avstemming.
- Følg opp eksportfeil, ventende hendelser, kostnad og arkstørrelse. Lærersiden viser siste vellykkede eksport og om køen er tom. Ved stopp i Sheets kan journalen fortsatt motta data. Apps Script-mottaket skal ikke skrive til den samme produksjonsboken parallelt. Ved feil i en revisjon, rull tilbake den samme Cloud Run-tjenesten og behold databasen. API-et kan pauses ved behov. Gjennomgå lagringstiden for leverandørens forespørselslogger, som kan inneholde IP-adresser. AutoLab logger ikke elevdata, koder eller resultatinnhold i egen serverlogg.
- Skolen styrer oppbevaring og deling. En engangskode beviser besittelse av koden, og utleveringen må skje direkte. Lærerkoden er én faktor med høy entropi. Ikke del den mellom uavhengige lærerroller. En senere utvidelse til flere administratorer krever individuelt revisjonsspor og separate lærerkontoer.
