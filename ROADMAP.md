# AutoLab – utviklingsplan
## Fase 1 – grunnlag
- [x] Sikre eksisterende versjon som utgangspunkt på main.
- [x] Opprette develop fra stabilt utgangspunkt.
- [x] Skrive prosjektinstruks, pedagogisk standard, status og endringslogg.
- [x] Legge inn automatiserte Playwright-regresjonstester for begge fagmodulene i desktop- og mobilvisning.
- [x] Kjøre testene og rette avdekkede feil i rulling og oppgavetrekking før ombygging.
- [x] Legge til arbeidsflyt for Playwright i GitHub Actions med rapport og feildiagnostikk.
## Fase 2 – felles læringsmotor
- [x] Flytte felles CSS og navigasjon med eksisterende faginnhold i behold.
- [x] Samle svarrespons, rulling, tallformatering og senkede indekser.
- [x] Definere felles oppgaveskjema og tilpasse de eksisterende oppgavebankene.
- [x] Dele quiz- og testlogikk for begge modulene, med egne simulatorer og industrioppgaver.
- [x] Dele lagringsadapter med eksisterende lagringsnøkler og datastruktur.
- [x] Kontrollere at eksisterende oppgavebanker og lokal progresjon er bevart og kjøre Playwright etter hvert deltrinn.
- [x] Støtte læringsblokker og interaktive aktiviteter for frekvensomformerpiloten. Se [læringsmotoren](LAERINGSMOTOR.md).
- [ ] Full faglig kontroll av alle oppgaver og normgrunnlag.
## Fase 3 – publisering
- [x] Klargjøre personlig utviklingsforhåndsvisning av `develop` for evaluering.
- [ ] Godkjenningsrutine: tester, mobilvisning, faglig kontroll, brukerens aksept, pull request til main.
## Fase 4 – lærerportal
- [x] Felles lokal elevprofil og migrering i alle fagmoduler.
- [x] TEST-kø, feltvalidering, idempotent Apps Script-mottak, tilgangskontroll i TEST-mellomledd og automatiske tester. [Dataveiledning](DATA.md)
- [x] Sammenligne permanente alternativer og dokumentere anbefalt arkitektur, kostnad, drift og innføringsrekkefølge. [Produksjonsplan](PRODUKSJON.md)
- [x] Implementere personlig elevkode, husket økt og separat lærerinnlogging med klasseadministrasjon.
- [x] Implementere journalføring, arkeksport, sperring og sletting. Teste app og mottak med fiktive data.
- [ ] Verifiser lærerens isolerte Cloud Run-, Firestore- og Sheets-oppsett, inkludert tilgang, kostnad og gjenoppretting.
- [ ] Godkjenn oppsett og publisering til main før pilot i 2AUTB. Vurder videre utrulling etter piloten.
## Fase 5 – fagmoduler
- [x] Implementere og regresjonsteste pilotkapitlene 2, 3 og 7 for frekvensomformere på `develop`.
- [x] Kontrollere MX2-taster, sekvenser og valgte koder mot 3G3MX2-manual I570-E2-02F.
- [x] Bruke godkjent pilotretning til å fullføre alle tolv kapitler og den avsluttende arbeidsordren. Se [FREKVENS.md](FREKVENS.md).
- [x] Utvide MX2-treningen med F004 og d003, kontrollert mot I570-E2-02F.
- [x] Knytte alle tre moduler til AUT02-03 og dokumentere samlet utviklingsversjon. [Kompetansematrise](KOMPETANSEMATRISE.md) · [Evaluering](EVALUERING.md)
- [ ] Sammenligne skolens konkrete MX2-variant, fastvare og panel med treningsmodellen før verkstedbruk.
- [ ] Gjennomgå den samlede modulen med lærer på fysisk mobil og i en godkjent praktisk verkstedøkt.

- [x] Prosessinstrumentering og regulering med fire kapitler, målekjede, tankdynamikk, P/PI-regulering og sløyfefeilsøking.
- [ ] Prøv prosessmodulen mot skolens regulator, sensor og prosessutstyr i verkstedet.
