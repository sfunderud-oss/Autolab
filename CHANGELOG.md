# Endringslogg

## 2026-12-08 – PID i sanntid

- La til start, pause og trendkurve i PID-kapitlet. Justering av P-, I- og D-ledd, last og målestøy virker under kjøring.
- La til referanseforsøk og måltall for sammenligning under like forhold. Playwright dekker tidssteg, pausa, parameterendring og navigasjon på desktop og emulert mobil.

## 2026-12-08 – komplett prosessinstrumentering og regulering for lærergjennomgang

- Utvidet `prosess-data.js` og `prosess-modell.js` fra fire pilotkapitler til tretten kapitler med simulatorer, arbeidsoppdrag, mestring og kilder. Avsluttet med en funksjonsprøve av en buffertank ved to laster.
- Oppdatert kapittelnavigasjon og forside. Beholdt k1–k4 og lokal resultatnøkkel. Nye kapittel-ID-er bruker lokal mestringslagring fram til resultatmottakene kan utvides.
- Utvidet Playwright for beregninger, elevflyt, tidligere resultater og sluttoppgaven på desktop og emulert mobil. [Prosessmodulens gjennomgang](PROSESS.md) · [Prosjektstatus](STATUS.md#prosessinstrumentering-og-test-lagring-på-develop)

## 2026-12-08 – verifisering av permanent TEST-oppsett

- La til en kontrollkommando for lærerens egne TEST-tjeneste. Den sjekker riktig ark, tre hendelsestyper, engangskode, elevrolle, duplikater og sperring før verifisering av arkeksport.
- Utvidet Firestore-emulatortesten til å omfatte ny eksport etter tapt kvittering og sletting av den fiktive elevens journal og rapportrad. [TEST-kontroll](DRIFT.md#sjekk-i-faktisk-test-før-2autb)

## 2026-12-07 – permanent læreradministrert AutoLab på develop

- La til lærerinnlogging, klasser, personlige elevkoder, gjenopptakbar elevøkt, sperring og sletting.
- La til en Cloud Run-tjeneste som deler adresse med læringssidene. Tjenesten mottar profilbundet kø i Firestore og eksporterer de tre hendelsestypene til Google Sheets.
- Videreførte lokal progresjon, statisk lokal modus og tidligere TEST-støtte. Utvidet mottaks- og nettlesertester med fiktive profiler. [Produksjonsarkitektur](PRODUKSJON.md) · [Driftsveiledning](DRIFT.md)

## 2026-12-07 – produksjonsplan for AutoLab

- Sammenlignet Apps Script, Google Cloud og serverløse alternativer. Dokumenterte anbefalt skoleinnlogging, journalføring, Sheets-eksport, budsjett og innføringskrav. Leveransen gjelder beslutningsgrunnlaget på develop. [Produksjonsplan](PRODUKSJON.md)

## 2026-12-07 – felles elevprofil, sentral TEST-lagring og prosessmodul

- La til én lokal elevprofil på tvers av fire moduler med UUID, initialer, klasse og migrering av tidligere data.
- La til TEST-hendelser for mestring, øvingssvar, fullførte aktiviteter og aktiv arbeidstid. Den lokale køen håndterer nettfeil. Produksjon er avslått.
- La til signert Apps Script-mottak og TEST-mellomledd, med serverberegnet andel, validering, skrivelås, duplikatvern og installasjonsveiledning. [DATA.md](DATA.md)
- La til fire prosesskapitler med simulering av målekjede, tank, manuell/P/PI-regulering og systematisk feilsøking.

## 2026-12-07 – komplett frekvensomformermodul på develop

- Utvidet modulen fra tre til tolv kapitler. La til bruksområder, U/f og moment, tilkobling og EMC, motordata og idriftsettelse, PLS-styring, last og energi, sikkerhet, feilsøking og et samlet arbeidsoppdrag.
- La fagstoff og modeller i `drive-extra.js` og `drive-lab.js`. Nye aktiviteter omfatter blant annet U/f-kurve, merkeskilt, digital start og analog skalering, ramper, energibruk og simulert feillogg.
- Utvidet MX2-øving med dokumenterte F004 (retning) og d003 (rotasjonsstatus). Fri paneløving beholder gamle verdier. Frekvensmodulen henter tidligere resultater for kapittel 2, 3 og 7 før videre lokallagring etter kapittelnummer.
- La til kapittelkilder i Måleteknikk og tydelig referanseliste i Motor, kabel og vern. Kartla bidrag til AUT02-03 i [kompetansematrisen](KOMPETANSEMATRISE.md).
- Utvidet Playwright for tolv kapittellenker, simuleringer, smal skjerm, læringsflyt og migrering. Hele suiten passerte 110 lokale kjøringer. [Prosjektstatus](STATUS.md#regresjonstest-på-develop) · [Evaluering](EVALUERING.md)

## 2026-12-07 – frekvensomformerpilot på develop

- La til «Frekvensomformere» på forsiden med motorlære, frekvensomformerens virkemåte og Omron MX2. `frekvens.html`, `frekvens-data.js` og `frekvens.js` bruker felles lærestoff, øving, mestringstest og lokal lagring.
- La til interaktiv turtallsmodell og normaliserte signaldiagrammer i `frekvens-modell.js`, og et virtuelt 3G3MX2-panel i `mx2-panel.js`.
- Kontrollerte MX2-tastene, A001, A002, F001–F003 og d001 mot Omron I570-E2-02F. Øvingsgrensene er konstruerte, og samsvar med skolens variant gjenstår.
- La til Playwright-scenarier for alle tre pilotkapitlene og beholdt de eksisterende regresjonstestene. Rettet tilgjengelig navn for poltallsvelgeren og kontrast på aktive panelindikatorer i pilotens testarbeid. Rettet også mobiloverflyt i overskriften og la til støtte for direkte kapittellenker i samme nettleserfane.

## 2026-12-06 – felles læringsmotor på develop

- Måleteknikk og motor, kabel og vern bruker felles CSS, navigasjon, svarrespons, rulling og formatering fra `learn.css`, `feedback.css` og `learn-ui.js`.
- `learn-questions.js`, `learn-quiz.js` og `learn-store.js` deler oppgaveskjema, svarregistrering, øvingsprogresjon og mestringstest med de eksisterende fagbankene og lagringsnøklene.
- `learn-lesson.js` støtter tekst, illustrasjoner, sikkerhetsblokker, integrerte simulatorer og arbeidsoppdrag for frekvensomformerpiloten. Kapitler kan avsluttes med den delte mestringstesten og kildehenvisninger.
- Rettet at måleteknikk kunne ignorere første testsvar etter en løst øvingsoppgave. La til regresjonstester for denne overgangen, oppgaveskjemaet og interaktive læringsblokker.
- Kjørte Playwright etter hvert deltrinn med [resultater i prosjektstatus](STATUS.md#regresjonstest-på-develop).

## 2026-12-06 – nettlesertester på develop

- La til Playwright, en statisk testserver og tester for alle kapitler i begge fagmoduler, inkludert begge nivåer i motorfaget. Se [testdekning og kjørekommandoer](STATUS.md#regresjonstest-på-develop).
- La til GitHub Actions for `develop` og pull requests mot `develop` eller `main`, med HTML-rapport og feildiagnostikk.
- Justerte rulling i `maaleteknikk.html` og `motorvern.html` for å gjøre neste handling synlig sammen med svarresponsen.
- Fjernet dupliserte spørsmål fra trekningsgrunnlaget for mestringstester i `maaleteknikk.html`.
- Alle 70 testkjøringene passerte lokalt i Chromium på desktop og emulert mobil.

## 2026-12-06 – utviklingsgrunnlag
Opprettet develop fra main (6ab832b). Prosjektinstruks, pedagogisk standard, roadmap og status. Ingen endring av stabil elevversjon.
## Stabilt utgangspunkt
- Motor V0.9.1 / Måleteknikk V0.3.1: åpne Lær ved start av lærestoffet.
- Motor V0.9 / Måleteknikk V0.3: tydelig grønn/rød svarrespons og navigasjon til neste oppgave; industrioppgaver beholder respons til Neste trinn.
- Motor V0.8: navn, symbol, verdi og enhet i regneoppgaver; rettet hint for spenningsfall.
- Motor V0.7: ekte senkede indekser.
- Motor V0.6: utvidet lærestoff, referanse- og øvingstabeller.
- Motor V0.5: symbolforklaringer i hint.
- Motor V0.3–0.4: grunnnivå/fordypning, oppgavespesifikke hint og forbedret formatering.
