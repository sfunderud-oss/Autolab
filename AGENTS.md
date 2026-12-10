# AutoLab – prosjektinstruks
Les PEDAGOGIKK.md, ROADMAP.md og STATUS.md før endring.
- main er stabil elevversjon. Arbeid på develop eller egen gren fra develop. Ingen merge til main uten uttrykkelig godkjenning.
- Bruk Cloud Run som eneste offisielle publiseringskanal. Læringsdelen er offentlig uten konto eller innlogging. Lærerfunksjoner bruker AutoLabs lærerkode. Bruk samme adresse på tvers av revisjoner, og krev grønn CI og prosjekteiers godkjenning før produksjonstrafikk flyttes. Bruk privat tilgang til upubliserte kandidater. Avvikle tidligere adresser etter verifisert overgang og uttrykkelig godkjenning.
- Behold kapittel-ID-er, oppgave-ID-er og lagringsnøkler. Avtal endringer i delte filer med prosjektledelsen. Lærerutprøving og første elevinnføring bruker lokal progresjon. Sentral innsamling krever egen verifisering og godkjenning.
- Bruk enkel HTML, CSS og JavaScript uten rammeverk som standard. Skill faginnhold fra felles læringsmotor. Ikke innfør byggeverktøy uten begrunnelse.
- Gjør små, reversible endringer. Behold eksisterende URL-er, faginnhold, fasit, funksjoner og lagringsnøkler med mindre endring er avtalt. Ved migrering: test mot gamle data, aldri overskriv ukritisk.
- Ingen ekte elevdata, initialer med resultater, tilgangsnøkler eller passord i offentlig repo, Issues, logger eller testfiler. Ingen sentral lagring av reelle elevdata før skoleeiers godkjenning. Bruk syntetiske testdata. Ikke presenter lokal profil som sikker innlogging.
- Sjekk alle beregninger og enheter. Ikke oppgi fiktive verdier som normverdier. Behold kildehenvisninger og avgrensninger.
- Test før commit: relevante automatiske tester, deretter nettleser på mobil og desktop. Test start, kapittelbytte, øving, hint, feil/riktig, fasit, test, progresjon, omstart og tastatur. Ingen fasit under test. Oppgi hva som faktisk er testet.
- Oppdater STATUS.md og CHANGELOG.md ved ferdig arbeid. Oppgi filer, endringer, testresultat, kjente feil og neste steg.
- Hold filnavn på maks 20 tegn. Ikke slett eksisterende filer uten godkjenning.
- Bruk norsk bokmål i grensesnittet. Eksisterende elevversjon skal fortsatt kunne brukes på GitHub Pages uten server.
