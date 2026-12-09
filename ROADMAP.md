# AutoLab – utviklingsplan

## Prioritet 1 – én offisiell AutoLab-adresse

Cloud Run blir permanent driftsplattform, med GitHub som hovedlager for kode og dokumentasjon. Velg den endelige HTTPS-adressen før den deles med lærere. Bruk samme adresse ved gradvis elevinnføring. Nye revisjoner av samme tjeneste publiseres etter grønn CI og prosjekteiers godkjenning. Før godkjenning foregår nettleserprøver lokalt, i privat Codex-forhåndsvisning eller via autentisert Cloud Run-tilgang. [Publisering og domenenavn](PRODUKSJON.md#offisiell-nettside) · [Driftsveiledning](DRIFT.md#publiser-den-offisielle-nettsiden)

| Prioritet | Ansvar og aksept |
| --- | --- |
| Offisiell versjon for lærere | Drift kjører Cloud Shell-oppsettet i `autolab-517021`. Den private Cloud Run-tjenesten i `europe-west3` bruker én fast adresse, lærerinnlogging og lokal progresjon. Prosjektledelsen verifiserer adresse, versjon, faglig tilbakemelding og tilbakeføring før prosjekteiers godkjenning om åpning. |
| Kontinuerlige utgivelser | Integrer i `develop` og send godkjente utgivelser via PR til `autolab-release`. Den beskyttede grenen krever grønn CI. GitHub Actions bruker en egen, føderert tjenestekonto for å rulle ut testet container på samme private tjeneste. |
| Pedagogisk kvalitetsløft | AutoLab Faginnhold kartlegger og gjennomfører ett pilotkapittel i egen gren, med bevarte oppgave-ID-er, fasitkontroll og privat forhåndsvisning til pedagogisk godkjenning. Fagansvarlig vurderer om samme metode deretter kan brukes i øvrige kapitler. |
| Systemer, standarder og protokoller | Ni kapitler er klare for pedagogisk gjennomgang på `codex/systemer-protokoller`. Grenen er prøvd med lærerutprøvingen fra PR #3. Prosjektledelsen samordner PR-rekkefølge, fysisk verkstedprøve og integrasjon mot oppdatert `develop`. [Kartlegging og overlevering](SYSTEMER.md) |
| Prosess og PID | Simulatoransvarlig og fagansvarlig gjennomgår [PR #1](https://github.com/sfunderud-oss/Autolab/pull/1), deretter [PR #2](https://github.com/sfunderud-oss/Autolab/pull/2). PR #2 bygger på `f2c9c7f`. Etter squash-merge av #1 må endringssettet og CI i #2 kontrolleres mot ny `develop`. |
| Overgang og elevinnføring | Drift verifiserer eksport og import fra begge eksisterende adresser. Prosjektledelsen kontrollerer versjonsbytte og tilbakeføring med samme origin, før prosjekteier godkjenner overgang og avvikling. Åpne gradvis for elever på den samme adressen i lokal modus. |
| Sentral elevinnsamling | Drift verifiserer isolert Google TEST, rapportdekning, tilgang, oppbevaring, sletting og gjenoppretting. Skoleeier godkjenner behandling av reelle elevdata, og prosjekteier godkjenner den sentrale produksjonsrevisjonen før aktivering. |

## Ansvar og neste leveranse

| Arbeidsområde | Ansvar | Neste leveranse og aksept |
| --- | --- | --- |
| Faginnhold og pedagogikk | Fagansvarlig lærer eier læringsmål, fagtekst, oppgaver, fasit, kilder og verkstedvurdering. | Gjennomgå prosesskapitlene i [PR #1](https://github.com/sfunderud-oss/Autolab/pull/1) og de tolv frekvenskapitlene på fysisk mobil. Kontroller fasit, enheter og kilder i hele oppgavebanken, og kontroller normhenvisningene mot NEK 400:2026 og Montørhåndboka. |
| Simulatorer og praktiske øvelser | Simulatoransvarlig eier modellene, betjeningen og de automatiserte scenariene. Fagansvarlig bekrefter faglig oppførsel. | Verifiser PID-trend, pause, enkeltsteg, metning og referanseforsøk, samt avsluttende prosessoppdrag ved to laster. Sammenlign med skolens prosessutstyr og med riktig MX2-variant, fastvare og frontpanel før verkstedbruk. |
| Infrastruktur og data | Driftsansvarlig eier profil, innlogging, kø, API, mottak, lærerportal, CI og Google-oppsettet. Skoleeier godkjenner behandling av reelle elevdata. | Gjennomfør [isolert Google TEST](DRIFT.md#sjekk-i-faktisk-test-før-2autb) med fiktive profiler. Bekreft identitet, sperring, omlevering, eksport, sletting, gjenoppretting, deling og kostnad. Klargjør mottaksstøtte for prosesskapitlene k5–k13. |
| Prosjektledelse og integrasjon | AutoLab Ledelse vedlikeholder prosjektstatus, samordner delte filer og vurderer PR-er og testbevis. Prosjekteier godkjenner produksjonspublisering. | Fastsett én offisiell Cloud Run-adresse. Knytt hver versjon til GitHub-revisjon, Cloud Run-revisjon og containerdigest. |

## Samordning av parallelle endringer

- Ta utgangspunkt i oppdatert `develop` og bruk egen gren, isolert arbeidsområde og PR mot `develop` per leveranse. Oppgi berørte filer og delte grensesnitt i PR-en. Sammenlign med åpne PR-er før oppstart og før sammenslåing. Prosjektledelsen avtaler rekkefølge når to leveranser trenger samme fil.
- [PR #1](https://github.com/sfunderud-oss/Autolab/pull/1) endrer prosessmodulen og de delte filene `frekvens.js`, `index.html`, `tests/data.spec.js` og `tests/production.spec.js`. Fagansvarlig og simulatoransvarlig gjennomgår dette sammen. Planlegg nye endringer i de delte filene med prosjektledelsen. Behold URL-er, kapittel- og oppgave-ID-er og lagringsnøkler. Visningsrekkefølge og kapittel-ID styres hver for seg.
- Publiseringsarbeidet endrer felles oppgavevisning i `learn-quiz.js` kun for å gjøre eksisterende oppgave-ID tilgjengelig for tilbakemelding. Kontroller denne filen på nytt hvis det pedagogiske pilotkapitlet endrer læringsmotoren. Domenearbeid, Cloud Run og tilbakemeldingsmottak ligger hos drift.
- Kapittel 18 bruker modul-ID `systemer`, kapittel-ID `k1`–`k9` og eksisterende lærerkommentarer. Lærerfunksjonen kommer fra PR #3, så gjennomgå faggrenens endringer mot den kandidaten. Etter at avhengighetene er integrert, kontroller diff, direktelenker, lærerkommentarer og regresjon mot oppdatert `develop`. Vurder deretter modulen i ordinært utgivelsesløp. [Integrasjon](SYSTEMER.md#integrasjon-og-overlevering)
- Drift kan parallelt verifisere eksisterende k1–k4 i TEST og utvikle mottaksstøtte for k5–k13 i `server/schema.js` og det eldre TEST-mottaket `sheets/Code.gs`. Samordne aktiveringen i prosessmodulen og endringen av felles nettlesertester etter at mottaksstøtten er verifisert. Prøv mestring, aktivitet og svarutfall fra både gamle og nye kapitler. Test eldre lokal progresjon, omlevering og avvisning av ukjente kapittel-ID-er.

## Rekkefølge fram mot godkjenning

1. Gjennomgå PR #1 faglig og teknisk på den aktuelle revisjonen. Kjør regresjon mot oppdatert `develop` før sammenslåing. Fortsett Cloud TEST parallelt med fiktive data.
2. Verifiser den offisielle lærerversjonen på Cloud Run med lokallagring. Sjekk oppstart, modul- og direktelenker, øving, mestring, tastatur, fysisk mobil, faglig tilbakemelding og tilbakeføring. Avvikling av GitHub Pages og Sites skjer etter verifisert overgang og prosjekteiers godkjenning.
3. Ta elever inn på samme adresse i lokal modus. Gjør sentral pilot for 2AUTB klar når det isolerte TEST-oppsettet og avgrensningen av kapittelrapportering er verifisert og godkjent. [Produksjonsplan](PRODUKSJON.md) · [Driftsveiledning](DRIFT.md)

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
- [ ] Gjennomføre godkjenningsrutinen for første offisielle Cloud Run-revisjon. Verifisere dataovergang før eventuell godkjent avvikling av tidligere adresser.
## Fase 4 – lærerportal
- [x] Felles lokal elevprofil og migrering i alle fagmoduler.
- [x] TEST-kø, feltvalidering, idempotent Apps Script-mottak, tilgangskontroll i TEST-mellomledd og automatiske tester. [Dataveiledning](DATA.md)
- [x] Sammenligne permanente alternativer og dokumentere anbefalt arkitektur, kostnad, drift og innføringsrekkefølge. [Produksjonsplan](PRODUKSJON.md)
- [x] Implementere personlig elevkode, husket økt og separat lærerinnlogging med klasseadministrasjon.
- [x] Implementere journalføring, arkeksport, sperring og sletting. Teste app og mottak med fiktive data.
- [ ] Verifiser lærerens isolerte Cloud Run-, Firestore- og Sheets-oppsett, inkludert tilgang, kostnad og gjenoppretting.
- [ ] Godkjenne sentralt oppsett og produksjonsrevisjon før pilot i 2AUTB. Vurdere videre utrulling etter piloten.
## Fase 5 – fagmoduler
- [x] Implementere og regresjonsteste pilotkapitlene 2, 3 og 7 for frekvensomformere på `develop`.
- [x] Kontrollere MX2-taster, sekvenser og valgte koder mot 3G3MX2-manual I570-E2-02F.
- [x] Bruke godkjent pilotretning til å fullføre alle tolv kapitler og den avsluttende arbeidsordren. Se [FREKVENS.md](FREKVENS.md).
- [x] Utvide MX2-treningen med F004 og d003, kontrollert mot I570-E2-02F.
- [x] Knytte alle tre moduler til AUT02-03 og dokumentere samlet utviklingsversjon. [Kompetansematrise](KOMPETANSEMATRISE.md) · [Evaluering](EVALUERING.md)
- [ ] Sammenligne skolens konkrete MX2-variant, fastvare og panel med treningsmodellen før verkstedbruk.
- [ ] Gjennomgå den samlede modulen med lærer på fysisk mobil og i en godkjent praktisk verkstedøkt.

- [x] Prosessinstrumentering og regulering med fire kapitler, målekjede, tankdynamikk, P/PI-regulering og sløyfefeilsøking.
- [ ] Gjennomgå og integrere utvidelsen til tretten kapitler med PID i sanntid fra [PR #1](https://github.com/sfunderud-oss/Autolab/pull/1).
- [ ] Verifisere og aktivere sentral rapportering for prosesskapitlene k5–k13.
- [ ] Prøv prosessmodulen mot skolens regulator, sensor og prosessutstyr i verkstedet.
- [x] Kartlegg kapittel 18 og bygg ni kapitler med læringsmål, simulatorer, kilder, feilsøking, øving, selvstendige arbeidsoppdrag og mestringstest.
- [ ] Gjennomgå pedagogikken og prøv fysisk CODESYS-oppsett, nøyaktig MX2-variant, HMI og I/O for skolebenken. Gjennomgå direkte læreplanhenvisning og Omrons produktmanual på nytt før fysisk oppsett.
- [ ] Integrer `systemer` mot oppdatert `develop` etter faglig godkjenning og test på fysisk mobil før ordinær utgivelse.
