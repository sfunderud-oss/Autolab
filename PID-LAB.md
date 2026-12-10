# PID-lab i prosessinstrumentering

Åpne kapittel 10 via `prosess.html#kapittel-3`. Trendpanelet viser børverdi, prosessverdi, pådrag og en eventuell lagret prosesskurve. På mobil ligger Start/Pause, reguleringsmodus og børverdi sammen med aktive P-, I- og D-ledd rett under trendgrafen. På større skjermer ligger børverdi og ledd på én rad ved siden av grafen. Bruk pluss og minus for å justere forsterkning med én tidel og børverdi med ett prosentpoeng, eller skyveknappen for større endringer. Forsøks- og prosessinnstillinger ligger lenger ned.

Les innføringen om P, I og D, regulatorvalg og målestøy før øvingen. Simulatoren har hjelpetekst ved hvert felt. Åpne Hjelp på det aktive regulatorleddet for å lese forklaringen. I P-, PI- og PID-modus vises bare innstillinger for ledd som er i bruk. Slå på målestøy for å se både målt og faktisk prosessverdi.

## Gjennomfør et forsøk

1. Velg fast last, lastsprang etter 10 s eller varierende last. Varierende last bruker en sinuskurve på ±8 prosentpoeng rundt valgt grunnlast, med en periode på 20 s. Lasten begrenses til 0–40 %. Hvert forsøk starter i samme fase, så lastforløpet kan gjentas. Aktuell last vises ved grafen.
2. Velg et regulatoroppsett eller still P, I og D selv. Velg fri kjøring, 30 s eller 60 s. Ved fast lengde pauser simulatoren automatisk.
3. Start sanntid, velg eventuelt 2× eller 5× avspillingsfart. Grafen tegnes opptil 40 ganger per sekund mens forsøket går. Den viser en interpolert prosessverdi mellom hele målepunkt. Regulatoren og måltallene bruker fortsatt ett beregningstrinn per simulert sekund. Bruk pause og enkeltsteg for å lese av responsen.
4. Lagre et forsøk med faste innstillinger som referanse. Start nytt forsøk, endre én forsterkning og gjenta med lik start, børverdi, last, støy og varighet. Sammenlign prosesskurvene, snittet av absolutt avvik, største overskridelse og sekunder i metning.

Modellen er en forenklet prosessøving. Ved fri kjøring glir grafen med et fast tidsvindu på 30 sekunder når kurven når høyrekanten. Ved fast forsøkslengde viser grafen hele perioden på 30 eller 60 sekunder. Referansen forblir i det åpne kapitlet. Sanntid går i pause når nettleserfanen skjules eller eleven går til øving eller test.

[Funksjonsreferanse fra Luis Llamas](https://www.luisllamas.es/en/pid-controller-simulator/) ble oppgitt som inspirasjon. Nettverket i arbeidsmiljøet avviste oppslaget. Utforming og beregninger bygger på den eksisterende AutoLab-modellen.

## Kvalitetskontroll

Playwright-prosessprøvene kjøres med desktop og emulert mobil. Prøvene dekker referansekurve, lik forsøksvarighet, lastsprang ved 10 s, en gjentakbar 20 s lastsyklus, plassering av børverdi og automatisk pause ved 30 s og akselerert avspilling. Trend og sidepanel er visuelt kontrollert ved 1280 og 360 CSS-piksler. Fysisk prosessutstyr inngår i en egen verkstedprøve.
