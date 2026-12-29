# Endringslogg

## 2026-12-29 – minustast og transportbånd

- Trykk «−» ved tallsvar i alle fem fagmodulene for å sette inn eller fjerne minus. Knappen fungerer også på mobiler uten minustast på talltastaturet.
- Etter første ordre i Tappeverket kan eleven prøve transportbåndet. Velg rampetid og PLS-signal, observer flaskene og kontroller om utgangen følger referansen ved endret last.
- Behold den aktive tappeordren og lagre godkjente laster lokalt. Ingen endringer i sentral datainnsamling.

## 2026-12-29 – ventiloppdrag i Tappeverket

- Vis to ferdige flasker på pallen, finjuster fyllingen eller finn feilen etter et ventilbytte.
- Sammenlign to løsninger med ulik fylletid. En godkjent løsning åpner ventilkurven i resten av Tappeverket.
- Avslutt skiftet og fortsett i samme nettleser. Tidligere samlinger beholdes. Ingen nye data sendes til lærerpanelet.

## 2026-12-29 – plan for spillglede og læring

- Oppdaterte forskningsgrunnlaget og prioriterte videre arbeid med Tappeverket, båndet og kontrollrommet.
- La til et fireukers klasseopplegg med frivillige valg, nye regneoppgaver og vurderingskriterier. Planen endrer ingen spillfunksjoner eller datainnsamling.

## 2026-12-29 – Tappeverket

- Gjorde en animert fyllecelle spillbar fra «Min fabrikk». Hold inne for å fylle, slipp for å lukke ventilen eller programmer autostopp.
- La til finventil, nivålaser og nattskift med skiftende volumstrøm. Elever kan samle fire flasketyper og spille om igjen for gull.
- Beholder godkjente flasker per lokal profil. De fire første ordrene bruker eksisterende aktivitetsstatistikk. Omspill i samme nettleser gir ingen ny registrering.

## 2026-12-29 – skiftoppdrag og lengre mestringstester

- Utvidet 16 mestringstester i frekvensdrift og prosess til ti spørsmål hver. De 109 nye spørsmålene har fasit, forklaring og metodehint i gjennomgangen.
- Skilte oppgitte verdier fra selve spørsmålet i 37 nye regneoppgaver. I prosess kan eleven bruke ± når mobiltastaturet mangler minustegn.
- Lagt til tre arbeidsordrer på samme tappelinje i «Min fabrikk». Eleven retter trykkvisningen, prøver båndet og følger signalet til kontrollrommet før overlevering.
- Lagrer skiftet lokalt per profil og registrerer fullførte arbeidsordrer som aktiviteter i eksisterende statistikk. Måleteknikk støtter nå direkte lenker til alle åtte kapitler.

## 2026-12-29 – øving og metodehjelp i fem fagmoduler

- La til 83 oppgaver i 50 kapitler. Øving i prosess og frekvensdrift har nå minst tre ulike oppgaver per kapittel.
- Ga måleteknikk egne hint per spørsmål, en egen løsningsknapp og trekning uten gjentatte oppgavetekster i samme øvingsrunde.
- Ga eleven metodehjelp ved feil i gjennomgangen etter en fullført mestringstest.

## 2026-12-11 – virtuell fabrikk

- La til en isometrisk fabrikkoversikt på forsiden, et PID-oppdrag, profilbasert stasjonsprogresjon og separate lærerinnstillinger for spillmodus og konkurranse.

## 2026-12-11 – plan for den virtuelle fabrikken

- Dokumenterte sluttprodukt, forskningsgrunnlag, innføringsrekkefølge og vurdering av læringsutbytte i [prosjektplanen](ROADMAP.md#spillbasert-mestring-i-den-virtuelle-fabrikken).

## 2026-12-11 – klassestatistikk og samlet bruk

- Åpnet for klasseprofiler i klassene skolen oppretter i læreradministrasjonen. La til uketall for sidevisninger, fullførte tester og aktiviteter for både innlogget og åpen bruk. Bruksoversikten ligger i administratorens lærerpanel.

## 2026-12-10 – varierende last i PID-laben

- Flyttet børverdien ved siden av P-, I- og D-leddene, og viste aktuell last ved trendgrafen. La til et gjentakbart lastforløp med 20 sekunders periode, ved siden av fast last og lastsprang. [PID-lab](PID-LAB.md)

## 2026-12-10 – 2AUTB i sentral drift

- Aktiverte sentral elevinnsamling for 2AUTB på den permanente adressen i AutoLab `0.12.63`. Aktiveringskontrollen bekreftet syntetisk dataflyt og signert planlagt Sheets-eksport. [Prosjektstatus](STATUS.md#oppstart-av-sentral-elevinnsamling)

## 2026-12-10 – forsinket Scheduler-eksport

- Aktiveringsskriptet venter opptil sju minutter per eksportkontroll. Det krever fersk bekreftelse fra riktig Cloud Run-revisjon og viser Scheduler-loggen før tilbakeføring ved tidsavbrudd.

## 2026-12-10 – personlig elevinnlogging

- Elever oppretter egen kode via en personlig engangslenke, kan logge inn igjen med elev-ID og får se egen progresjonsoppsummering. En lærer med klassetilgang kan gi ny tilgang til den samme elevprofilen. Tidligere elevkode og økter sperres ved reset, og progresjon og lærerstatistikk bevares.

## 2026-12-10 – klargjøring for sentral elevinnsamling i 2AUTB

- La til klassesperre og av/på-tilstand for elevmottaket. Vanlige Cloud Run-utrullinger viderefører aktiv konfigurasjon og samme reportrutine.
- La til en Cloud Shell-kommando som tester Firestore, klassetilgang, duplikater, rapportskriving og sletting med fiktive data i eksisterende prosjekt. Den verifiserer signert Scheduler-eksport før åpning av elevmottaket og bekrefter planlagt eksport etter åpning. [Driftsveiledning](DRIFT.md#aktiver-2autb-i-produksjon)

## 2026-12-10 – Klargjøring av sentral pilot

- La til én kontrollkommando for privat Google TEST som verifiserer aktiv revisjon og riktig testark før innlogging. Klargjorde et tomt regneark for eksport med syntetiske profiler. [Driftsveiledning](DRIFT.md#sjekk-i-faktisk-test-før-2autb)

## 2026-12-10 – Felles lærerpanel

- Samlet faglig tilbakemelding, klassestyring, statistikk, feilanalyse og Google Sheets i ett lærerpanel med én økt.
- La til klasseavgrensede lærerkoder, egen administratorkode og tilbakekalling av lærertilgang. Offentlig læring og lokal progresjon er tilgjengelig uten klassekode.
- Knyttet alle fem fagmodulene til sentral TEST. Reell elevinnsamling krever egen verifisering og godkjenning. [Prosjektstatus](STATUS.md#felles-lærerpanel)

## 2026-12-10 – Offentlig læring på den faste adressen

- Åpnet AutoLab `0.12.40` med alle fem fagmoduler uten konto på den permanente adressen. GitHub Actions bekreftet offentlig tilgang til den aktive revisjonen. Faglig tilbakemelding krever eksisterende AutoLab-lærerkode. Elevprogresjon lagres lokalt, og elev- og eksportruter er avstengt.
- La til en engangskommando for å åpne den testede Cloud Run-revisjonen. GitHub Actions verifiserer offentlig tilgang på samme adresse etter fremtidige utrullinger og kan tilbakeføre trafikken ved feil. [Driftsveiledning](DRIFT.md#åpne-for-offentlig-læring)

## 2026-12-10 – Samlet lærerutgave for Cloud Run

- Samlet måleteknikk, motor, frekvensomformere, prosessinstrumentering med PID-lab og systemer, standarder og protokoller. Beholdt eksisterende kapittel- og oppgave-ID-er og lokal progresjon.
- Knyttet den nye modulen til lærerinnloggingen, faglig tilbakemelding og flytting av lokal progresjon. Lærerutgaven bruker eksisterende lærerkode og kjører i lokal modus med avstengte elev- og eksportruter. [Prosjektstatus](STATUS.md#permanent-publiseringsspor)

## 2026-12-10 – Systemer, standarder og protokoller på AutoLab VG2

- Publiserte modulen for pedagogisk gjennomgang på den eksisterende AutoLab-adressen som Sites versjon 5 (`477616f`). Beholdt de fire etablerte fagmodulene og sanntids-PID.
- Kjørte 142 regresjonstester og to egne tester av versjonsbyttet med lokal profil, resultater og MX2-innstillinger. Den eksisterende lokale datakonfigurasjonen følger med. [AutoLab VG2](https://autolab.s-funderud.chatgpt.site)

## 2026-12-09 – Systemer, standarder og protokoller på faggren

- La til ni VG2-kapitler fra lærebokas kapittel 18, med selvstendige forklaringer, henvisning til trykte sider og en virtuell tappelinje som gjennomgående industrioppdrag.
- La til 54 øvingsoppgaver, 135 mestringsspørsmål og ni interaktive kapitler. Prøver dekker kabling, IPv4, Modbus TCP og RTU, registertolking, protokollvalg, dataflyt, alarm og idriftsettelse.
- Knyttet modulen til AutoLabs navigasjon, elevprofil og lokale progresjon. Verifiserte at progresjon kan flyttes, og at lærerkommentarer kan kobles til oppgave og programversjon. [Faglig kartlegging og overlevering](SYSTEMER.md)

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

## 2026-12-08 – samlet prosjektplan og publiseringsstatus

- Oppdaterte [prosjektplanen](ROADMAP.md) med ansvarsområder, avhengigheter og godkjenningsløp. Kartla de to offentlige elevversjonene, den åpne prosess-PR-en og gjenstående Cloud TEST i [prosjektstatusen](STATUS.md).
- Kontrollerte at dokumentasjonen kunne kombineres med PR #1 uten Git-konflikt. Den kombinerte revisjonen bestod 140 nettleserkjøringer på desktop og emulert mobil, samt 12 mottaks- og servertester med fiktive data.

### Oppfølging 2026-12-09 – kandidat for permanent publisering

- Klargjorde Cloud Run-modus for lærerutprøving med versjonsnummer, oppdateringsdato og kapittel- og oppgavespesifikk faglig tilbakemelding. Elevprofil og progresjon blir i nettleseren. [Driftsveiledning](DRIFT.md#publiser-den-offisielle-nettsiden)
- La til filbasert eksport og import av eksisterende lokal progresjon uten overføring til server. Testet med fiktive profiler og eldre lagringsnøkler. Avvikling av tidligere nettsider forutsetter verifisert overgang og godkjenning.
- Den kombinerte kandidaten med PID-lab `3d702da` bestod 146 nettleserkjøringer og 12 mottaks- og servertester. Sammen med den reviderte PID-labben `ccfdbb6` bestod 26 målrettede nettleserkjøringer. Containerkontrollen verifiserte oppstart i lærermodus og stengte elev- og eksportruter.
- Bevarte kapittellenken gjennom lærerinnlogging og kontrollerte den på desktop og emulert mobil. Prøvde lokal overføring med fiktive profiler fra Pages og Sites versjon 4. [Prosjektstatus](STATUS.md#permanent-publiseringsspor)
- La til ett Cloud Shell-skript for privat installasjon med Firestore, tjenestekontoer, hemmelighet og containerregister. GitHub Actions kan rulle ut den testede containeren fra den beskyttede `autolab-release`-grenen med Workload Identity Federation. Planen samordner også fagmodulen om systemer, standarder og protokoller. [Driftsveiledning](DRIFT.md#installer-privat-fra-cloud-shell)
- Rettet førstegangsoppslag i Cloud Shell. Planen godtar at en strukturert ressursliste er tom, og skriptet stopper ved feil i gcloud- eller GitHub-oppslag. CI kjører regresjonsprøver for tomt prosjekt, feilmeldingen `Cannot find service [autolab]`, tilgangsfeil og nettverksfeil.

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
