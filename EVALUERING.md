# Evaluering av AutoLab på develop

Utviklingsversjon for faglig, pedagogisk og praktisk gjennomgang, 7. desember 2026. Løpet i Frekvensomformere består av tolv kapitler for VG2 automatisering. Hvert kapittel har et industribehov, læringsmål, veiledet utforsking, selvstendig anvendelse, en kort mestringstest og kilder. Kilder er også tilgjengelige i de enkelte kapitlene i Måleteknikk og Motor, kabel og vern.

## Nye funksjoner og kapitler

| Kapittel | Læring gjennom aktivitet |
| --- | --- |
| 1 Bruksområder | Velge og begrunne tiltak for pumpe, transportbånd og løfteverk. |
| 2 Motorlære | Variere frekvens, poltall og sakking. Sammenligne felt og aksel. |
| 3 Virkemåte | Følge likeretter, mellomkrets og vekselretter. Sammenligne PWM-spenning, grunnkomponent og strøm. |
| 4 U/f, moment og effekt | Finne spenningsgrensen i en U/f-kurve og beregne mekanisk akseleffekt. |
| 5 Tilkobling og EMC | Utforske kabelrute, skjerm og signalpåvirkning, og identifisere hva som må kontrolleres i anleggsdokumentasjonen. |
| 6 Motordata og idriftsettelse | Velge sammenhørende data fra et fiktivt merkeskilt og planlegge kontroll før prøvedrift. |
| 7 Omron MX2 | Øve på taster, parametere, SET, CYCLE, lagring og omstart. F004 og d003 lar eleven sammenligne valgt retning med observert status. |
| 8 PLS, analoge signaler og ramper | Skalere 0–10 V og 4–20 mA. Skille digital start, settpunkt, utgang og akselturtall. |
| 9 Last og energibruk | Sammenligne vifte og transportbånd. Forklare hvilke fysiske målinger en energivurdering trenger. |
| 10 Sikkerhet | Vurdere driftsstopp, STO, isolert forsyning og lagret energi. |
| 11 Feilsøking | Følge målepunktene i tre scenarioer og begrunne første relevante kontroll. |
| 12 Helhetlig arbeidsoppdrag | Planlegge og etterprøve et funksjonsforløp med drift, avvik, kontrollert stopp, gjenvunnet signal og overleveringslogg. |

Fagstoff og modellene for de nye kapitlene ligger i `drive-extra.js` og `drive-lab.js`. Den felles læringsmotoren håndterer visning, øving og mestring. Frekvensmodulen leser inn tidligere pilotresultater for kapittel 2, 3 og 7 og lagrer videre med kapittelnummer som nøkkel. Fri paneløving bruker den tidligere lokale nøkkelen og gir eldre profiler den dokumenterte standardretningen for den nye øvingsparameteren. Ingen reelle elevdata inngår i leveransen.

## Faglig og pedagogisk vurdering

- **Utforsking før mestring.** Eleven forutser en virkning, prøver tidlig, beskriver observasjonen, forklarer årsaken og bruker den i et eget oppdrag. Oppgaven og et eventuelt løsningsoppslag kan brukes som grunnlag for fagsamtale. Mestringstestene har tre spørsmål per nytt kapittel og fire per pilotkapittel. Fritekstsvar brukes som arbeidsnotater i økten.
- **Forståelse som kan overføres.** Eleven møter flere typer last før den avsluttende funksjonsprøven. Frekvensreferanse, klarsignal og utgang behandles separat, og simulatoren viser årsak og konsekvens. Tidssteg på ett sekund gjør det mulig å sammenligne identiske forsøk og lese av rampen.
- **Beregninger og enheter.** For 25 Hz og fire poler er feltets turtall 750 o/min. Med 4 % sakking blir akselturtallet 720 o/min, som gir 15 × 2π × 720 / 60 ≈ 1,13 kW ved 15 Nm. For 12 mA gir (12 − 4) / 16 × 50 = 25 Hz. En rampe på 5 s over 50 Hz gir 10 Hz/s. Ved 80 % turtall i energieksemplet gir 5 kW × 0,8³ × 8 h = 20,48 kWh for viften og 5 kW × 0,8 × 8 h = 32 kWh ved fast moment. Verdiene er kontrollert uavhengig av oppgavebanken.
- **Kilde og overføring.** AUT02-03 er grunnlag for [kompetansematrisen](KOMPETANSEMATRISE.md), som viser fagstoff, simulert ferdighet og hva læreren må kunne observere i verkstedet. Panelsekvensen og F004/d003 er kontrollert på trykt s. 58–66, 70–71, 77 og 89. Grunnfrekvens, AVR, elektronisk termisk nivå, poltall og analoge monitorer er kontrollert på s. 62–65 og 86. [Udir AUT02-03](https://www.udir.no/lk20/aut02-03) · [Omron I570-E2-02F](https://files.omron.eu/downloads/latest/manual/en/i570_mx2_users_manual_en.pdf)

## Kvalitetskontroll

- Hele den lokale Playwright-regresjonssuiten passerte 110 av 110 kjøringer, 55 på desktop og 55 på emulert mobil med Node.js 24 og Chromium 156.
- Pilotens 20 Playwright-kjøringer passerte etter at modulen fikk tolv kapitler. Første kjøring av de nye scenariene avdekket en upresis tekstforventning og en selektor som traff to elementer. Begge testene ble rettet.
- Fagkontrollen korrigerte sidereferanser i Omron-manualen og presiserte aksepten i arbeidsordren. Testen prøver også et signal over 20 mA og kontrollerer at dette avviket alene gir ufullført arbeidsordre. Sikkerhetsmodellen krever ny vurdering når eleven bytter tilstand.
- Seks målrettede Playwright-kjøringer for PLS, arbeidsordren og sikkerhetsmodellen passerte i de to visningene etter forbedringene. 19 separate nettleseravlesninger av U/f-effekt, 4–20 mA og energibruk passerte mot forhåndsberegnede verdier.
- Visuell kontroll av U/f, arbeidsordren, merkeskilt, MX2 og PLS på desktop og emulert mobil førte til at PLS-modellens måleverdier ble flyttet nærmere betjeningsknappene. Oppdatert plassering og bredde ble kontrollert ved 320 og 360 CSS-piksler.
- Regresjonssuiten dekker desktop og emulert mobil, alle kapitler, navigasjon, rulling, kilder, simulatorgrenser, hint og svarrespons, mestring og migrering av pilotresultater. Eksisterende modulers beregninger, industrisaker, nivåer og progresjon inngår. Tastatur, tilgjengelige navn, synlig fokus og visning ved 320 CSS-piksler er del av kontrollen.
- På GitHub starter Playwright ved push til `develop`. Rapport og eventuell feildiagnostikk ligger i den tilhørende [Actions-kjøringen](https://github.com/sfunderud-oss/Autolab/actions/workflows/playwright.yml?query=branch%3Adevelop).

## Kjente begrensninger og beslutninger

- Skolens eksakte 3G3MX2-variant, fastvare og frontpanel er uavklart. Kapittel 7 trener dokumenterte grunnsekvenser med en avgrenset meny. Frekvensgrenser, ramper og det øvrige øvingsoppsettet er konstruert. Før verkstedbruk må lærer kontrollere typeskilt, panel og riktig dokumentutgave.
- U/f-kurven er idealisert. Motormoment og virkningsgrad er forutsetninger i modellene. EMC-aktiviteten viser årsakssammenhenger, mens valg av kabler, montasje og verifikasjon må gjøres for det konkrete anlegget. Signalavvik og ny start i kapittel 8 og 12 følger vilkårene i øvingsanlegget.
- Brukergrensesnittet er kontrollert i Chromium med desktop og emulert mobil. Fysisk mobil, skjermleser med tale, fysisk PLS og omformer er ikke prøvd. Full kontroll av oppgavebanken mot nyeste normutgave og fulltekst av Montørhåndboka gjenstår.
- Progresjon er knyttet til nettleser og nettadresse. Lærestoffets fritekst og den simulerte arbeidsloggen kan forsvinne ved omlasting eller kapittelbytte. Det er ingen sentral lagring eller læreroversikt.

## Forslag til lærerens gjennomgang

1. Begynn i kapittel 4 eller 8 på mobil. Sjekk om en elev kan forutsi og forklare et resultat ut fra teksten alene, særlig skillet mellom referanse og utgangsfrekvens.
2. Sammenlign kapittel 7 med skolens typeskilt og betjeningspanel. Følg den veiledede øvingen, lagre en endring, gå ut uten å lagre den neste, og vurder om forskjellen er tydelig.
3. Bruk kapittel 12 parvis. La én elev planlegge og kjøre funksjonsprøven. La den andre etterprøve logg og oppsummering med samme kriterier. Vurder kvaliteten på begrunnelsen og rapporten.
4. Bruk praktisk-kolonnen i kompetansematrisen til å planlegge en observert verkstedøkt. Avklar hvilke kontroller og sikkerhetsrutiner skolens eget utstyr krever.

## Anbefalte neste steg

Sammenlign treningsmodellen med skolens utstyr og gjennomfør et lite verkstedforsøk med lærerens egne, godkjente oppsett. Be om tilbakemelding på begreper, tempo og selvstendighet før en eventuell elevpublisering. Fagkontroll av normhenvisninger i kabel- og verndelen står som eget arbeid i [utviklingsplanen](ROADMAP.md).

## Felles elevprofil, TEST-lagring og prosessinstrumentering

Den neste leveransen utvider AutoLab med felles lokal elevprofil, lokal TEST-kø og mottakskode for de tre avtalte Sheets-fanene. En eksplisitt syntetisk profil er nødvendig for innsamlingskoden. Motor- og målemodulene viderefører gammel progresjon på den første relevante profilen, mens Frekvensomformere overfører eldre, felles lagring til den første profilen. Det er ingen automatisk ettersending av gammel historikk.

Prosessmodulen går fra signalvei til tankdynamikk, P/PI og diagnose. Kapitlene bruker forutsi, prøv, observer, forklar og anvend. Tidssteg og idealiserte prosessmodeller gjør forløpene etterprøvbare. Læreren bør prøve hva eleven kan forklare om skaleringsfeil, restavvik og metning før en godkjent praktisk funksjonsprøve.

Mottakstester dekker tillatte data, beregnet andel, avvisning, signering, tilgang, skrivelås og duplikater. Nettlesertestene prøver delt profil, lokallagring, gjenoppretting etter nettfeil, forekomst av riktige og feil svar, fravær av passive tidsmålinger og prosessmodellenes beregninger. Det er gjort en avgrenset lesekontroll av det oppgitte regnearket. Installasjon, reell Google-levering og godkjenning før produksjon gjenstår. [Dataveiledning](DATA.md)

De fire lokale mottakstestene og tolv nye Playwright-kjøringer på desktop og emulert mobil passerte. Nettleserprøven av PI avdekket at standardverdien for integralleddet ble avrundet til null før desimalsteget var satt. Rekkefølgen er rettet og kontrollert med et uavhengig forventet pådrag på 72,56 %. Felles mottaksskjema er også prøvd med faktiske øvingshendelser fra alle fire moduler. Den visuelle kontrollen brukte desktop og 320 CSS-piksler på mobil. Første GitHub Actions-kjøring avdekket horisontal overflyt på forsiden. Linjebryting og profilfelt ble justert, og navigasjonstesten ble utvidet til alle fire moduler ved 320 CSS-piksler. [GitHub Actions for develop](https://github.com/sfunderud-oss/Autolab/actions/workflows/playwright.yml?query=branch%3Adevelop)
