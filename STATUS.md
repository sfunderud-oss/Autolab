# Status – 2026-12-06

Stabil elevversjon på `main` er commit `6ab832b91216772938edcd2c44f546be5cff884e`.

- Motor, kabel og vern V0.9.1 har åtte kapitler på to nivåer og gjennomgående industrioppgaver.
- Måleteknikk V0.3.1 har åtte kapitler med én simulator per kapittel.
- Lokal progresjon bruker de eksisterende, separate lagringsnøklene for måleteknikk og begge motornivåer.
- Elevversjonen ligger på [GitHub Pages](https://sfunderud-oss.github.io/Autolab/).

## Regresjonstest på develop

Alle 70 testkjøringene passerte lokalt, 35 per visning, etter ren installasjon med `npm ci`. Kjøringen brukte Node.js 24 og systemets Chromium 156 fordi testmiljøet blokkerte Playwrights nettlesernedlasting. Arbeidsflyten ble validert med `actionlint`.

Playwright kjører de statiske sidene i Chromium som desktop og som emulert mobil i 360 × 640 CSS-piksler. Testene bruker syntetiske initialer, reproduserbar oppgavetrekking og forventede regneverdier som er kontrollert uavhengig av oppgavegeneratoren.

- Alle 16 kapitler gjennomgås fra Lær til Øv og Mestringstest. Begge nivåer i motorfaget testes, til sammen 24 kapittelvisninger.
- Testene sjekker tastatur og berøring, kapittelbytte, rulling til lærestoff, øving og resultat, samt at neste handling er synlig etter svar. De kontrollerer horisontal overflyt på de testede sidene.
- Beregningskontrollene omfatter de åtte simulatorene ved 0, 25 og 100 %, utvalgte oppgaver i alle kapitler, kabeltabeller og fire komplette industriforløp med TN og IT, vern A–C og begge motornivåer.
- Testene sjekker hint, forklaringer, feil og riktig svar, desimalkomma og punktum, og at hint, fasit og riktig/feil-respons er skjult mens mestringstesten pågår. Gjennomgang, avbrudd, ny test, siste og beste resultat, tidligere lagringsdata, profilbytte og sperret lagring inngår.
- Rettet rulling som kunne skjule «Neste oppgave» eller «Neste trinn» etter svar. Rettet også at en fast og en generert skaleringsoppgave kunne gi samme spørsmål i én mestringstest.

[Playwright-konfigurasjonen](playwright.config.js) og [testene](tests/) kjører lokalt uten byggetrinn. [GitHub Actions-arbeidsflyten](.github/workflows/playwright.yml) kjører ved push til `develop` og pull requests mot `develop` eller `main`. HTML-rapporten, inkludert spor og skjermbilder ved feil, lagres som artefakt i 14 dager.

### Kjør testene lokalt

Bruk Node.js 24, som i GitHub Actions.

```sh
npm ci
npx playwright install chromium
npm test
npx playwright show-report
```

På Linux kan `npx playwright install --with-deps chromium` også installere systemavhengighetene. Bruk `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm test` hvis miljøet bruker en forhåndsinstallert Chromium. Velg én visning med for eksempel `npm test -- --project=mobil`.

## Kjente begrensninger

Mobilvisningen er emulert. Fysiske telefoner, andre nettlesermotorer og elevpubliseringen omfattes ikke av testkjøringen. Regnekontrollene dekker representative oppgaver og simulatorverdier. Full faglig kontroll av oppgavebanken og normgrunnlaget mot NEK 400:2026 og Montørhåndboka gjenstår. Lokal profil er en egenvurdering uten sikker innlogging eller sentral læreroversikt.

## Neste steg

Bruk regresjonstestene ved en eventuell trinnvis flytting av felles CSS og JavaScript i fase 2. Gjennomgå resultatene før en eventuell pull request til `main`. Sentral lagring avventes.
