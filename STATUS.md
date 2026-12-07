# Status – 2026-12-07

Stabil elevversjon på `main` er commit `6ab832b91216772938edcd2c44f546be5cff884e`.

- Motor, kabel og vern V0.9.1 har åtte kapitler på to nivåer og gjennomgående industrioppgaver.
- Måleteknikk V0.3.1 har åtte kapitler med én simulator per kapittel.
- Lokal progresjon bruker de eksisterende, separate lagringsnøklene for måleteknikk og begge motornivåer.
- Elevversjonen ligger på [GitHub Pages](https://sfunderud-oss.github.io/Autolab/).

## Felles læringsmotor på develop

Begge fagmodulene deler nå grunnstiler og kapittelnavigasjon, svarrespons, rulling og formatering, oppgaveskjema, quiz, mestringstest og lokal lagringsadapter. Fagbankene med 176 faste oppgaver, oppgavegeneratorene, simulatorene og industrisakene er bevart. Oppgaver og resultater bruker de eksisterende modulnivåene, testlengdene og lagringsnøklene.

Rettet en feil i måleteknikk der en løst øvingsoppgave kunne blokkere første svar når eleven gikk direkte til mestringstesten. En egen regresjonstest dekker overgangen.

Frekvensomformerpiloten kan bruke læringsmål, forklaringer, illustrasjoner, sikkerhetsblokker, kildehenvisninger og innebygde aktiviteter i samme kapittel. Motoren støtter veiledet og fri utforsking, selvstendige arbeidsoppdrag og oppstart av felles mestringstest. En syntetisk prøveaktivitet tester rekkefølgen i kapitlet, tastatur, simulatorgrenser og opprydding ved kapittelbytte. Se [læringsmotoren](LAERINGSMOTOR.md) og [pilotkravene](FREKVENS.md).

## Frekvensomformere på develop

Frekvensomformere ligger på `frekvens.html` og kan åpnes fra AutoLab-forsiden. Pilotens tre kapitler bruker felles læringsmotor, øving og mestringstest. Hvert kapittel har fire mestringsspørsmål, som en kort test etter lærestoff og arbeidsoppdrag. Resultater og lagrede verdier i fri paneløving ligger lokalt i nettleseren. Elevenes fritekstsvar i lærestoffet er midlertidige.

- Kapittel 2 har en motormodell for frekvens, poltall og sakking. Modellen viser synkront turtall og beregnet akselturtall, med forklaring, veiledet sammenligning og et transportbåndoppdrag.
- Kapittel 3 har en interaktiv blokkmodell for energiflyten gjennom likeretter, DC-mellomkrets og vekselretter. Separate diagrammer viser PWM-spenning, spenningsgrunnkomponent og illustrativ motorstrøm.
- Kapittel 7 har et 3G3MX2-treningspanel med veiledet trening, fri utforsking og et selvstendig oppdrag. Panelet har kode- og datavisning, pilvalg, CYCLE, SET, lokal RUN og STOP/RESET, lineære ramper og simulert omstart.

Frontpanelet, tastene og navigasjonen er kontrollert mot den vedlagte Omron-manualen for 3G3MX2, I570-E2-02F, revisjon 02. Oppslagene omfatter §§2-5 og 3-2 for panel og sekvenser, §3-3-2 for d001, §3-4 for F001–F003 og §3-5 for A001/A002 og valgene 01/02. Referanseoppsettet bruker digital operatør når kodene settes til 02. Tidsrampene regnes over hele området ved fast øvingsgrense på 50 Hz. Kursinnstillingene, skjermoppsettet og avgrenset meny er merket som øvingsmodell. Skolens eksakte variant og panel må sammenlignes før fysisk bruk. [Omron MX2-brukermanual, s. 58–66](https://files.omron.eu/downloads/latest/manual/en/i570_mx2_users_manual_en.pdf#page=84)

## Regresjonstest på develop

Hele Playwright-suiten ble kjørt etter hvert deltrinn i Chromium på desktop og emulert mobil. De fire første deltrinnene passerte henholdsvis 70, 70, 72 og 74 testkjøringer lokalt. Den ferdige løsningen passerte alle 76, med 38 per visning. Kjøringene brukte Node.js 24 og systemets Chromium 156.

Pilotens 20 Playwright-kjøringer passerte. Den lokale fullkjøringen ga 95 av 96 bestått. En eksisterende lagringstest i Måleteknikk traff tidsgrensen på desktop med fire arbeidere og passerte ved isolert ny kjøring på desktop og emulert mobil med én arbeider.

Pilotens Playwright-scenarier dekker kapittelvalg, kilder, tastatur og berøring, turtall og simulatorgrenser, omformerens signaler, MX2-sekvensene, aktiv kontra lagret verdi, ramper, simulert omstart, oppdrag, øvingsrespons og adskilt lagret testscore. Den visuelle kontrollen omfattet bølgekurver på desktop og panelet på emulert mobil. Første GitHub Actions-kjøring viste mobil overflyt fra en overskrift som ikke brøt på smal skjerm. Tittelstørrelse og linjebryting er justert, og navigasjonstesten sjekker også 320 CSS-piksler og direkte kapittellenker.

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

Gjennomgå de tre pilotkapitlene faglig og pedagogisk. Sammenlign skolens MX2-typeskilt, frontpanel og manual med treningsmodellen før verkstedbruk. Utvikle de øvrige kapitlene etter pilotvurderingen. Sentral lagring avventes. [Pilotkrav](FREKVENS.md)
