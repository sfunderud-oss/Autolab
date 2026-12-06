# Endringslogg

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
