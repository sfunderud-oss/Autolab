# Sentral resultatlagring i AutoLab

## Samlet bruk i produksjon

Administrator kan se uketall for sidevisninger, fullførte tester og fullførte aktiviteter under «Samlet bruk». Tellingen omfatter både offentlig bruk og klasseprofiler. Nettleseren sender sidetype eller fagmodul og tellertype uten informasjonskapsler eller henvisningsadresse. Firestore lagrer en sum per uke og fagmodul uten elev-ID, klasse, svar eller resultater. Sidevisninger teller åpninger og omlastinger. Innsending krever nett, og kapasitetsgrensen kan redusere antallet som registreres ved høy belastning. Tallene beskriver hendelser og kan brukes til å se bruksmønster. Rapporter per klasse og elev fortsetter i den innloggede statistikken og i den planlagte Sheets-eksporten.

## Felles rapportformat og eldre TEST-oppsett

Denne veiledningen beskriver det eksisterende Apps Script-oppsettet for TEST og det felles rapportformatet. Cloud Run bruker de samme arkfanene og hendelsestypene. Den godkjente 2AUTB-innføringen prøver fiktive data i et eget Firestore-navnerom og et eget kontrollark i den eksisterende infrastrukturen. [Produksjonsarkitektur](PRODUKSJON.md) · [Aktiveringsrutine](DRIFT.md#aktiver-2autb-i-produksjon)

På `develop` fortsetter alle fire modulene å fungere lokalt. Standardkonfigurasjonen sender ingen hendelser over nett. Bare fiktive TEST-profiler kan legge hendelser i den lokale TEST-køen. Regnearkets tre målfaner og kolonneoverskrifter er kontrollert. Ingen rader, tillatelser eller innstillinger i Google Drive er endret.

## Profil og migrering

Startsiden har ett felt for initialer og ett for klassekode. Verdiene skrives i store bokstaver. Hver opprettelse får en tilfeldig UUID v4 og kan velges igjen fra «Bytt profil». To profiler med like initialer og klasse kan derfor holdes adskilt. Profilen følger sidene på samme nettadresse. Den er en lokal etikett for egenvurdering uten bekreftet identitet.

Den første opprettede profilen med samsvarende initialer leser eldre resultater fra Måleteknikk og begge nivåer i Motor, kabel og vern. Den første profilen i nettleseren kan arve tidligere, felles Frekvensomformer-resultater og innstillinger fra fri MX2-øving. Opprett først profilen til personen som brukte den tidligere Frekvensomformer-progresjonen hvis den skal videreføres. Nye verdier skrives i profil-ID-nøkler. Eldre nøkler beholdes. Det sendes ingen historisk progresjon til regnearket. I en nettleser som sperrer lagring kan en profil brukes midlertidig på åpen side.

## Hendelser

| Fane | Når hendelsen opprettes | Verdier i tillegg til felles felter |
| --- | --- | --- |
| Testresultater | Etter siste gyldige svar i en fullført mestringstest | `nivaa`, `riktige`, `antall`, serverberegnet `andel` |
| Aktivitet | Eleven markerer en utforsking som fullført, fullfører industrisaken, eller avslutter et målbart arbeidsintervall | `aktivitet_id`, `type`, `aktiv_sek` |
| Feilanalyse | Gyldige øvingssvar, også nye forsøk, og hvert svar fra en gjennomført mestringstest | `oppgave_id`, `begrep_id`, `riktig` som tallet 0 eller 1 |

De felles kolonnene begynner med `hendelse_id, tid_utc, profil_id, initialer, klasse, modul_id, kapittel_id`. Alle faner slutter med `appversjon, datamiljo`. Tiden følger ISO 8601 i UTC med millisekunder. Testandel er `riktige / antall` som et tall fra 0 til 1. Nettleseren sender antall, og mottaket avviser en klientberegnet andel. Stabile modul-ID-er er `maaleteknikk`, `motorvern`, `frekvens` og `prosess`. Kapitler bruker `k1`, `k2` og videre, med `industri` for den gjennomgående motormoduloppgaven. Lagrede oppgavenumre identifiserer faste bankoppgaver eller en bestemt oppgavemal. Variabler som trekkes, oppgavetekst og elevsvar inngår aldri i ID-en. Behold eksisterende ID-er ved revisjon og tildel en ny ID når en oppgave byttes ut. Begrepene grupperer svar etter fagtema i modulen.

Aktiv arbeidstid er et konservativt estimat. Bare intervaller mellom to reelle brukerhandlinger med inntil 15 sekunder mellom på en synlig side med fokus teller. Klokken avsluttes ved kapittel- eller profilbytte, tap av fokus, skjult side og hvert minutt. Tid etter siste handling, pauser og passiv lesing uten interaksjon regnes ikke med. Aktivitet `fullfort` og arbeidstid `aktiv_tid` holdes adskilt, slik at tid kan summeres uavhengig av antall fullføringer. Selvmarkert utforsking er en egenvurdering. Avbrutte tester gir verken testresultat eller testsvar i Feilanalyse.

Bruk `profil_id`, modul, kapittel og nivå når utvikling over tid vises. Bruk `SUM(riktige) / SUM(antall)` for en samlet testandel med ulik testlengde. Antall rader i Feilanalyse er antall registrerte svarforsøk. Summen av `riktig` gir riktige svar, og differansen gir feil svar. Filtrer på `type` før antall fullføringer eller `SUM(aktiv_sek)` beregnes. Hold datamiljøet TEST adskilt fra en eventuell framtidig produksjonsstatistikk. Ingen fritekstsvar, fasit, passiv nettlesertid, e-post eller fullt navn samles inn.

## Installer en avgrenset TEST-prøve

1. **Forbered regnearket.** Bruk lærerens ark eller en særskilt TEST-kopi med de samme tre fanene. Kontroller «Begrenset» deling og gi bare autoriserte lærere tilgang. Kopier arket sin ID fra adressen mellom `/d/` og `/edit`. Koden oppretter ingen faner eller deling automatisk.
2. **Legg inn mottaket.** Åpne *Utvidelser → Apps Script*. Lim inn [Code.gs](sheets/Code.gs) som prosjektets kode. Under *Prosjektinnstillinger → Skriptegenskaper* angis `AUTOLAB_ENV=TEST`, `AUTOLAB_SPREADSHEET_ID` og `AUTOLAB_SIGNING_SECRET`. Bruk en tilfeldig hemmelighet på minst 32 tegn, for eksempel 32 tilfeldige byte kodet som hex fra en passordgenerator. Kjør `kontrollerTestark` som eier for å godkjenne tilgangen og bekrefte overskriftene uten å skrive.
3. **Opprett TEST-distribusjonen.** Distribuer som nettapp med kjøring som eier. Det signerende mellomleddet trenger en `/exec`-adresse det kan nå med server-til-server-kall. «Alle» kan være nødvendig og må være tillatt i skolemiljøet. Et usignert kall får ingen skrivetilgang. Bruk verken kontoendringer eller åpnere Drive-deling for å omgå organisasjonens begrensninger.
4. **Kjør TEST-mellomleddet bak HTTPS.** Start `node sheets/test-gateway.js` med Node.js 24 på en tjeneste du kontrollerer. Angi `AUTOLAB_ORIGIN` lik AutoLabs eksakte origin, `AUTOLAB_SCRIPT_URL` lik nettappens `/exec`-adresse og samme `AUTOLAB_SIGNING_SECRET` som i Apps Script. Angi en egen tilfeldig `AUTOLAB_TEST_TOKEN` på minst 32 tegn. Oppbevar begge hemmelighetene som tjenestens miljøhemmeligheter. Nettet skal bare nå mellomleddet over HTTPS. Stien for POST er `/api/autolab-test`.
5. **Slå på bare i TEST-kopien.** Sett `endpoint` i [data-config.js](data-config.js) til mellomleddets HTTPS-adresse med stien `/api/autolab-test`. Ikke endre standardverdien i en åpen elevpublisering. Bruk en fiktiv profil som `QX` i `TEST-A`. Fra forsiden åpner du «TEST-synkronisering» og skriver inn den separate TEST-tilgangskoden. Koden lagres bare i nettleserfanens øktlagring. Lukk fanen og roter koden etter prøven. Verifiser én arbeidsøkt med fiktive data og sammenlign resultatrader og typekolonner.
6. **Prøv gjenoppretting.** Koble fra nettet, besvar en øvingsoppgave, og åpne siden igjen før du kobler til. Bekreft at samme hendelses-ID blir levert én gang, også etter et forsøk der kvitteringen forsvinner. Sjekk at eleven får feilmelding hvis køen stopper eller mottaket avviser en hendelse. En avvist hendelse med gyldig ID legges i lokal feilkø for TEST-utvikling.

## Tilgang, datavern og drift

- Apps Script godtar en kortlivet HMAC-signert forespørsel fra mellomleddet. Nettleseren får aldri signeringsnøkkelen. Mellomleddet avgrenser origin, autentiserer TEST-økten, begrenser størrelse, rate og tidsbruk, og svarer kun med hendelses-ID-er og status. Origin alene er ingen autentisering. Ingen av tjenestene tilbyr lesing fra arket.
- Mottaket sjekker alle felter mot eksakte skjemaer, tillatte ID-formater og grenser, og avviser vilkårlige eller ekstra felter. Bare trygge tekstprefikser, ISO-tider og tall når arket, slik at tekst som f.eks. `=SUM(...)` eller `+...` ikke kan bli en formel. Andel beregnes hos mottaket. En skriptlås holder ID-kontroll og skriving samlet. Koble bare ett Apps Script-prosjekt til hvert TEST-ark. Om kvitteringen forsvinner etter skriving, gjenkjennes hendelsen ved neste forsøk.
- Ventende hendelser ligger som separate poster i nettleseren og slettes ved bekreftet lagring eller duplikat. Nettfeil utløser gradvis lengre pauser mellom forsøk, opptil 60 sekunder, og ny nettforbindelse kan starte ny sending. Køen har plass til 2 000 hendelser. Sperret nettleserlagring gir midlertidig kø på gjeldende side. Pilotmottaket leser et begrenset ID-kolonneområde under lås og skal ikke brukes som database ved større volum.
- En holder av TEST-koden kan konstruere en syntetisk hendelse. En nettapp som kan nås offentlig kan fremdeles rammes av misbruk av plattformkvoten. Initialer og lokal profil-ID beviser ikke identitet. TEST-resultatene er ikke grunnlag for formell vurdering.
- Før eventuell skolebruk bør mottaket ligge bak skoleeiers OIDC-innlogging, for eksempel Cloud Run med IAP eller skolens eksisterende identitetsløsning. Serveren må knytte hver økt til en tillatt klasse, kontrollere autorisasjon og bruke transaksjonell hendelseslagring med unik indeks på hendelses-ID. En serveridentitet med avgrenset tilgang kan skrive aggregerte data videre til et lukket regneark. Hvis resultater skal brukes formelt, må også faget og fasitvalideringen flyttes til en betrodd server. Avklar formål, behandlingsgrunnlag, tilgang, lagringstid og sletting med skoleeier. Denne leveransen inneholder ingen PROD-mottaksrute.

## Verifisering

`npm run test:data` kjører mottakskoden med en syntetisk Sheets- og låsadapter og tester det faktiske Node-mellomleddet over HTTP. Playwright prøver alle fire moduler med fiktive profiler, og bruker et simulert nettmottak for å kontrollere kø, avbrutt levering og gjenoppretting. Faktisk kjøring i lærerens Apps Script-distribusjon må verifiseres når TEST-installasjonen er gjort.

## Fabrikkprogresjon

En gjest får lokal fabrikkprogresjon i nettleseren. Skoleprofilens status hentes fra elevøkten. Den første stasjonen i fire fagmoduler knyttes til minst 80 prosent på den ordinære kapitteltesten i første kapittel. For PID kontrollerer serveren oppdragets to regulatorforsøk og fagvalget før den registrerer en aktivitet for eksport. Ny innsending av samme godkjente PID-oppdrag gir ingen ekstra tildeling. Elevens kurver og fritekst inngår ikke i eksporten.

Administrator åpner spillmodus globalt i lærerpanelet. For skoleprofiler må spillmodus også være aktivert for klassen. Konkurransetillatelsen har en egen bryter. En lærer kan administrere tildelte klasser. Den ordinære fagvisningen er tilgjengelig i begge moduser.
