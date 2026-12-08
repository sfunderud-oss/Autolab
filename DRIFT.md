# Oppsett og drift av AutoLab

Denne veiledningen bruker én skolegodkjent Google Cloud-konto som læreren eller den utpekte driftsansvarlige administrerer. Læreren kan gjøre engangsoppsettet i Google Cloud Console eller Cloud Shell. Den løpende driften krever bare nettleser og skytjenesten.

## Opprett isolerte miljøer

1. Opprett et separat prosjekt med aktiv fakturering for TEST og et annet for eventuell PROD. Velg en europeisk region som skolen har godkjent. Opprett en Firestore Native-database i hvert prosjekt. Opprett først TEST.
2. Aktiver Cloud Run, Cloud Build, Artifact Registry, Firestore, Secret Manager, Sheets API, IAM Service Account Credentials API og Cloud Scheduler i prosjektet.
3. Opprett tre tjenestekontoer. Appens konto får Firestore-rollen **Cloud Datastore User** i riktig prosjekt og Secret Manager-lesetilgang på kun lærerskjemaets hemmelighet. En egen rapportkonto får **Redigerer** på bare riktig Google-regneark. Appens konto får **Service Account Token Creator** på bare rapportkontoen, slik at den kan hente et kortlivet Google-token med Sheets-scope. Scheduler-kontoen trenger ingen tilgang til Firestore eller arket. Bruk Googles administrerte Scheduler-tjenesteagent for signering av øktkallet. Ingen nedlastede tjenestenøkler inngår.
4. Bruk en avgrenset TEST-kopi av regnearket med fanene Testresultater, Aktivitet og Feilanalyse. Kontroller eksisterende kolonneoverskrifter i [DATA.md](DATA.md) og [serverens skjema](server/schema.js). Bruk den godkjente, eksisterende produksjonsboken først etter produksjonsgodkjenning. Del hver bok med riktig rapportkonto og autorisert personell. Ingen elev eller nettapp skal få Drive-tilgang. Dersom eierens Google-kontopolicy hindrer deling til rapportkontoen, må arktilgangen avklares før utrulling.

## Installer skytjenesten

1. Bruk den verifiserte utviklingsversjonen til TEST. Kjør `node server/credentials.js` i et privat terminalvindu. Legg lærerkoden i lærerens passordbehandler og den viste hashen i Secret Manager som for eksempel `autolab-teacher-hash`. Terminalutskriften skal ikke lagres som CI-logg eller deles.
2. Bygg den medfølgende [Dockerfile](Dockerfile). I Cloud Run velger du appens egen tjenestekonto, null minimumsinstanser og for eksempel to maksimumsinstanser for piloten. La tjenestens HTTPS-adresse nås uten Cloud Run-kontopålogging. AutoLab håndhever deretter elev-, lærer- og eksportinnlogging selv. Sett forespørselens tidsgrense til 90 sekunder. Bruk porten Cloud Run angir.
3. Angi verdiene i tabellen. Bruk tjenestens eksakte HTTPS-origin uten skråstrek eller sti. Ved førstegangsopprettelse kan den forutsigbare Cloud Run-adressen med tjenestenavn, prosjektnummer og region settes, og deretter erstattes med verifisert origin fra tjenestens URL i Cloud Console ved behov. Bruk samme valgte adresse når Scheduler-jobben opprettes. Dette er to revisjoner av samme permanente tjeneste.

| Innstilling | Verdi |
| --- | --- |
| AUTOLAB_ORIGIN | Eksakt HTTPS-origin for tjenesten, uten sti |
| AUTOLAB_PROJECT_ID | Google Cloud-prosjektets ID |
| AUTOLAB_ENV | TEST for fiktiv prøve. PROD bare etter godkjent innføring. |
| AUTOLAB_RELEASE | Utelates i TEST. Sett til approved bare i godkjent PROD-revisjon. |
| AUTOLAB_SHEET_ID | ID til arket som tilhører miljøet |
| AUTOLAB_TEACHER_HASH | Secret Manager-referanse til hashens gjeldende versjon |
| AUTOLAB_SHEETS_EMAIL | Rapportkontoens Google-tjenestekonto |
| AUTOLAB_SCHEDULER_EMAIL | Scheduler-kontoens Google-tjenestekonto |
| AUTOLAB_DATABASE_ID | Utelates ved normal bruk av standard Firestore. Angis kun etter godkjent, isolert gjenoppretting til en navngitt database. |

Eksempel for Cloud Shell inn i **TEST**. Variablene viser navn på ressurser, ikke tilgangskoder.

```sh
gcloud run deploy "$AUTOLAB_SERVICE" \
  --source . --project "$AUTOLAB_PROJECT" --region "$AUTOLAB_REGION" \
  --allow-unauthenticated --service-account "$AUTOLAB_RUNTIME_ACCOUNT" \
  --min-instances 0 --max-instances 2 --timeout 90 \
  --set-secrets AUTOLAB_TEACHER_HASH=autolab-teacher-hash:latest \
  --set-env-vars "AUTOLAB_ENV=TEST,AUTOLAB_ORIGIN=$AUTOLAB_URL,AUTOLAB_PROJECT_ID=$AUTOLAB_PROJECT,AUTOLAB_SHEET_ID=$AUTOLAB_SHEET,AUTOLAB_SHEETS_EMAIL=$AUTOLAB_REPORT_ACCOUNT,AUTOLAB_SCHEDULER_EMAIL=$AUTOLAB_JOB_ACCOUNT"
```

Jobben kjøres for eksempel hvert femte minutt. Angi POST-metode og Scheduler-kontoens OIDC-token. Audience må være eksakt eksportadresse inkludert stien. Betjeningskallet returnerer bare driftsstatus.

```sh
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

Etter utrulling kan læreren kjøre kontrollen fra repoet i Cloud Shell. Bruk den verifiserte HTTPS-adressen fra eget Cloud Run-prosjekt og ID-en til det separate TEST-arket. Les bare inn koden for TEST.

```sh
IFS= read -rs autolab_test_key
printf '%s' "$autolab_test_key" | npm run test:cloud -- "$AUTOLAB_URL" "$AUTOLAB_SHEET"
unset autolab_test_key
```

Kommandoen kontrollerer TEST-merket før innlogging og avbryter hvis lærerøkten peker til et annet ark. Den oppretter en fiktiv klasse med én elev, prøver engangskoden og elevrollen, sender ett testresultat, én aktivitet og ett svarutfall, og prøver omlevering og sperring. De tre hendelses-ID-ene vises når mottaket er bekreftet. Kommandoen venter inntil sju minutter på en vellykket eksport og tom kø. Bruk eventuelt «Kjør nå» på eksportjobben i Cloud Scheduler. Finn hver vist ID nøyaktig én gang i riktig TEST-fane, kontroller testandelen 2/3, og bestill sletting av den fiktive eleven fra lærerbildet etterpå.

1. Åpne AutoLab og velg Læreradministrasjon. Bruk lærerens TEST-kode og lag den fiktive klassen TEST-2AUTB. Registrer en fiktiv elev med QX og en med ZX. Opprett en fiktiv klasse til og forsøk å bruke en elevkode der. Bare riktig klasse og første innløsning skal godtas.
2. Fra to separate nettleserprofiler, utfør en mestringstest, en utforsking og et øvingssvar. Sjekk at lærerbildet oppdateres og at elevøkten overlever en omlasting. Sett eksportjobben på pause og gjenta. Slå på jobben, og sjekk at alle tre fanene kan motta faktiske TEST-rader med riktige felter og serverberegnet andel.
3. Prøv offline i en åpen fagmodul, gjenoppnå nett og kontroller at egen kø tømmes. Sperr eleven i lærerbildet, og kontroller at en ny læringsside og innsending avvises. Lag en ny kode til samme profil, og prøv igjen.
4. Bestill sletting av én TEST-elev. Verifiser at profilen først sperres, at eksportarbeideren fjerner elevens rader og journal, og at den andre elevens data ligger der fortsatt. Sjekk sikkerhetskopi, arktilgang, kostnad og loggføring før eventuell produksjonsgodkjenning.

I PROD oppretter læreren **2AUTB** og utsteder kodene enkeltvis. Synlige elevreferanser har uavhengig ID, også ved like initialer. Elevene får ingen tilgang til arket. Skift lærerens nøkkel ved endring av driftsansvar eller mistanke om innsyn. Distribuer ny hash og flytt trafikken til ny revisjon, slik at eldre lærerøkter avvises.

Utviklere kan kjøre `npm run test:data` og `npm test` uten skytilgang. De bruker fiktive profiler, et lokalt HTTP-oppsett og en erstatning for Google-arket. Med Firestore Emulator på lokal port 8080 kan adapteren også prøves med `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npm run test:firestore`. Emulatoren er bare et testverktøy.

## Oppbevaring, sletting og gjenoppretting

- Velg oppbevaringstid før PROD. Planlegg organisatorisk kontroll ved skoleårsbytte. Læreren kan bestille sletting per elev gjennom administrasjonen. Fullført sletting krever at eksportjobben får kjøre ferdig. En kortlivet kopi kan fortsatt finnes i avtalte sikkerhetskopier til de utløper. Lokale nettleserdata må fjernes på den aktuelle enheten separat. Hendelser eldre enn 90 dager avvises ved ettersending.
- Opprett sikkerhetskopier av Firestore etter godkjent rutine. For en liten pilot kan daglig backup med sju dagers oppbevaring være startpunktet. Hold en beskyttet kopi av godkjent rapport ved behov. Sikkerhetskopier er elevdata og skal ha samme tilgangs- og sletteregler som journalen.
- Ved gjenoppretting, pause innsamling og eksport og gjenopprett databasen i et isolert miljø eller til en navngitt Firestore-database. Avstem arkposisjoner, ID-er og godkjente slettinger før data brukes. Fjern eller sperr gamle økter. Bruk navngitt database i tjenesten først etter skoleeiers avklaring. Ved dobbeltføring, flyttede rader eller uavklart arktilgang skal eksporten fortsatt være pauset frem til avstemming.
- Følg opp eksportfeil, ventende hendelser, kostnad og arkstørrelse. Lærersiden viser siste vellykkede eksport og om køen er tom. Ved stopp i Sheets kan journalen fortsatt motta data. Apps Script-mottaket skal ikke skrive til den samme produksjonsboken parallelt. Ved feil i en revisjon, rull tilbake den samme Cloud Run-tjenesten og behold databasen. API-et kan pauses ved behov. Gjennomgå lagringstiden for leverandørens forespørselslogger, som kan inneholde IP-adresser. AutoLab logger ikke elevdata, koder eller resultatinnhold i egen serverlogg.
- Skolen styrer oppbevaring og deling. En engangskode beviser besittelse av koden, og utleveringen må skje direkte. Lærerkoden er én faktor med høy entropi. Ikke del den mellom uavhengige lærerroller. En senere utvidelse til flere administratorer krever individuelt revisjonsspor og separate lærerkontoer.
