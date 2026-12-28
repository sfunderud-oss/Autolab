'use strict';

function extendDriveLessons({ chapter, prose, check, safety, source, choice, number, safetySource }) {
  const purpose = source('Motorstyring i industrien', '§1-3-1, s. 14', 14);
  const regulation = source('V/f og motorregulering', '§§1-3-3, 3-5-1 og 3-5-4, s. 14, 93 og 101', 93);
  const wiring = source('Tilkobling og EMC', '§§2-3-8 og 2-3-9, s. 46–47 og vedlegg D, s. 373–378', 46);
  const setup = source('Motordata og kontroll', '§§2-5-3 til 2-5-7, s. 62–68 og §3-5-1, s. 93', 62);
  const signals = source('Referanser, styresignaler og ramper', '§§3-3-32, 3-4, 3-5 og 4-5-1, s. 86, 89–92 og 205', 89);
  const energySource = source('Energibruk og last', '§1-3-1, s. 14, og §3-5-11, s. 114', 114);
  const fault = source('Feilsøking og hendelseslogg', '§6-1, s. 267–272 og §6-2, s. 273–278', 267);
  const udir = { title: 'Udir · VG2 automatisering', url: 'https://www.udir.no/lk20/aut02-03', reference: 'AUT02-03, kompetansemål og vurdering, s. 4–7' };
  const fse = { title: 'Lovdata · Forskrift om sikkerhet ved arbeid i og drift av elektriske anlegg', url: 'https://lovdata.no/dokument/SF/forskrift/2006-04-28-458', reference: 'FSE §§ 10 og 14 om planlegging og arbeid på frakoblet anlegg' };
  const principles = { title: 'US Department of Energy · Improving Fan System Performance', url: 'https://www.energy.gov/eere/amo/articles/improving-fan-system-performance-sourcebook-industry', reference: 'Sourcebook for Industry, avsnittet Fan Laws' };

  const activity = (title, name, instructions, predict, observe, explain, config) => ({
    type: 'activity', title, activity: name, instructions, config, prompts: { predict, observe, explain },
  });
  const task = (title, instructions, apply) => ({ type: 'task', title, instructions, prompts: { apply } });
  const safeReview = safety('Alle tall og oppsett i aktiviteten er konstruert. Arbeid på virkelig utstyr forutsetter lærerens godkjenning, risikovurdering, dokumentasjon for anlegget og godkjent sikker arbeidsmåte.');

  const chapters = [
    chapter({
      number: 1, title: 'Kapittel 1 – Bruksområder', shortTitle: 'Bruksområder',
      objectives: ['Kjenn igjen et prosessbehov som kan løses med hastighetsstyring.', 'Skill den elektriske forsyningen fra kommando, motor og last.'],
      introduction: 'En avløpspumpe skal håndtere skiftende tilrenning. Et transportbånd skal unngå rykk når esker settes i bevegelse. Begge bruker en motor, men stiller ulike krav til styringen.',
      blocks: [
        prose('Fra krav til drivsystem',
          'En frekvensomformer omformer nettets elektriske energi til en motorforsyning med styrbar frekvens og spenning. En referanse angir ønsket verdi. En startkommando gir beskjed om å kjøre. Motoren overfører moment til lasten, og sensorer kan gi tilbakemelding om prosessen.'),
        activity('Velg tiltak for tre prosesser', 'application',
          ['Velg pumpe, bånd og løfteverk etter tur. Velg tiltak og les hvorfor det passer eller trenger videre vurdering.'],
          'Hva er forskjellen på å regulere hastigheten og å gjøre starten mykere?',
          'Noter ett krav fra hver prosess som endrer valg av styring.',
          'Hvorfor krever et løfteverk mer enn en omformer som kan endre turtall?'),
        prose('Valget avhenger av lasten',
          'På en vifte eller sentrifugalpumpe kan endring av turtall tilpasse luftmengde eller vannmengde. På et transportbånd blir en rolig rampestart ofte viktig fordi lasten kan skli ved et rykk. Et løfteverk kan ha en last som driver motoren under senking, så bremsing og sikkerhet krever særskilt vurdering.',
          'Direktestart gir normalt full nettfrekvens etter start. En mykstarter reduserer belastningen under start og eventuelt stopp. Når prosessen krever løpende endring av hastighet, kan en frekvensomformer gi styrbar frekvens under drift. Valg av løsning tar også hensyn til driftstid, vedlikehold og kostnader.'),
        task('Arbeidsoppdrag · to linjer i samme hall',
          ['Foreslå en løsning for en vifte med skiftende luftbehov og for et bånd med fast driftshastighet og sårbare varer.', 'Tegn energiveien og vis hvor kommando og tilbakemelding hører hjemme. Oppgi én opplysning du må innhente før du velger utstyr.'],
          'Begrunn valget for begge linjene. Ha med ett krav som må funksjonstestes.'),
        check('Sjekk begrunnelsen', 'Viften krever en måte å endre leveransen under drift. Båndet kan ha mest nytte av myk start hvis hastigheten skal være fast. Flere løsninger kan passe når prosesskrav og last er dokumentert.'),
      ],
      sources: [purpose, udir],
    }, [
      choice('Hva angir referansen i et motordrivsystem?', ['Ønsket prosess- eller motorverdi.', 'Om motorvernet har løst ut.', 'Om PE er sammenhengende.'], 0, 'Referansen er målet styringen forsøker å følge.', 'Endre bestillingen mens motoren fortsatt står stille. Hvilken verdi kan endres før akselen begynner å rotere?'),
    ], [
      choice('Hvilket behov gir en god begrunnelse for styrbar frekvens under drift?', ['Konstant driftshastighet hver dag.', 'Luftmengden skal kunne endres mens viften går.', 'Motoren trenger en beskyttelsesleder.'], 1, 'Styrbar frekvens kan tilpasse turtallet til prosessbehovet.', 'Tenk på en prosess som varierer over tid.'),
      choice('Hva bør avklares ved senking av last i et løfteverk?', ['Bare nettfrekvensen.', 'Bare antall displaytegn.', 'Moment, brems og hva som skjer med energien fra lasten.'], 2, 'Lasten kan levere energi tilbake til drivsystemet.', 'Spør hvilken vei energien går under senking.'),
      choice('Hva er en nyttig funksjonstest for skånsom båndstart?', ['Observer om varene ligger stabilt gjennom rampen.', 'Les kun referansen før start.', 'Kontroller at alle signaler er analoge.'], 0, 'Testen undersøker prosesskravet under selve starten.', 'Se etter en observasjon som sier noe om lasten.'),
    ]),

    chapter({
      number: 4, title: 'Kapittel 4 – U/f, moment og effekt', shortTitle: 'U/f og moment',
      objectives: ['Forklar hvorfor spenningen vanligvis reduseres når frekvensen går ned.', 'Beregn akseleffekt med kjent moment og turtall.'],
      introduction: 'Et bånd skal gå saktere under kontroll av varer. Motoren må fremdeles klare lasten. Hva må omformeren gjøre med spenningen, og hvor mye mekanisk effekt leverer motoren?',
      blocks: [
        prose('Spenningsforhold og felt',
          'U er spenning i volt (V) og f er frekvens i hertz (Hz). Ved enkel U/f-styring økes spenningen omtrent i takt med frekvensen opp mot motorens grunnfrekvens. Det bidrar til å holde magnetfeltet omtrent konstant. Ved lav frekvens påvirker viklingenes spenningsfall feltet, og virkelig styring kan ha kompensasjon.'),
        activity('Utforsk U/f-kurven', 'profile',
          ['Prøv 25, 50 og 60 Hz ved samme antatte moment. Finn hvor spenningskurven blir flat.', 'Sett frekvensen til 0 og undersøk både effekt og forholdet U/f.'],
          'Hvorfor kan forholdet U/f synke over 50 Hz selv om spenningen fortsatt er 400 V?',
          'Noter U, U/f og P ved 25 og 50 Hz.',
          'Hva betyr det at momentet er antatt i effektregnestykket?'),
        prose('Arbeidsområder og symboler',
          'Modellen bruker U = min(8 × f, 400 V) for en øvingsmotor merket 400 V ved 50 Hz. Faktoren 8 angis i V/Hz. Over grunnfrekvensen er spenningen begrenset. Når U/f synker, blir feltet svakere og tilgjengelig moment normalt mindre. Drift over merkefrekvens må avklares mot motor, last og produsent.',
          'Moment M måles i newtonmeter (Nm). Vinkelhastighet ω = 2π × n / 60 måles i radianer per sekund (rad/s), der n er akselturtall i o/min. Akseleffekt P = M × ω måles i watt (W). Del på 1 000 for kW. Dette gir mekanisk effekt på akselen. Elektrisk effekt inn må også dekke tap.'),
        task('Arbeidsoppdrag · langsom kontrollmodus',
          ['Bruk 25 Hz, fire poler og 4 % sakking. Finn først akselturtallet. Regn deretter ut effekt ved 15 Nm og 30 Nm.', 'Sammenlign resultatene i modellen. Beskriv hva du mangler for å avgjøre om motoren kan levere det høyeste momentet over tid.'],
          'Rapporter turtall, effekt og hvilken opplysning du vil hente fra motor- eller omformerdokumentasjonen.'),
        check('Etterkontroll', 'Akselen går med 720 o/min. Ved 15 Nm er effekten omtrent 1,13 kW. Ved 30 Nm blir den omtrent 2,26 kW. Kjøling, strømgrense og tillatt moment ved aktuell hastighet må vurderes.'),
      ],
      sources: [regulation, setup],
    }, [
      number('Grunnfrekvens = 50 Hz\nSpenning ved grunnfrekvens = 400 V\nFrekvens f = 20 Hz\n\nBeregn spenningen ved lineær U/f.', 160, 'V', '400 / 50 × 20 = 160 V.', 'Finn hvor mange volt spenningen øker for hver hertz.', 'U = (400 V / 50 Hz) × f', [['U', 'Spenning i volt.'], ['f', 'Frekvens i hertz.']]),
    ], [
      choice('Hva skjer i modellen over grunnfrekvensen?', ['U/f øker uten grense.', 'Spenningen flater ut og U/f synker.', 'Spenningen går til null.'], 1, 'Spenningsgrensen nås før frekvensgrensen i modellen.', 'Les begge aksene i den flate delen av kurven.'),
      choice('Hva skjer med akseleffekten når akselturtallet dobles ved samme moment?', ['Den dobles.', 'Den halveres.', 'Den holder seg uendret.'], 0, 'P = M × ω. Ved fast M følger P vinkelhastigheten.', 'Hvilken faktor endres i produktet?'),
      number('Akselmoment M = 10 Nm\nAkselturtall n = 600 o/min\n\nBeregn akseleffekt i watt. Rund av til to desimaler.', 628.32, 'W', '10 × 2π × 600 / 60 ≈ 628,32 W.', 'Regn om turtallet til vinkelhastighet før du ganger med momentet.', 'P = M × 2π × n / 60', [['M', 'Akselmoment i newtonmeter.'], ['n', 'Akselturtall i o/min.'], ['P', 'Akseleffekt i watt.']]),
    ]),

    chapter({
      number: 5, title: 'Kapittel 5 – Elektrisk tilkobling og EMC', shortTitle: 'Tilkobling og EMC',
      objectives: ['Skill nett, motorutgang, PE og signalveier i et funksjonsskjema.', 'Vurder to tiltak som reduserer risiko for elektrisk støy.'],
      introduction: 'En omformer starter et transportbånd, og en analog nivåverdi hopper samtidig. Teknikeren må skille en mulig støyvei fra en endring i selve prosessen.',
      blocks: [
        safeReview,
        prose('Fire funksjoner i skjemaet',
          'Nett → omformer → motor viser energiveien. Styring → styreinnganger viser kommando og referanse. PE er beskyttelseslederen og inngår i beskyttelsen ved feil. Kabelskjerm og riktig føring brukes for elektromagnetisk kompatibilitet (EMC). Signalkretsens referansepunkt inngår i selve signalmålingen.',
          'I Omrons manual er R/L1, S/L2 og T/L3 spenningsinngangene på trefasevariantene, mens U/T1, V/T2 og W/T3 er motorutgangene. Manualen viser egne inngangsmerker for enfasevariantene. Start med å identifisere merkedata og nettform, og finn verifisert skjema, prosjektert jording, vern og kabelkrav før fysisk arbeid.'),
        activity('Undersøk mulige støyveier', 'emc',
          ['Sammenlign parallell og adskilt føring. Endre deretter skjermens høyfrekvente forbindelse.'],
          'Hva forventer du hvis skjermen er god, men motorkabel og signalkabel ligger parallelt?',
          'Noter hvilket problem som er igjen når du endrer bare én faktor.',
          'Hvorfor må PE være ivaretatt uansett hvor godt skjermen reduserer støy?'),
        prose('Hvor støyen kommer fra',
          'Ved pulsbreddemodulering (PWM) endres spenningen raskt. Dette kan koble forstyrrelser via elektriske og magnetiske felt eller gjennom felles forbindelser. Avstand mellom kabelveier, sammenhengende skjerming og riktig forbindelse mot kapsling kan redusere denne koblingen. Følg utstyrsmanualen for blant annet filter, skjermterminering og tillatt kabellengde.',
          'Uventede måleverdier kan også komme av feil skalering, dårlig forbindelse eller at prosessen faktisk endrer seg. En systematisk kontroll skiller disse mulighetene.'),
        task('Arbeidsoppdrag · urolig signal ved oppstart',
          ['Tegn kraftvei, motor, PE, styresignal og skjerm på et funksjonsskjema.', 'Finn to mulige støyveier og foreslå én kontroll for å skille signalstøy fra reell nivåendring.'],
          'Beskriv hvordan du dokumenterer før og etter et godkjent tiltak ved samme driftsforhold.'),
      ],
      sources: [wiring, safetySource, fse, udir],
    }, [
      choice('Hvilken del forbinder omformer og motor i energiveien?', ['Utgangens motorkabel.', 'Det analoge settpunktet.', 'Kommunikasjonen til HMI.'], 0, 'Effekten til motoren går gjennom omformerens motorutgang.', 'Følg energien gjennom funksjonsskjemaet. Hvilken forbindelse må føre strømmen som skaper moment i motoren?'),
    ], [
      choice('Hvilket tiltak retter seg mot feltkobling fra motorkabel?', ['Øke tidsgrensen i mestringstesten.', 'Vurdere adskilte kabelveier etter manualen.', 'Velge høyere analog skalering.'], 1, 'Avstand kan redusere kobling mellom kabelveiene.', 'Se hvor kraft- og signalveiene ligger.'),
      choice('Hva er funksjonen til PE?', ['Beskyttelse ved elektrisk feil etter prosjektert løsning.', 'Innlesing av frekvensreferanse.', 'Innstilling av rampetiden.'], 0, 'PE er en del av beskyttelsestiltaket for utstyret.', 'Skill beskyttelsesleder, signalreferanse og skjerm.'),
      choice('Hvordan undersøker du effekten av et EMC-tiltak?', ['Sammenlign to helt ulike hastigheter og laster.', 'Les kun typen motorkabel.', 'Reproduser samme driftsforhold og dokumenter signalet før og etter.'], 2, 'Like driftsforhold gjør sammenligningen etterprøvbar.', 'Endre én vesentlig faktor om gangen.'),
    ]),

    chapter({
      number: 6, title: 'Kapittel 6 – Motordata og idriftsettelse', shortTitle: 'Merkeskilt',
      objectives: ['Les sammenhengen mellom merkespenning, kobling, strøm og frekvens.', 'Bruk et kontrollgrunnlag før funksjonsprøving.'],
      introduction: 'En ny motor er satt inn på et øvingsbånd. Før oppstart må motorens data, omformerens referanse og arbeidsordren stemme overens.',
      blocks: [
        safeReview,
        prose('Eksempel på merkeskilt',
          'Konstruert øvingsskilt for én trefasemotor: 230 V Δ / 400 V Y, 5,4 A / 3,1 A, 50 Hz og merketurtall 1 430 o/min. Δ betyr trekant og Y betyr stjerne. Spenning og strøm må leses fra samme linje. I øvingssaken er omformerens motortilpasning dokumentert for 400 V mellom fasene.'),
        activity('Kontroller det virtuelle merkeskiltet', 'nameplate',
          ['Velg merkeskiltlinje for 400 V og riktig grunnfrekvens. Prøv to og fire poler ved 50 Hz.'],
          'Hvilken linje på skiltet viser riktig kombinasjon for øvingsanlegget?',
          'Noter strøm, merkefrekvens og feltets turtall.',
          'Hvorfor er merketurtallet på skiltet litt lavere enn feltets verdi?'),
        prose('Før og under funksjonsprøven',
          'Et merkeskilt samler data for et definert driftspunkt. Omformeren trenger relevante motordata for å styre og beskytte. For MX2-familien i I570-E2-02F omtaler manualen A003 for grunnfrekvens, A082 for spenningen ved automatisk spenningsregulering (AVR), b012 for strømnivået i det elektroniske termiske motorvernet og H004 for poltall. Kapittel 7 dekker en egen, avgrenset paneløvelse.',
          'Forbered prøven ved å sjekke dokumentasjon, sikkerhetsfunksjoner, kommandokilde, referanse, eventuelle grenser, ramper og forventet rotasjonsretning. Avklar akseptkriteriene med lærer før fysisk test. Dokumenter innstillinger, observasjoner og avvik, og stans prøven hvis forventet og faktisk respons skiller lag.'),
        task('Arbeidsoppdrag · overlevering til lærer',
          ['Lag en kort parameterliste med verdi, enhet og kilde for øvingsmotoren.', 'Beskriv hvilke kontroller som gir bevis for riktig kommandokilde, rampetid og retning før eventuell belastet prøve.'],
          'Formuler et kriterium som gir «godkjent», og et avvik som gjør at du må avbryte.'),
      ],
      sources: [setup, safetySource, udir],
    }, [
      choice('Hvilken merkestrøm hører til 400 V Y på øvingsskiltet?', ['5,4 A.', '3,1 A.', '50 A.'], 1, 'På øvingsskiltet står 3,1 A sammen med 400 V Y.', 'Finn 400 V og koblingstegnet på skiltet. Les strømmen i samme posisjon i verdiparet, med enheten A.'),
    ], [
      choice('Hvilket poltall passer normalt med 1 430 o/min ved 50 Hz?', ['Fire poler.', 'To poler.', 'Seks poler.'], 0, 'Fire poler gir 1 500 o/min synkront. Rotoren går litt saktere.', 'Bruk 120 × frekvens / poltall og husk sakking.'),
      choice('Hva bør loggen inneholde etter en funksjonsprøve?', ['Bare sluttverdien.', 'Innstillinger, forventet og observert respons samt avvik.', 'Bare motorens navn.'], 1, 'Det gjør prøven etterprøvbar for en annen tekniker.', 'Hvilke opplysninger trenger en kollega for å gjenta prøven?'),
      choice('Hvilket dokument oppgir den aktuelle parameterkoden?', ['En generell motorformel.', 'Et skjermbilde fra en annen modell.', 'Produsentens manual for riktig omformer og variant.'], 2, 'Koder og funksjoner kan variere mellom produkter og utgaver.', 'Finn dokumentasjon som gjelder det konkrete apparatet.'),
    ]),

    chapter({
      number: 8, title: 'Kapittel 8 – PLS, analoge signaler og ramper', shortTitle: 'PLS og signaler',
      objectives: ['Skill mellom startkommando, referanse, utgangsfrekvens og motorturtall.', 'Skaler 0–10 V og 4–20 mA og forklar hva en rampe gjør.'],
      introduction: 'PLS-en sender start og en analog referanse til en pumpeomformer. Teknikeren må vite hvor i kjeden et avvik oppstår når pumpen går saktere enn forventet.',
      blocks: [
        prose('Signalvei og separate roller',
          'En programmerbar logisk styring (PLS) kan sende 0 eller 1 fra en digital utgang for start. Et analogt signal representerer en ønsket verdi innenfor et område. Omformeren må være konfigurert for riktige kilder. Status og faktisk frekvens kan brukes til diagnostikk. Øvingsmodellen er uavhengig av fabrikat.'),
        activity('Kjør PLS, omformer og motor sammen', 'system',
          ['Sett strømmen til 12 mA. Les referanse og faktisk frekvens før start.', 'Gi digital start og gå fram ett sekund om gangen. Prøv også 5 V med spenningsinngang.', 'Velg strøminngang og senk signalet under 4 mA under drift. Se hvordan den fiktive styringen reagerer.'],
          'Vil motoren rotere når referansen er 25 Hz og START er av?',
          'Noter referanse og utgang etter ett, to og tre sekunder med 5 s akselerasjon.',
          'Hvorfor tolker modellen 0 V som gyldig null, mens 0 mA på 4–20 mA gir avvik?'),
        prose('Lineær skalering',
          'Andel x = (målt signal − signalets nedre grense) / signalspenn. x er uten enhet. U er målt spenning i volt (V), I er målt strøm i milliampere (mA) og f_ref er ønsket frekvens i hertz (Hz). Ved 0–10 V er x = U / (10 V). Ved 4–20 mA er x = (I − 4 mA) / 16 mA. For utgangsområdet 0–50 Hz gir dette f_ref = x × 50 Hz.',
          '4 mA er et levende nullpunkt og tilsvarer 0 Hz i eksempelet. Et signal utenfor 4–20 mA sperrer start i øvingen. Virkelig diagnostikk og reaksjon bestemmes av transmitter, inngang, PLS-program og kravene i anlegget. Ved 0–10 V kan null volt være en gyldig referanse.'),
        prose('Tidsforløp og måling',
          'En lineær rampe på 5 s over 0–50 Hz endrer utgangen med 10 Hz/s. Til 25 Hz tar det 2,5 s. Med tidssteg på 1 s ser du 10, 20 og deretter 25 Hz. Ved stopp tar en egen deselerasjonsrampe over. Overgangstid avhenger av hvor stor frekvensendring som gjenstår.',
          'For MX2 I570-E2-02F viser d130 og d131 de interne inngangsverdiene for henholdsvis spenningsinngang O og strøminngang OI. De vises som digitale tall fra 0 til 1 023. Bruk manualen til å tolke verdiene og kontrollere oppsettet.'),
        task('Arbeidsoppdrag · sammenlign to givere',
          ['Finn referansen ved 8 mA og den tilsvarende spenningen i området 0–10 V.', 'Kjør modellen med begge signaler. Skriv en gjenopprettingsregel for signalavvik der motoren krever ny start.'],
          'Legg ved to beregninger, ett eksempel på tid til referansen og begrunnelse for startregelen.'),
        check('Etterkontroll', '8 mA gir (8 − 4) / 16 = 0,25. Det svarer til 12,5 Hz og 2,5 V. Med 5 s rampe tar økningen 12,5 / 50 × 5 s = 1,25 s.'),
      ],
      sources: [signals, udir],
    }, [
      number('Strømsignal I = 16 mA\nSignalområdet er 4–20 mA\nFrekvensområdet er 0–50 Hz\n\nBeregn referansen.', 37.5, 'Hz', 'Andelen er 12 / 16 = 0,75. Referansen er 37,5 Hz.', 'Trekk fra signalets nedre grense før du deler på spennet.', 'f_ref = (I − 4 mA) / 16 mA × 50 Hz', [['I', 'Målt strøm i milliampere.'], ['f_ref', 'Frekvensreferanse i hertz.']]),
    ], [
      number('Spenningssignal U = 2,5 V\nSignalområdet er 0–10 V\nFrekvensområdet er 0–50 Hz\n\nBeregn referansen.', 12.5, 'Hz', '2,5 / 10 × 50 = 12,5 Hz.', 'Finn andelen av spenningsområdet.', 'f_ref = U / (10 V) × 50 Hz', [['U', 'Inngangsspenningen i volt.']]),
      choice('Hva angir 4 mA i den lineære 4–20 mA-øvingen?', ['Signalavvik under gyldig område.', 'Halv referanse.', 'Gyldig minimum.'], 2, '4 mA er signalets levende nullpunkt.', 'Se på den nedre grensen i signalområdet.'),
      choice('Hvorfor kan omformerens utgang ligge under referansen rett etter start?', ['Utgangen følger akselerasjonsrampen.', 'Motorens poltall har endret den digitale starten.', 'Referansen viser alltid faktisk turtall.'], 0, 'Under rampen endres utgangen gradvis mot referansen.', 'Skill settpunkt fra respons over tid.'),
    ]),

    chapter({
      number: 9, title: 'Kapittel 9 – Last og energibruk', shortTitle: 'Last og energi',
      objectives: ['Skill mellom effekt og energibruk.', 'Sammenlign to lastmodeller og begrunn en måleplan for energieffektivisering.'],
      introduction: 'En vifte går ofte med lav leveranse. Driftslederen vil vite om lavere turtall kan spare energi uten å svekke ventilasjonen.',
      blocks: [
        prose('Mål samme nytte',
          'Krav til luft- eller vannmengde, trykk og driftstid avgjør hvilken løsning som fungerer. Begynn med et definert behov og en målt referanse. kW beskriver effekt. kWh beskriver energibruk over tid.'),
        activity('Sammenlign en vifte og et bånd', 'energy',
          ['Prøv 80 % turtall i åtte timer for begge lasttypene. Sammenlign med full drift.', 'Endre driftstiden uten å endre turtall.'],
          'Hvilken lastmodell gir størst nedgang i effekt ved 80 % turtall?',
          'Noter både kW og kWh for hver lasttype.',
          'Hvorfor kan samme tiltak gi forskjellige resultater på to anlegg?'),
        prose('Formler og forutsetninger',
          'I en forenklet vifte med samme geometri og tilsvarende driftspunkt er akseleffekten proporsjonal med r³, der r er forholdet mellom valgt og fullt turtall. Med fast lastmoment er akseleffekten i stedet proporsjonal med r. Den faktiske prosesskurven, motstand og nyttig leveranse påvirker om sammenligningen er gyldig.',
          'I modellen er akseleffekten 4,5 kW ved full fart og samlet virkningsgrad η = 0,90. Elektrisk effekt inn er P_inn = P_aksel / η. E = P_inn × t gir kWh når P_inn er i kW og t i timer. Virkningsgraden varierer i reell drift. Ved 80 % fart bruker viftemodellen 5 × 0,8³ = 2,56 kW, altså 20,48 kWh på åtte timer.'),
        task('Arbeidsoppdrag · energi per levert enhet',
          ['Foreslå en måleplan for samme nyttige luftleveranse før og etter et tiltak. Ta med driftstid, energimåling og prosessmåling.', 'Sammenlign 20,48 kWh med referansen på 40 kWh. Vurder hvorfor dette tallet alene ikke dokumenterer en besparelse på den virkelige viften.'],
          'Skriv hvilke data du vil samle og hva som må være likt i sammenligningen.'),
      ],
      sources: [energySource, principles, udir],
    }, [
      number('Elektrisk effekt P_inn = 2 kW\nDriftstid t = 6 timer\n\nBeregn energibruk.', 12, 'kWh', '2 kW × 6 timer = 12 kWh.', 'Sjekk at effekten er i kW og tiden i timer. Kombiner dem slik at enheten for energi blir kWh.', 'E = P_inn × t', [['E', 'Energi i kilowattimer.'], ['P_inn', 'Elektrisk effekt i kilowatt.'], ['t', 'Driftstid i timer.']]),
    ], [
      choice('Hva må fortsatt være oppfylt når du senker vifteturtallet?', ['Akseptabel leveranse av luftmengde og trykk.', 'Samme strøm på alle hastigheter.', 'Spenning over motorens merkedata.'], 0, 'Tiltaket må fortsatt dekke nyttig leveranse.', 'Sammenlign anleggets leverte nytte.'),
      number('Inntatt effekt P_inn = 2,56 kW\nDriftstid t = 8 timer\n\nBeregn energibruk.', 20.48, 'kWh', '2,56 × 8 = 20,48 kWh.', 'Multipliser effekt i kW med timer.', 'E = P_inn × t', [['E', 'Energi i kilowattimer.'], ['t', 'Driftstid i timer.']]),
      choice('Hvorfor må vi måle på det virkelige anlegget?', ['Fordi kWh og kW alltid er samme verdi.', 'Fordi driftspunkt, tap og virkningsgrad kan variere.', 'Fordi turtall ikke kan måles.'], 1, 'Modellen bruker idealiserte forhold og fast virkningsgrad.', 'Sammenlign modellantakelsene med faktiske måledata.'),
    ]),

    chapter({
      number: 10, title: 'Kapittel 10 – Sikkerhet ved motordrift', shortTitle: 'Sikkerhet',
      objectives: ['Skill mellom driftsstopp, STO og elektrisk sikkerhet.', 'Identifiser lagret energi og mulig uventet bevegelse.'],
      introduction: 'Båndet står stille og panelet viser 0 Hz. En kollega spør om det er trygt å åpne utstyret. Frekvensvisningen alene kan ikke besvare spørsmålet.',
      blocks: [
        safety('Aktiviteten gjelder kun vurdering i simulator. Fysisk arbeid krever skolens sikre arbeidsmåte, dokumentasjonen for apparatet og ansvarlig lærer. Elektriske og mekaniske energikilder må behandles i risikovurderingen.'),
        activity('Vurder tre stopp- og energitilstander', 'safety',
          ['Velg driftsstopp, STO og isolert forsyning. Prøv valget «kontrollert» mens du står i driftsstopp.', 'Se hva som fortsatt må avklares ved isolert forsyning.'],
          'Hvorfor er en motor som står stille et utilstrekkelig bevis på spenningsløs tilstand?',
          'Sammenlign hva hvert av de tre valgene faktisk forteller.',
          'Forklar forskjellen mellom å hindre moment og å isolere elektrisk energi.'),
        prose('Funksjon og mulig restenergi',
          'Driftsstopp er en kommando i styresystemet. STO betyr Safe Torque Off, sikker utkobling av moment. Funksjonen hindrer motoren i å utvikle moment når den er riktig integrert. Lasten kan fremdeles rulle eller bevege seg, og elektrisk forsyning kan fremdeles være til stede. Sikker elektrisk frakobling og verifisering følger en egen godkjent arbeidsmåte.',
          'En DC-mellomkrets kan holde på elektrisk energi etter frakobling. En hevet last, trykk, roterende deler og eventuelle andre forsyninger er eksempler på andre energikilder. Instruksjonen for den konkrete omformeren og anlegget angir kravene, sammen med skolens rutiner.'),
        task('Arbeidsoppdrag · vurder før kontroll',
          ['Bruk et funksjonsskjema og identifiser elektrisk og mekanisk energi i båndet.', 'Lag et kort risikonotat der det fremgår hvem som godkjenner arbeid og hvordan du etterprøver status i godkjent oppsett.'],
          'Forklar hva som må avklares før fysisk arbeid, og hva du kan kontrollere på skjermen i simulatoren.'),
      ],
      sources: [safetySource, source('Sikkerhetsfunksjon', 'vedlegg E, s. 379–384', 379), fse, udir],
    }, [
      choice('Hva viser 0 Hz på panelet?', ['At PE kan frakobles.', 'En driftsverdi for utgangen.', 'At mellomkretsen er spenningsløs.'], 1, 'Displayet gir en driftsverdi. Spenningstilstand må verifiseres etter gjeldende rutine.', 'Les enheten Hz. Kan denne verdien alene fortelle om det er spenning i mellomkretsen?'),
    ], [
      choice('Hva er STO beregnet for?', ['Å hindre at motoren utvikler moment som del av en sikkerhetsfunksjon.', 'Å lade ut alle kondensatorer.', 'Å velge en analog inngang.'], 0, 'STO retter seg mot moment. Elektrisk isolasjon er en egen vurdering.', 'Hva står momentfunksjonen til motoren for?'),
      choice('Hvor kan energi fortsatt være lagret etter frakobling?', ['Bare i PLS-programmet.', 'I en kondensator og en hevet last.', 'Bare i displayteksten.'], 1, 'Vurder elektrisk og mekanisk lagret energi.', 'Se etter noe som holder spenning eller kan bevege seg.'),
      choice('Når kan fysisk elektrisk arbeid vurderes?', ['Straks motoren stanser.', 'Når PROG vises i displayet.', 'Når risikovurdering og verifisering følger skolens godkjente arbeidsmåte.'], 2, 'Fysisk arbeid krever godkjent og etterprøvd tilstand samt ansvarlig oppfølging.', 'Sammenlign prosessstatus med bekreftet sikker tilstand.'),
    ]),

    chapter({
      number: 11, title: 'Kapittel 11 – Systematisk feilsøking', shortTitle: 'Feilsøking',
      objectives: ['Følg en signalkjede med forventede og observerte verdier.', 'Begrunn én hypotese og dokumenter hvorfor du undersøker den først.'],
      introduction: 'Et transportbånd stanser midt i en produksjon. En kollega vil endre flere parametere med en gang. Du trenger observasjoner som peker mot riktig del av anlegget.',
      blocks: [
        safeReview,
        activity('Undersøk tre feilbilder', 'diagnose',
          ['Velg et symptom. Les alle observasjonene fra venstre mot høyre i kjeden før du prøver en hypotese.', 'Bytt scenario. Finn stedet der forventning og avlesning først avviker.'],
          'Kan samme symptom skyldes både signal, kommandokilde og mekanisk last?',
          'Skriv ned første avvik for hvert scenario.',
          'Forklar hvorfor den valgte hypotesen stemmer med observasjonene.'),
        prose('Fra symptom til avgrenset kontroll',
          'Sett sikkerheten først. Beskriv symptomet og forventet respons med enhet. Følg en kjent kanal fra styring, vei og mottak til omformerens utgang og lastens respons. Sammenlign avlesninger på begge sider av samme funksjonsgrense.',
          'Kontroller dataformat, kilde, grense og skalering før du tolker tall. Registrer tidspunkt, driftsvilkår og målepunkt. Vurder instrumentets område, metode og usikkerhet. På MX2 kan status og hendelseslogg gi spor til hva omformeren registrerte. Bruk tabellen i manualen for den konkrete varianten.'),
        task('Arbeidsoppdrag · gi en feilmelding videre',
          ['I en konstruert sak viser PLS 12 mA, omformeren leser 0 mA og utgangen viser 0 Hz. Beskriv den første relevante funksjonsgrensen å undersøke.', 'Foreslå én kontroll i godkjent oppsett og én gjentakelse av prøven etter tiltak. Oppgi hva du vil registrere.'],
          'Skriv en logg med symptom, observasjoner, hypotese, kontroll og kriterium for normal respons.'),
        check('Etterkontroll', 'Første avvik er mellom referanse sendt fra PLS og signal registrert ved omformeren. Dokumenter forventet signal, målepunkt og forutsetninger. Test deretter ved samme kommando og driftsforhold.'),
      ],
      sources: [fault, signals, safetySource, udir],
    }, [
      choice('Hva gjør du når to hypoteser passer samme symptom?', ['Velger den som gir flest parameterendringer.', 'Bytter flere deler med en gang.', 'Velger en kontroll som kan skille hypotesene.'], 2, 'En målrettet observasjon gjør feilen lettere å avgrense.', 'Spør hvilken ny observasjon som kan skille to forklaringer.'),
    ], [
      choice('Hvor bør du først undersøke ved 12 mA fra PLS og 0 mA ved omformeren?', ['Mellom avsender og mottaker.', 'I lastens utveksling.', 'I kapitlets energieksempel.'], 0, 'De to avlesningene avviker i signalkjeden.', 'Finn første sted der referanse og observasjon ikke stemmer.'),
      choice('Hvorfor bør du endre én variabel om gangen?', ['For å sikre at alarmsignaler forsvinner.', 'For å kunne knytte virkningen til et bestemt tiltak.', 'For å unngå dokumentasjon.'], 1, 'Når én faktor endres, blir årsaken enklere å etterprøve.', 'Hvordan vet du hvilket tiltak som gjorde forskjellen?'),
      choice('Hva bør følge med en måleverdi i feilloggen?', ['Bare den mest sannsynlige årsaken.', 'Bare verdien uten enhet.', 'Enhet, målepunkt, driftsvilkår og relevant instrumentnøyaktighet.'], 2, 'Verdien får mening når målebetingelsene er kjent.', 'Tenk på hva teknikeren trenger for å gjenta observasjonen.'),
    ]),

    chapter({
      number: 12, title: 'Kapittel 12 – Helhetlig arbeidsoppdrag', shortTitle: 'Arbeidsoppdrag',
      objectives: ['Planlegg og utfør en simulert funksjonsprøve.', 'Dokumenter skalering, ramper, en feilreaksjon og hva som må avklares i verkstedet.'],
      introduction: 'En avløpsstasjon skal overleveres. Bestilleren vil se hvordan styresignalet blir til motorrespons, og hva som skjer hvis det analoge signalet forsvinner.',
      blocks: [
        safeReview,
        prose('Arbeidsordre og aksept',
          'Denne fiktive stasjonen bruker 4–20 mA for 0–50 Hz. Akselerasjon og deselerasjon skal begge være 5 s for hele frekvensområdet. Ved 12 mA og gyldig start skal omformeren nå 25 Hz. Deretter skal et signal under 4 mA gi signalavvik, fjerne startkommandoen og rampe utgangen til null. Ved gjenvunnet signal må ny start gis.'),
        activity('Virtuell funksjonsprøve med logg', 'system',
          ['Planlegg forventede verdier før du sender start. Still så inn 12 mA og de to rampene.', 'Følg utgangen til 25 Hz. Senk deretter signalet under 4 mA og følg utgangen til 0 Hz.', 'Gå tilbake til 12 mA og kontroller at anlegget står frem til ny start. Bruk loggen og «Kontroller arbeidsordren».'],
          'Hva skal utgangen vise ett sekund etter start og etter tre sekunder?',
          'Noter verdier før start, ved stabil drift, etter avvik og ved gjenvunnet signal.',
          'Hvorfor skal startkommando og analog referanse dokumenteres hver for seg?', { challenge: true }),
        task('Lever en kort overleveringsrapport',
          ['Tegn et funksjonsskjema som viser PLS, analog referanse, omformer, motor og last.', 'Noter forventet og simulert respons med enheter. Legg ved ett begrunnet avvik eller en tydelig godkjent kontroll.', 'Beskriv hvilken ekstra dokumentasjon og praktisk kontroll som trengs på skolens faktiske utstyr.'],
          'Lever en oppsummering en medelev kan bruke til å gjenta prøven.'),
        check('Etterkontroll og overføring', 'Forventet utgang er 10 Hz etter ett sekund og 25 Hz etter tredje tidssteg. Utgangen går til null i tre tidssteg etter avvik fra 25 Hz. En vellykket simulering viser forståelse av kontrollforløpet. Praktisk kompetanse må vises på et godkjent anlegg med lærer.'),
      ],
      sources: [signals, setup, safetySource, udir],
    }, [
      choice('Hva dokumenterer en god funksjonsprøve?', ['Bare at START lyser.', 'Sammenhengen mellom forventet og observert respons under definerte forhold.', 'Bare antall sekunder testen varte.'], 1, 'Prøven knytter en konkret observasjon til et godkjenningskriterium.', 'En medelev skal gjenta prøven. Hva var starttilstanden, hva endret du, og hva måtte skje for at kravet skulle være oppfylt?'),
    ], [
      choice('Hva skal øvingsanlegget gjøre hvis signalet faller under 4 mA under drift?', ['Sperre start og rampe utgangen til null.', 'Øke referansen til 50 Hz.', 'Fortsette under uendrede forhold.'], 0, 'Denne arbeidsordren definerer kontrollert stopp i prosessmodellen.', 'Les den avtalte avviksreaksjonen.'),
      choice('Hva skal skje når 12 mA kommer tilbake etter et avvik?', ['Motoren må starte av seg selv.', 'Utgangen skal settes permanent til 25 Hz.', 'Gyldig referanse kommer tilbake, og start krever egen kommando.'], 2, 'En gyldig verdi gir referanse. Ny start er et selvstendig vilkår i øvingen.', 'Skill gjenopprettet signal fra startordren.'),
      choice('Hva gjenstår før installasjonen kan aksepteres fysisk?', ['Kun en ny mestringstest.', 'Vurdering og dokumentert kontroll av virkelig utstyr og sikkerhetskrav.', 'Ingen kontroll når modellen er bestått.'], 1, 'Simulert respons vurderes opp mot praktiske krav i det godkjente anlegget.', 'Tenk på hvilke forhold som bare finnes på det konkrete utstyret.'),
    ]),
  ];

  return chapters;
}
