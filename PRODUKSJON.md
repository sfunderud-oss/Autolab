# AutoLab – permanent produksjonsløsning

**Premisser for første utprøving · 2AUTB · 7. desember 2026**

## Offisiell nettside

AutoLab har én offisiell HTTPS-adresse på Cloud Run, med GitHub som kilde for alle endringer. Læringsdelen er offentlig uten innlogging med `LOCAL` og `AUTOLAB_AUDIENCE=all`. Programversjon og oppdateringsdato vises i sidene. Lærere kan bruke AutoLabs lærerkode for å sende faglige kommentarer med modul, kapittel, eventuell oppgave-ID og programversjon. Firestore lagrer faglige kommentarer i `feedback`. Lokal profil og progresjon blir i nettleseren. I `LOCAL` er student-API, elevinnsamling, klassestatistikk og Sheets-eksport avstengt. [Åpne for offentlig læring](DRIFT.md#åpne-for-offentlig-læring)

### Valg av fast adresse

- **Cloud Run-adressen** er klar når tjenesten er opprettet, uten domenekjøp. Velg den som fast adresse dersom et eget navn ikke blir valgt før deling.
- **Eget HTTPS-navn** kan knyttes til Cloud Run. Bruk et underdomene på et eksisterende domene dersom eier kan godkjenne DNS-endringer, eller registrer et eget `.no`-domene etter godkjent navn og pris. Et eksternt HTTPS-lastbalanseringsoppsett med administrert sertifikat kan peke på Cloud Run og avgrense andre innganger. Direkte Cloud Run-domenekobling må vurderes mot valgt region, funksjonsstatus og krav til stabil drift. Verifiser eierskap, DNS, sertifikat, kanonisk adresse og løpende kostnad før lenken deles. [Google om egne domener](https://cloud.google.com/run/docs/mapping-custom-domains) · [Norid om domeneregistrering](https://www.norid.no/no/nytt-domenenavn/)

Ved revisjonsbytte på samme adresse bevarer nettleseren progresjon så lenge lagringsnøklene og lesingen av gamle formater beholdes. GitHub Pages og Sites har hver sin origin. Overgang derfra krever eksport og import i samme nettleser før de gamle adressene avvikles. Kontroller reell flytting etter en prøve med fiktive data, og avvikle først etter prosjekteiers godkjenning. [Driftsveiledning](DRIFT.md#flytt-lokal-progresjon)

## Sentral tjeneste etter godkjenning

AutoLab leveres som én Cloud Run-tjeneste på samme HTTPS-adresse. Læringssidene er åpne, og elever som deltar i en klasse, kan knytte profilen til klassen med en personlig engangskode. Firestore fører mottaksjournalen. En planlagt jobb eksporterer til de eksisterende fanene i Google Sheets. Lærerpublikum bruker ett panel og én økt. Tjenesten kan skalere til null. [Stegvis driftsoppsett](DRIFT.md)

```mermaid
flowchart LR
    E["Elev · initialer, klasse og personlig kode"] <-->|"HTTPS og husket elevøkt"| A["Cloud Run · AutoLab"]
    L["Lærer · egen innlogging"] <-->|"Klasser, koder, progresjon og sperring"| A
    A <-->|"Varig journal og økter"| D["Firestore"]
    S["Cloud Scheduler"] -->|"Signert eksportkall"| A
    A -->|"Sheets API · faste rader"| R["Eksisterende Google Sheets"]
```

| Alternativ | Vurdering for 2AUTB |
| --- | --- |
| Google Apps Script alene med innebygde elevkoder | Liten direkte plattformkostnad. Ville kreve ny innlogging og grensesnitt i HTML Service, samt vedlikehold av økter og data i et ark. Én skriptlås og den eksisterende ID-skanningen gir dårligere reserve ved lang kø eller feil i Sheets. Beholdes som eksisterende TEST-oppsett. |
| **Én Cloud Run-tjeneste med Firestore og Sheets API** | Beholder statiske fagmoduler, lokal progresjon og arkformat. Ingen ekstern leverandør for personidentitet. Firestore gir atomisk engangskode, sperring og varig resultatmottak. Sheets kan være nede uten å stoppe mottaket. |
| Cloudflare Workers og D1 | Et permanent lavkostalternativ. Krever en ekstra leverandør, tilpasning til en ny kjøretid og separat Google-tilgang. Ved å holde kjøring, journal og eksport i Google blir oppsettet enklere å overta. |

GitHub Pages kan fortsatt levere dagens lokale utgave. Den sentrale utgaven bruker én adresse for lærer, elev og API, slik at øktene kan være sikre nettleserkapsler og appen slipper å dele innloggingsopplysninger på tvers av origins. Produksjonsoppsettet kjører på samme tjenestetype som isolert TEST. [Cloud Run](https://cloud.google.com/run/docs/overview/what-is-cloud-run) · [Apps Script-kvoter](https://developers.google.com/apps-script/guides/services/quotas) · [Cloudflare Workers-priser](https://developers.cloudflare.com/workers/platform/pricing/)

## Tilgang og bruk

Den delte lærerkoden gir tilgang til å sende faglige tilbakemeldinger. Personlige lærerkoder gir tilgang til statistikk, elevkoder og sperring i klassene administratoren tildeler. En egen administratorkode gir tilgang til klasseopprettelse, lærerrettigheter, sletting og det felles eksportarket. Statistikken i panelet kan avgrenses etter klasse, elev, fagmodul og dato. Klassesnittet bruker siste forsøk per elev i utvalget.

- **Lærer.** Én administrator for første pilot. Læreren logger inn med en separat, tilfeldig generert lærerkode og bruker en økt på inntil åtte timer. Grensesnittet viser klasser og elevprofiler, lar læreren opprette og erstatte personlige engangskoder, sperre elever og bestille sletting. Læreren oppretter først klassen 2AUTB. Flere klasser kan registreres i samme installasjon.
- **Elev.** Læreren gir én personlig engangskode til hver elev. Koden bindes til klassen, utløper etter sju dager og kan brukes én gang. Eleven skriver initialer, klasse og koden. Nettleseren husker deretter økten i opptil 30 dager. Den samme elevprofilen og lokale progresjonen kan videreføres etter ny kode. Elever som allerede har en lokal profil med samme initialer og klasse kan uttrykkelig velge å knytte den til den nye innloggingen. Initialer og klasse alene gir ingen adgang.
- **Sperring.** Læreren kan sperre en elev eller erstatte koden. Begge handlingene tilbakekaller tidligere økter og ubrukte koder. Sperrede økter kan ikke åpne nye sentrale læringssider eller levere hendelser. En allerede åpen side og lokal progresjon kan fortsatt eksistere i elevens nettleser. Bruk individuell utlevering, og logg ut på delt utstyr.
- **Læringsdata.** Tjenesten har ingen rute som gir en elev innsyn i, endring av eller sletting av journalen. Profil-ID, initialer, klasse og datamiljø fylles inn av serveren etter verifisert økt. Testresultater gir progresjon over tid, og lærerbildet viser en oppsummering. Fullt navn, elevens e-post, fritekst og passiv nettlesertid blir ikke samlet inn. Lærerbildet og det begrenset delte arket er separate fra elevtilgangen.

## Resultatflyt

1. Læringsmotoren legger gyldige resultater, aktivitet og svarutfall i en lokal kø bundet til den sentrale elevprofilen. Dagens lokale progresjon og det eldre TEST-oppsettet beholdes. Eldre øving eller lokale TEST-hendelser sendes ikke som produksjonsdata. Ved bytte fra GitHub Pages til Cloud Run blir eldre fremgang liggende på den opprinnelige nettadressen fordi nettleseren isolerer lagring per origin.
2. Nettleseren forsøker igjen ved forbindelsesbrudd eller midlertidig feil. Ved profilbytte ligger den gamle køen igjen, og sendes først når samme elev logger inn. Et fagkapittel som allerede er åpent kan fortsatt brukes uten nett. Første innlogging og åpning av nye sentrale sider krever nett.
3. Firestore bekrefter mottak etter en transaksjon. Samme hendelses-ID og innhold fra samme elev gir duplikatkvittering. Endret innhold eller annen eier avvises. Tjenesten validerer skjema, modul, kapittel og resultatgrenser, beregner testandel og oppdaterer lærerens progresjonsoppsummering. Klientens oppgaveutfall egner seg til læringsoppfølging. Formell vurdering krever serverstyrt fasitkontroll.
4. Eksporten reserverer en fast rad per ID og skriver med RAW til Testresultater, Aktivitet og Feilanalyse. Migreringen starter etter siste eksisterende rad. Tapt kvittering gir ny skriving til samme rad. Mottaket fortsetter når arket er utilgjengelig. Arket må beholde fanenavn, overskrifter og faste radposisjoner i rådatafanene. Bruk rapportfaner og filtervisninger til presentasjon.

## Sikkerhet og drift

Serveren lagrer hasher av elevkoder og sesjonsnøkler. Lærerkoden genereres med 256 bit tilfeldighet, lagres av læreren i passordbehandleren og verifiseres mot en saltet scrypt-hash i Secret Manager. Ved bytte av lærerkode avvises gamle lærerøkter på den nye revisjonen. Elev- og lærerøkter er adskilt. Produksjonskapslene bruker Secure, HttpOnly og SameSite Strict. Skrivbare nettleserkall krever eksakt origin. Eksporten har egen Google-signert tjenesteidentitet og kortlivede nøkkelfrie Sheets-legitimasjoner. Legitimasjoner skal ligge utenfor repoet.

Firestore er journalen. Regnearket er en kontrollert eksport. En slettebestilling sperrer eleven umiddelbart. Eksportarbeideren fjerner elevens rader, hendelser, sesjoner og profil i avgrensede grupper. Den rydder også poster som venter på eksport. Fra en allerede utlevert nettleser må lokal progresjon og kø fjernes på enheten ved behov. Oppbevaringstid, sikkerhetskopiering, kontroll av sletting og gjenoppretting følger [driftsveiledningen](DRIFT.md).

For en modellklasse på 25 elever, tre økter i uken i 32 uker og 24 hendelser per økt blir det rundt 57 600 hendelser i året. Serverløs drift med skalering til null har et planleggingsanslag på **USD 0–10 per måned** for denne piloten, før skatt og uten utviklingsarbeid eller administrasjonstid. Google-fakturering må være aktivert, og reell pris varierer med region, databasedrift, sikkerhetskopier, logger og trafikktopper. Budsjettvarsler og skaleringsgrenser settes ved oppstart. [Cloud Run-priser](https://cloud.google.com/run/pricing) · [Firestore-priser](https://firebase.google.com/docs/firestore/pricing) · [Sheets API-kvoter](https://developers.google.com/workspace/sheets/api/limits)

## Godkjenning før produksjonsstart

1. Sett opp den permanente arkitekturen i et isolert TEST-prosjekt og gi rapportidentiteten tilgang til en TEST-kopi av arket.
2. Prøv med to fiktive elevprofiler i samme klasse og minst én i en annen. Verifiser engangsbruk, husket økt, ny kode, sperring, offline-kø, idempotent eksport og sletting i det faktiske TEST-arket.
3. Verifiser backup og gjenoppretting i isolert miljø og bekreft deling, oppbevaringstid, budsjett og lærerens driftsansvar.
4. Etter godkjent produksjonsrelease opprettes klassen 2AUTB. Utvidelse til flere klasser vurderes etter faglig og teknisk evaluering av piloten. main står uendret frem til godkjenning.
