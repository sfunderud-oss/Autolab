# Status – 2026-12-29

## Minustast og transportbånd

Lokalt bestod 14 målrettede nettlesertester for tallsvar og industrioppgaver, 54 for fabrikk, styring og frekvens samt 17 datatester. Transportprøven ble også kjørt med nullreferanse på mobil og PC.

- Tallfelt i øving og mestringstest i alle fem fagmoduler har en synlig «−» ved siden av svaret. Den kan brukes før eller etter tallet, også ved desimalkomma. Motorvernets industrioppgave bruker samme knapp. `learn-ui.js` og `learn-quiz.js` erstatter den tidligere særregelen for prosess. Knappen skjules ved låst svar og ved flervalg.
- Etter første leverte ordre i Tappeverket kan eleven velge «Prøv transportbåndet». `band.js` bruker samme signalskalering og lineære rampe som frekvenskapittel 8 via `rampe.js`. Første last åpner en kurve med referanse og utgang. Neste last stiller nye krav. Ved retur beholdes den aktive tappeordren.
- Antall godkjente laster lagres lokalt per profil med suffikset `.belt`. Ved sperret lagring varer godkjenningen bare i det åpne oppdraget. Ingen ny sentral registrering, gull eller XP. Nettbrudd og endret elevøkt eller spilltilgang skal stanse godkjenning. Testene i `tests/questions.spec.js` og `tests/tapping.spec.js` bruker fiktive profiler på mobil og PC.
- Øvingsbåndet følger frekvensen proporsjonalt uten sakking. 50 Hz gir 1 m/s. Rampe angis for 0–50 Hz. Øvingsgrensene er fiktive. Første last krever 30 Hz innen 3 s og maks 0,25 m/s². Høy flaske krever 40 Hz innen 5,6 s og maks 0,17 m/s². Velt illustrerer overskredet grense. Verkstedbruk krever egen vurdering av last og sikkerhet.

## Spillglede og faglig overføring

Etter første ordre kan eleven velge «Finjuster ventilen», «Finn feilen», «Avslutt skift» eller neste ordinære ordre. «Velg ventiloppdrag» åpner oppdragene igjen. I verkstedet sammenlignes treff ved samme strøm og samme ventil. Etter godkjent feilsøking kan eleven vise ventilkurven også ved ordinær produksjon. Skiftet kan gjenopptas fra en tom flaske i samme nettleser og profil.

- Ventiloppdrag er øving. De gir ingen ekstra klasseaktivitet, XP, gull eller offisiell mestring. Eksisterende lokal samling beholder nøkkelen. Beste og forrige godkjente treff lagres separat med suffikset `.valve` slik at 0.12.97 kan oppdatere den opprinnelige samlingen etter tilbakeføring. Et lokalt felt med suffikset `.shift` husker pausen og åpent ventiloppdrag.
- Nettlesertestene i `tests/tapping.spec.js` dekker blant annet eldre samling, begge ventilløsningene, retur til riktig flaske, profilsperre og antall aktiviteter med syntetiske elever. Bruk samme ordinære publiseringsløp med kontroll av offentlig adresse og tilbakeføring ved feil.
- [Klasseopplegget](EVALUERING.md#spillglede-og-læring-i-tappeverket) skiller mellom frivillig retur og selvstendig mestring. Vi har ingen måling av dette ennå. [Neste utviklingstrinn](ROADMAP.md#utviklingsrekkefølge-for-spillmodus) er signalfeil i kontrollrommet.

## Tappeverket i «Min fabrikk»

Eleven kan styre ventilen med berøring, mus eller tastatur og programmere autostopp uten tidspress. De tre første ordrene gir tilgang til en finventil, en nivålaser og nattskift med varierende strøm. To flasker per ordre gir en samleflaske. Hvert av de to treffene må være innenfor 1 ml fra målet for gull. Beste treff per flaske kan beholdes fra ulike forsøk. «Fabrikkart» går direkte til de fem stasjonene. Vanlig fagvisning og alle fagmodulene er tilgjengelige som før.

- Spillmodus følger administratorens bryter og lærerens valg for klassen. Konkurranse er uavhengig. Lyd er av ved start.
- Fremdrift etter hver godkjente flaske, oppgraderinger og gull lagres lokalt per profil i denne nettleseren. Etter avbrudd fortsetter eleven med neste uferdige flaske. Uten profil deler brukere av samme nettleser gjestesamlingen.
- Første fullføring av hver av de fire samleordrene per profil i nettleseren teller som aktivitet i prosess, kapittel-ID `k8`, med ID `tapping-ordre-1` til `tapping-ordre-4`. Omspill og videre nattskift gir øving. Bytte av enhet eller sletting av nettleserdata kan gi ny registrering. Anonym bruk gir bare de eksisterende samlede brukstallene. Gull og flaskevolum sendes ikke til læreren.
- `tappeverk.js` styrer maskin, øktkontroll og samling. `tappescene.js` og `tappeverk.css` tegner fyllecellen. `tests/tapping.spec.js` dekker manuell og automatisk fylling, avbrudd, endret spilltilgang, omspill og isolering av fiktive elevdata.
- Neste kontroll i klassen er å observere om eleven velger å prøve en ny ordre og kan forklare hvorfor ventilen må stenge før ønsket volum.

## Oppgaver og metodehjelp i alle 50 kapitler

Fagbankene har 731 faste oppføringer, inkludert begge motornivåer. Genererte regnevarianter kommer i tillegg. Elevene kan bruke «Hint» og «Vis løsning» i øving. Ved feil på en avsluttet mestringstest kan eleven åpne «Slik kan du tenke neste gang» ved det enkelte svaret.

| Fagmodul | Kapitler | Faste oppgaver | Utvidelse |
| --- | ---: | ---: | --- |
| Måleteknikk | 8 | 88 | Åtte praktiske regneoppgaver og egne metodehint til faste oppgaver og varianter |
| Motor, kabel og vern | 8 | 112 | Én ny oppgave per kapittel på hvert nivå og flere utregninger med enheter |
| Frekvensomformere | 12 | 162 | 42 øvingsoppgaver og 120 testspørsmål |
| Prosessinstrumentering og regulering | 13 | 171 | 41 øvingsoppgaver og 130 testspørsmål |
| Systemer, standarder og protokoller | 9 | 198 | 63 øvingsoppgaver og 135 testspørsmål |

De 12 testene i frekvensdrift og de fire korteste i prosess har fått 109 nye spørsmål med forklaring og metodehint. Alle 25 kapitler i disse to modulene har nå ti spørsmål per test. Gamle oppgave-ID-er og lagrede prosentresultater beholdes. Ved sammenligning over tid bør læreren ta hensyn til at tidligere forsøk kunne ha bare tre eller fire spørsmål.

Knappen ± i prosess gjør det mulig å skrive negative svar på mobiltastatur uten minustast. Regresjonskontrollen i `tests/questions.spec.js` sjekker oppgaver, svar, hint og forklaringer. `tests/measure.spec.js` dekker løsningsoppslag, progresjon og overgang til test. Neste faglige kontroll er å prøve de nye feilsøkingsoppgavene med skolens utstyr og lokale prosedyrer.

## Fabrikkmodus på forsiden

Den isometriske oversikten gir adgang til fem områder. Prosessområdet har en PID-arbeidsordre med referanse, to lastvarianter og faglig forklaring. De fire andre stasjonene har en driftsmelding med fagvalg og forklaring, åpner eksisterende fagmoduler og bruker første kapittels mestringstest. Etter idriftsetting får eleven en ny driftsfeil ved stasjonen. Flere simulatorbaserte arbeidsprøver etter PID-modellen er neste faglige utvidelse. [Visuell standard](PEDAGOGIKK.md#visuell-standard-for-den-virtuelle-fabrikken)

### Tappelinje 1

Elever med spillmodus finner tre sammenhengende arbeidsordrer under stasjonene i «Min fabrikk». Åtte kontroller dekker trykkskalering, motorens synkrone turtall, referanse og rampe, Modbus og tidsstempel. Eleven får beregnet tilbakemelding, hint, lenke til riktig kapittel og en skiftlogg.

Siste godkjente kontroll lagres per profil i nettleseren. En klasseelev får en aktivitet per fullført ordre i eksisterende statistikk. Uten klasseøkt brukes bare den anonyme bruksoversikten der den er aktivert. Repetisjon på samme profil og enhet bevarer fullføringen. Skiftet gir ingen ekstra XP eller konkurransepoeng. Deltrinn synkroniseres ikke mellom enheter. `tests/fabrikk.spec.js` prøver hele kjeden med syntetisk klasse, inkludert deaktivering, omlasting og utlogging på mobil og PC.

## Plan for spillbasert mestring

[Fabrikkplanen](ROADMAP.md#spillbasert-mestring-i-den-virtuelle-fabrikken) beskriver elevreisen, faglige belønninger, klasseutfordringer og krav til utprøving. PID-arbeidsordren og det tverrfaglige skiftet er integrert. Neste oppgave er å prøve skiftloggen i fagsamtaler og utvikle en lastvariant for motor og vern.

## Klassestatistikk og samlet bruk

Prosjekteier godkjente sentral statistikk for klassene skolen oppretter, samt samlet telling av bruk uten innlogging. Administrator oppretter klasser og tildeler lærere. Lærerpanelet viser uketall for sidevisninger, fullførte tester og aktiviteter under «Samlet bruk». Tallene omfatter hele tjenesten, og elevstatistikk vises gjennom den klasseavgrensede statistikken. [Dataflyt](DATA.md)

## PID-lab med varierende last

Prosesskapittel 10 viser børverdien ved P-, I- og D-leddene og aktuell last ved trendgrafen. Varierende last gir et gjentakbart 20 sekunders forløp. Nettleserkontrollene dekker PC og emulert mobil. Verkstedprøve med skolens regulator, sensor og prosessutstyr gjenstår. [PID-lab](PID-LAB.md) · [PR #7](https://github.com/sfunderud-oss/Autolab/pull/7)

## Oppstart av sentral elevinnsamling

Sentral innsamling er aktivert for **2AUTB** på den permanente adressen. Prosjekteier meldte vellykket Cloud Shell-kjøring 10. desember 2026 med AutoLab `0.12.63` på revisjon `autolab-pilot-active-1796935509-7868`. Aktiveringsskriptet fullførte den syntetiske Firestore- og Sheets-prøven, verifiserte det signerte Scheduler-kallet og bekreftet automatisk eksport fra den aktive revisjonen. [Lærerpanel](https://autolab-804438723447.europe-west3.run.app/Autolab/laerer.html) · [GitHub Actions](https://github.com/sfunderud-oss/Autolab/actions/runs/48641165577)

Skoleeier og prosjekteier har godkjent innsamling for 2AUTB. Læreren deler personlige engangslenker, og elevene velger egne koder. Læreren kan gi ny tilgang til samme profil og historikk. Følg opp de første rapportene etter at elevene har registrert seg og brukt klasseprofilen. [Kontroll og aktivering i Cloud Shell](DRIFT.md#aktiver-2autb-i-produksjon)

## Felles lærerpanel

Forsiden har én inngang til lærerfunksjonene. Lærere bruker samme økt til faglig tilbakemelding og tilgjengelige klassefunksjoner. Den delte koden gir tilgang til å sende tilbakemeldinger. Personlige lærerkoder avgrenses til tildelte klasser. Administratoren forvalter lærertilganger, leser faglige tilbakemeldinger og disponerer global Sheets-eksport når sentral drift er godkjent.

Lærere med klassetilgang kan filtrere sentral progresjon, testforsøk og feilanalyse på klasse, elev, fagmodul og periode. Elevinnlogging med engangslenke er valgfri for læring. Rapportene bruker hendelser fra alle fem fagmoduler, inkludert prosess k5–k13 og systemer k1–k9. [Driftsveiledning](DRIFT.md#lærerpanel-og-administratorkode)

## Pedagogisk gjennomgang på eksisterende AutoLab VG2

Sites versjon 5 (`477616f`) er publisert på samme adresse som versjon 4 (`2acfb6b`). Forsiden har nå fem fagmoduler, inkludert «Systemer, standarder og protokoller». Den statiske utgaven beholder prosessmodulen, PID-laben, elevprofilen og de lokale lagringsnøklene. Sentral innsamling er avstengt, og driftsoppsettet og GitHub Pages er uendret. Den permanente integrasjonen følges i PR #4. [AutoLab VG2](https://autolab.s-funderud.chatgpt.site) · [PR #4](https://github.com/sfunderud-oss/Autolab/pull/4)

142 regresjonstester bestod mot den statiske pakken på PC og emulert mobil. To separate tester av overgangen fra versjon 4 til 5 bekreftet at lokal profil, progresjon og lagrede MX2-innstillinger ble bevart på samme adresse. Sites bekreftet publiseringen. Nettleserens nettverk hindret kontroll direkte mot den publiserte adressen i dette arbeidsmiljøet.

## Permanent publiseringsspor

Cloud Run er eneste offisielle publiseringsplattform. Tjenesten har lokal modus for læring, versjonsnummer og oppdateringsdato, faglig tilbakemelding og filbasert flytting av lokal progresjon. Tilbakemeldinger kobles til programversjon, modul, kapittel og oppgave-ID når oppgaven vises. Lærerutprøving bruker en egen tilgangskode, og elevinnsamling, klasser og Sheets-eksport er avstengt i denne modusen.

Prosjekteier bekreftet først privat installasjon i `autolab-517021` i `europe-west3`. Kontrollkjøringen på den beskyttede grenen `autolab-release` autentiserte seg nøkkelfritt og bekreftet at installasjonscommiten allerede var aktiv på den private tjenesten. Lærerutgaven bruker eksisterende lærerkode og lokal progresjon. GitHub Pages og Sites fortsetter å være tilgjengelige i overgangsperioden. [Permanent adresse](https://autolab-804438723447.europe-west3.run.app/Autolab/) · [Kontrollkjøring](https://github.com/sfunderud-oss/Autolab/actions/runs/48485595454/attempts/2)

Første forsøk med `--plan` stoppet i Cloud Shell fordi `gcloud run services describe` svarte `Cannot find service [autolab]`. Skriptet bruker nå vellykkede lister for å avgjøre om ressursene finnes. Regresjonstestene dekker tomt prosjekt og at manglende rettigheter, nettverksfeil og feil på en ressurs som var listet, gir stopp. Prosjekteier har siden bekreftet fullført Cloud Shell-installasjon med den oppdaterte løsningen.

Lærerutgaven samler fem fagmoduler. Prosessinstrumentering har 13 kapitler og den oppdaterte PID-labben. «Systemer, standarder og protokoller» fra kapittel 18 har ni kapitler, lokal mestring og faglig tilbakemelding. Utgivelsen går via `develop` og deretter `autolab-release`. Det separate pedagogiske PID-pilotkapitlet følges opp etter gjennomgang mot gjeldende simulator og oppgavevisning. [Prosjektplan](ROADMAP.md#prioritet-1--én-offisiell-autolab-adresse)

Den samlede versjonen bestod 170 nettlesertester på desktop og emulert mobil og 12 server- og mottakstester. Testene dekker blant annet simuleringene, åpne direktelenker, lokal progresjon ved versjonsbytte og tilbakeføring, lærerinnlogging, faglig tilbakemelding og de stengte elev- og eksportrutene. [GitHub Actions for utgivelsesgrenen](https://github.com/sfunderud-oss/Autolab/actions/workflows/playwright.yml?query=branch%3Aautolab-release+event%3Apush)

De første utgivelseskjøringene opprettet revisjoner uten trafikk og stoppet ved digestkontrollen. Artifact Registry rapporterte digesten for bildeindeksen, mens Cloud Run rapporterte digesten for bildet til sin kjøremiljøplattform. Utrullingen velger nå `linux/amd64`-manifestet fra det testede bildet og kontrollerer digesten Cloud Run rapporterer før trafikkbytte. [Utrullingslogg](https://github.com/sfunderud-oss/Autolab/actions/runs/48491512405)

AutoLab `0.12.40` ble offentlig tilgjengelig 10. desember 2026 på revisjon `autolab-gh-48492872382-1`. Etter åpningen bekreftet GitHub Actions HTTP-tilgang uten identitetstoken til forsiden og alle fem fagmoduler, og kontrollerte at lærerøkten er beskyttet og elev- og eksportrutene er avstengt. Lærerfunksjonene bruker eksisterende lærerkode. Elevprogresjonen lagres lokalt, og sentral elevinnsamling og klassestatistikk er deaktivert. Neste steg er faglig gjennomgang med lærerkollegaer på den permanente adressen. [Offentlig AutoLab](https://autolab-804438723447.europe-west3.run.app/Autolab/) · [Kontroll etter åpning](https://github.com/sfunderud-oss/Autolab/actions/runs/48492872382/job/148972370362)

Overføringen er øvd lokalt med de publiserte kilderevisjonene og fiktive profiler. Fra Pages `6ab832b` ble testresultatene i måleteknikk og begge motornivåer gjenfunnet i kandidaten. Fra Sites versjon 4 (`2acfb6b`) ble profilen, testresultater fra prosess k5 og frekvens k2 og en lagret MX2-innstilling gjenfunnet. Sites-prøven brukte Cloud Run-kandidaten kombinert med PID-lab `8240e4d`, slik at k5 var tilgjengelig. Eksport på de gamle offentlige adressene og import på den permanente adressen gjenstår til den godkjente overgangen. [Flytting av lokal progresjon](DRIFT.md#flytt-lokal-progresjon)

Stabil elevversjon på `main` er commit `6ab832b91216772938edcd2c44f546be5cff884e`.

- Motor, kabel og vern V0.9.1 har åtte kapitler på to nivåer og gjennomgående industrioppgaver.
- Måleteknikk V0.3.1 har åtte kapitler med én simulator per kapittel.
- Lokal progresjon bruker de eksisterende, separate lagringsnøklene for måleteknikk og begge motornivåer.
- Elevversjonen ligger på [GitHub Pages](https://sfunderud-oss.github.io/Autolab/).

## Systemer, standarder og protokoller til gjennomgang

- Ni kapitler følger en virtuell tappelinje fra signal, nett og register til dataflyt, alarm og idriftsettelse. Hvert kapittel har bokhenvisninger, læringsmål, utforsking, arbeidsoppdrag og de tre visningene Lær, Øv og Mestringstest.
- Oppgavebanken har 54 øvingsoppgaver og 135 mestringsspørsmål. Hver test trekker ti fra fem faggrupper. Alle testresultater lagres lokalt per profil. Eksport og import inkluderer modulens progresjon, og lærerkommentarer bærer versjon, modul, kapittel og oppgave-ID.
- Nettlesersuiten bestod med 144 tester. De 12 server- og mottakstestene bestod. Modbus-tabeller og øvingsvisning er kontrollert visuelt på desktop og i mobilvisning ned til 320 CSS-piksler.
- Gjenværende fagkontroll gjelder direkte kontroll av Udirs ordlyd og produkt- og installasjonsdata for skolebenken. Dagens sjekk inkluderer WAGOs produsentdokumentasjon og en åpen tredjepartsdriver for MX2. Før verkstedbruk må korrekt produktmanual og installert konfigurasjon kontrolleres.

[Faglig kartlegging, verifisering og overlevering](SYSTEMER.md) · [Kompetansematrise](KOMPETANSEMATRISE.md)

## Publisering og utviklingsarbeid per 8. desember 2026

| Kanal eller gren | Bekreftet status |
| --- | --- |
| GitHub Pages og `main` | Siste Pages-bygg er `6ab832b` fra roten av `main`, med Måleteknikk V0.3.1 og Motor, kabel og vern V0.9.1. [Pages](https://sfunderud-oss.github.io/Autolab/) |
| Sites | AutoLab VG2 versjon 2 er publisert med offentlig tilgang. Den statiske utgaven har fire fagmoduler, tretten prosesskapitler og sanntids-PID. Klassekode og initialer brukes til en lokal nettleserprofil. Sites-versjonen bruker en separat kildecommit (`4ea1449`). [AutoLab VG2](https://autolab.s-funderud.chatgpt.site/) |
| `develop` · `4211366` | Felles læringsmotor og profil, tolv frekvenskapitler, fire prosesskapitler og Cloud Run-kode med lærerportal, elevkoder, Firestore-journal og Sheets-eksport. Gjeldende GitHub Actions-kjøring er grønn. [CI på develop](https://github.com/sfunderud-oss/Autolab/actions/runs/47992391708) |
| `codex/vg2-prosessinstrumentering` · `f2c9c7f` | Åpen PR mot `develop`, med tretten prosesskapitler, sanntids-PID og avsluttende arbeidsoppdrag. Siste CI bestod 140 nettleserkjøringer, mottakstestene og containerkontrollen. Lærergjennomgang gjenstår. [PR #1](https://github.com/sfunderud-oss/Autolab/pull/1) · [CI på PR #1](https://github.com/sfunderud-oss/Autolab/actions/runs/48156857794) |

Dette var de tre GitHub-grenene og den eneste åpne PR-en ved kartleggingen. GitHub rapporterer `main` som ubeskyttet. Publiseringsgodkjenning følger prosjektinstruksen. Cloud Run-utrulling og ende-til-ende-test i skolens isolerte Google-oppsett gjenstår å bekrefte. GitHub og Sites bekreftet publiseringsstatus, mens arbeidsmiljøets nettverk blokkerte direkte prøving av de offentlige adressene.

For k5–k13 i PR #1 lagres mestring lokalt. Både Cloud Run-skjemaet og Apps Script TEST-mottaket støtter foreløpig k1–k4, og prosessmodulen sender derfor ingen hendelser for de nye kapitlene. Den [samlede prosjektplanen](ROADMAP.md) angir ansvar og rekkefølge for faglig kontroll, integrasjon og publisering.

## Felles læringsmotor på develop

Begge fagmodulene deler nå grunnstiler og kapittelnavigasjon, svarrespons, rulling og formatering, oppgaveskjema, quiz, mestringstest og lokal lagringsadapter. Fagbankene med 176 faste oppgaver, oppgavegeneratorene, simulatorene og industrisakene er bevart. Oppgaver og resultater bruker de eksisterende modulnivåene, testlengdene og lagringsnøklene.

Rettet en feil i måleteknikk der en løst øvingsoppgave kunne blokkere første svar når eleven gikk direkte til mestringstesten. En egen regresjonstest dekker overgangen.

Frekvensomformermodulen bruker læringsmål, forklaringer, illustrasjoner, sikkerhetsblokker, kildehenvisninger og innebygde aktiviteter i samme kapittel. Motoren støtter veiledet og fri utforsking, selvstendige arbeidsoppdrag og oppstart av felles mestringstest. En syntetisk prøveaktivitet tester rekkefølgen i kapitlet, tastatur, simulatorgrenser og opprydding ved kapittelbytte. [Læringsmotoren](LAERINGSMOTOR.md) · [Modulkrav](FREKVENS.md)

## Frekvensomformere på develop

Frekvensomformere kan åpnes fra AutoLab-forsiden. Alle tolv kapitler, inkludert de tre pilotkapitlene, er klare til samlet vurdering. Kapitlene har veiledet utforsking, selvstendig oppdrag og korte mestringstester etter fagstoffet. Modulen støtter direkte lenker som `frekvens.html#kapittel-7`.

- Kapittel 1–4 går fra industrielt behov og motorlære til omformerens effektdel, U/f, moment og effekt. Modellene viser felt og aksel, normaliserte bølgeformer og grunnfrekvensens spenningsgrense.
- Kapittel 5–7 går fra tilkobling og EMC til motordata og idriftsettelse. MX2-panelet støtter mus, tastatur og berøring, med parametervalg, aktiv og lagret verdi, ramper, simulert omstart og rotasjonsvalg.
- Kapittel 8–12 kombinerer PLS, digitale signaler, 0–10 V, 4–20 mA, last og energi, sikkerhet og feilsøking. Avsluttende arbeidsordre krever skalert referanse, gyldig start, simulert signalavvik og kontrollert gjenvinning.
- Nye resultater lagres etter kapittelnummer. Resultater fra kapitlene 2, 3 og 7 kan leses fra pilotens nøkkel. Fri paneløving beholder lagrede innstillinger. Fritekstsvar og simulerte arbeidslogger ligger midlertidig i økten.

Frontpanelet, tastene og navigasjonen er kontrollert mot Omron I570-E2-02F, revisjon 02. Oppslagene omfatter §§2-5 og 3-2 for panel og sekvenser, §§3-3-2 og 3-3-4 for d001 og d003, §3-4 for F001–F004 og §3-5 for A001/A002. Øvingsrampene regnes over hele området ved konstruert grense på 50 Hz. Før fysisk bruk må skolens eksakte variant og panel sammenlignes med treningsmodellen. [Omron MX2-brukermanual, s. 58–66](https://files.omron.eu/downloads/latest/manual/en/i570_mx2_users_manual_en.pdf#page=84)

Alle tre moduler har kapittelkilder og er koblet til læreplanen for begge programfag. Kompetansematrisen skiller teori, simulert ferdighet og praktisk kompetanse. [Kompetansematrise](KOMPETANSEMATRISE.md) · [Evaluering](EVALUERING.md)

## Prosessinstrumentering og TEST-lagring på develop

Prosessinstrumentering og regulering er utvidet fra fire til tretten kapitler for lærergjennomgang. Kapitlene dekker prosessforståelse, fire måleprinsipper, 4–20 mA, kalibrering, P&ID, åpen og lukket sløyfe, P/PI/PID, pådragsorganer og diagnose. Den avsluttende arbeidsordren krever måling før og etter tiltak, tre godkjente I/O-punkter og funksjonsprøver ved to laster.

Læringsmotoren brukes til utforsking, øving og mestring. Pilotens ID-er k1–k4, direkte lenker og lokale resultater er videreført. K5–k13 lagrer lokal progresjon med samme adapter. Sentral rapportering for de nye kapitlene krever at resultatmottakene støtter de nye ID-ene. [Kapittelkart, beregningsgrunnlag og lærergjennomgang](PROSESS.md)

PID-kapitlet har sanntidskjøring med ett sekund per steg, pause og enkeltsteg. Simulatoren viser trend for børverdi, måling og pådrag. Eleven kan lagre et referanseforsøk i økten og sammenligne gjennomsnittlig absolutt avvik, overskridelse og sekunder i metning. Trend og referanse er øvingsdata for den åpne aktiviteten. Alle 16 prosesskjøringene og to oppfølgingskjøringer for sanntid passerte på desktop og emulert mobil. [Lærergjennomgang](PROSESS.md)

Alle 14 målrettede prosesskjøringene og seks oppfølgingskjøringer for diagram, mestring og sentral modus passerte i Chromium på desktop og emulert mobil. Alle 36 regnefasitene er kontrollert mot uavhengige verdier. De tolv mottaks- og servertestene passerte med syntetiske data. Skolens fysiske utstyr og referansenes tilgjengelighet utenfor testmiljøet gjenstår til lærergjennomgang.

Alle fire moduler bruker samme lokale elevprofil med klasse, initialer og profil-ID. Eldre data beholdes og kan videreføres. TEST-køen og mottakskoden er klare. Standardbygget har ingen nettadresse for levering, og mottaket godtar bare fiktive TEST-profiler. Lærerens ark er verifisert på overskriftsnivå. Ingen rad er skrevet og ingen produksjonsintegrasjon er aktiv. [Installasjon og datamodell](DATA.md)

Fire mottakstester og tolv nye Playwright-kjøringer passerte lokalt. Playwright dekker både desktop og emulert mobil. [Evalueringsrapport](EVALUERING.md#felles-elevprofil-test-lagring-og-prosessinstrumentering)

## Permanent AutoLab-tjeneste på develop

Cloud Run-versjonen samler læringssidene, læreradministrasjonen og resultat-API-et under samme adresse. Læreren kan opprette klasser, utstede personlige koder, se progresjon, sperre profiler og bestille sletting. Elevens nettleser husker en verifisert økt. Tjenesten lagrer hendelser i Firestore og eksporterer med faste radnumre til eksisterende Sheets-faner. Løsningen er bygget for 2AUTB som første klasse, med flere klasser i samme installasjon. Repositoryets lokale utgave og gamle TEST-mottak er beholdt. [Produksjonsarkitektur](PRODUKSJON.md) · [Oppsett og drift](DRIFT.md)

Tolv servertester passerte lokalt med fiktive profiler i denne utviklingsleveransen. Firestore Emulator bestod testen av engangskode, omlevering etter tapt ark-kvittering og sletting i den lokale journalen. Utgivelsen passerte også 126 nettleserkjøringer og containerkontroll i GitHub Actions. [Gjeldende kontroll i Google Cloud](DRIFT.md#aktiver-2autb-i-produksjon)

## Regresjonstest på develop

Den samlede Playwright-regresjonssuiten passerte 110 av 110 kjøringer lokalt med Node.js 24 og Chromium 156, med 55 på desktop og 55 på emulert mobil. Seks målrettede kjøringer passerte etter de siste forbedringene av PLS, arbeidsordren og sikkerhetsmodellen.

Playwright kjører de statiske sidene i Chromium som desktop og som emulert mobil i 360 × 640 CSS-piksler. Frekvensmodulen navigeres også ved 320 CSS-piksler. Testene bruker syntetiske initialer, reproduserbar oppgavetrekking og forventede regneverdier utledet uavhengig av oppgavegeneratoren.

- Alle 16 kapitler i Måleteknikk og Motor, kabel og vern gjennomgås fra Lær til Øv og Mestringstest. Begge nivåer i motorfaget testes, til sammen 24 kapittelvisninger. De tolv frekvenskapitlene gjennomgås med navigasjon, simulatorer og kilder. Utvalgte kapitler testes gjennom øving, mestring og resultatlagring.
- Testene sjekker tastatur og berøring, kapittelbytte, rulling til lærestoff, øving og resultat, samt at neste handling er synlig etter svar. De kontrollerer horisontal overflyt på de testede sidene.
- Beregningskontrollene omfatter de åtte simulatorene ved 0, 25 og 100 %, utvalgte oppgaver i alle kapitler, kabeltabeller og fire komplette industriforløp med TN og IT, vern A–C og begge motornivåer.
- Testene sjekker hint, forklaringer, feil og riktig svar, desimalkomma og punktum, og at hint, fasit og riktig/feil-respons er skjult mens mestringstesten pågår. Gjennomgang, avbrudd, ny test, siste og beste resultat, tidligere lagringsdata, profilbytte og sperret lagring inngår.
- Regresjonstestene dekker også tidligere feil med skjult neste handling og duplikater i én skaleringsprøve.
- Nye kontroller dekker U/f-grensen, energieffekt ved samme turtall med forskjellig last, EMC, merkedata, begge analogtyper, akselerasjon og deselerasjon, sikkerhetstilstander, diagnose, F004/d003, arbeidslogg og migrering fra tidligere pilotresultater.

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

Hvis port 4173 allerede er i bruk til forhåndsvisning, kan testen kjøres med `AUTOLAB_PORT=4180 npm test`.

## Kjente begrensninger

Mobilvisningen er emulert. Fysiske telefoner, andre nettlesermotorer og elevpubliseringen omfattes ikke av testkjøringen. Regnekontrollene dekker representative oppgaver og simulatorverdier. Full faglig kontroll av oppgavebanken og normgrunnlaget mot NEK 400:2026 og Montørhåndboka gjenstår. Lokal profil er en egenvurdering uten sikker innlogging eller sentral læreroversikt.

## Neste steg

Følg opp de første klasseaktivitetene i 2AUTB og kontroller rapportstatus i læreradministrasjonen. Sammenlign skolens MX2-typeskilt, frontpanel og manual med treningsmodellen før verkstedbruk. [Driftsveiledning](DRIFT.md#aktiver-2autb-i-produksjon) · [Forslag til lærergjennomgang](EVALUERING.md#forslag-til-lærerens-gjennomgang)
