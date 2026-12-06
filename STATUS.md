# Status – 2026-12-06

Stabil elevversjon på `main` er commit `6ab832b91216772938edcd2c44f546be5cff884e`.

- Motor, kabel og vern V0.9.1 har åtte kapitler på to nivåer og gjennomgående industrioppgaver.
- Måleteknikk V0.3.1 har åtte kapitler med én simulator per kapittel.
- Lokal progresjon bruker de eksisterende, separate lagringsnøklene for måleteknikk og begge motornivåer.
- Elevversjonen ligger på [GitHub Pages](https://sfunderud-oss.github.io/Autolab/).

## Felles læringsmotor på develop

Begge fagmodulene deler nå grunnstiler og kapittelnavigasjon, svarrespons, rulling og formatering, oppgaveskjema, quiz, mestringstest og lokal lagringsadapter. Fagbankene med 176 faste oppgaver, oppgavegeneratorene, simulatorene og industrisakene er bevart. Oppgaver og resultater bruker de eksisterende modulnivåene, testlengdene og lagringsnøklene.

Rettet en feil i måleteknikk der en løst øvingsoppgave kunne blokkere første svar når eleven gikk direkte til mestringstesten. En egen regresjonstest dekker overgangen.

Frekvensomformerpiloten kan bruke læringsmål, forklaringer, illustrasjoner, sikkerhetsblokker, kildehenvisninger og innebygde aktiviteter i samme kapittel. Motoren støtter veiledet og fri utforsking, selvstendige arbeidsoppdrag og oppstart av felles mestringstest. En syntetisk prøveaktivitet tester rekkefølgen i kapitlet, tastatur, simulatorgrenser og opprydding ved kapittelbytte. Se [læringsmotoren](LAERINGSMOTOR.md) og [pilotkravene](FREKVENS.md).

## Regresjonstest på develop

Hele Playwright-suiten ble kjørt etter hvert deltrinn i Chromium på desktop og emulert mobil. De fire første deltrinnene passerte henholdsvis 70, 70, 72 og 74 testkjøringer lokalt. Den ferdige løsningen passerte alle 76, med 38 per visning. Kjøringene brukte Node.js 24 og systemets Chromium 156.

Playwright kjører de statiske sidene i Chromium som desktop og som emulert mobil i 360 × 640 CSS-piksler. Testene bruker syntetiske initialer, reproduserbar oppgavetrekking og forventede regneverdier som er kontrollert uavhengig av oppgavegeneratoren.

- Alle 16 kapitler gjennomgås fra Lær til Øv og Mestringstest. Begge nivåer i motorfaget testes, til sammen 24 kapittelvisninger.
- Testene sjekker tastatur og berøring, kapittelbytte, rulling til lærestoff, øving og resultat, samt at neste handling er synlig etter svar. De kontrollerer horisontal overflyt på de testede sidene.
- Beregningskontrollene omfatter de åtte simulatorene ved 0, 25 og 100 %, utvalgte oppgaver i alle kapitler, kabeltabeller og fire komplette industriforløp med TN og IT, vern A–C og begge motornivåer.
- Testene sjekker hint, forklaringer, feil og riktig svar, desimalkomma og punktum, og at hint, fasit og riktig/feil-respons er skjult mens mestringstesten pågår. Gjennomgang, avbrudd, ny test, siste og beste resultat, tidligere lagringsdata, profilbytte og sperret lagring inngår.
- Regresjonstestene dekker også tidligere feil med skjult neste handling og duplikater i én skaleringsprøve.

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

Utvikle de tre pilotkapitlene etter [FREKVENS.md](FREKVENS.md) med den felles læringsmotoren. Verifiser valgt Omron MX2-variant og riktig manual før modellspesifikke paneldetaljer godkjennes. Sentral lagring avventes.
