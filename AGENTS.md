# AutoLab – prosjektinstruks
Les PEDAGOGIKK.md, ROADMAP.md og STATUS.md før endring.
- main er stabil elevversjon. Arbeid på develop eller egen gren fra develop. Ingen merge til main uten uttrykkelig godkjenning.
- Bruk Cloud Run som eneste offisielle publiseringskanal. Læringsdelen er offentlig uten konto eller innlogging. Publiser ordinære godkjente kodeendringer automatisk på samme adresse etter grønn CI. Bruk privat tilgang til upubliserte kandidater. Avvikle tidligere adresser etter verifisert overgang og uttrykkelig godkjenning.
- Bruk ett lærerpanel og én AutoLab-økt for tilbakemeldinger, statistikk og administrasjon. Delte tilbakemeldingskoder gir ingen elevtilgang. Personlige lærerkoder gir kun tilgang til tildelte klasser. Bruk egen administratorkode til rolleforvaltning, global arkeksport og sletting. Kontroller tilgangen på serveren for hver forespørsel.
- Læreren knytter en elev til klassen med en personlig engangslenke. Eleven velger egen kode, som lagres som saltet hash. Ved glemt kode kan klassens lærer gi ny tilgang til samme profil og progresjon. Alle kan lære med lokal progresjon. Sentral innsamling er godkjent for klassene skolen oppretter i lærerpanelet. Samlet bruk omfatter også bruk uten innlogging og lagres kun som uketall per fagmodul. Bruk eksisterende `autolab-517021` og isolerte syntetiske data ved skykontroll.
- Behold kapittel-ID-er, oppgave-ID-er og lagringsnøkler. Avtal endringer i delte filer med prosjektledelsen. Ordinære utrullinger skal bevare aktiv innsamlingstilstand, registrerte klasser, klassetilganger, rapportmål, database og hemmelighetsreferanser.
- Bruk enkel HTML, CSS og JavaScript uten rammeverk som standard. Skill faginnhold fra felles læringsmotor. Ikke innfør byggeverktøy uten begrunnelse.
- Gjør små, reversible endringer. Behold eksisterende URL-er, faginnhold, fasit, funksjoner og lagringsnøkler med mindre endring er avtalt. Ved migrering: test mot gamle data, aldri overskriv ukritisk.
- Ingen ekte elevdata, initialer med resultater, tilgangsnøkler eller passord i offentlig repo, Issues, logger eller testfiler. Ingen sentral lagring av reelle elevdata før skoleeiers godkjenning. Bruk syntetiske testdata. Ikke presenter lokal profil som sikker innlogging.
- Sjekk alle beregninger og enheter. Ikke oppgi fiktive verdier som normverdier. Behold kildehenvisninger og avgrensninger.
- Test før commit: relevante automatiske tester, deretter nettleser på mobil og desktop. Test start, kapittelbytte, øving, hint, feil/riktig, fasit, test, progresjon, omstart og tastatur. Ingen fasit under test. Oppgi hva som faktisk er testet.
- Oppdater STATUS.md og CHANGELOG.md ved ferdig arbeid. Oppgi filer, endringer, testresultat, kjente feil og neste steg.
- Hold filnavn på maks 20 tegn. Ikke slett eksisterende filer uten godkjenning.
- Bruk norsk bokmål i grensesnittet. Eksisterende elevversjon skal fortsatt kunne brukes på GitHub Pages uten server.
- Fabrikkmodus skal følge den visuelle standarden i PEDAGOGIKK.md. Gjenbruk eksisterende simulatorer og elevprofil. Kontroller ordinær visning, begge lærerinnstillingene og skjermbilder på mobil og PC ved endring av fabrikken.
