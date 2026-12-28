'use strict';

const DriveLessons = (() => {
  const manual = 'https://files.omron.eu/downloads/latest/manual/en/i570_mx2_users_manual_en.pdf';
  const source = (title, reference, page) => ({
    title: 'Omron 3G3MX2 User’s Manual · ' + title,
    reference: 'I570-E2-02F (revisjon 02, 2013), ' + reference,
    url: manual + '#page=' + (page + 26),
  });
  const motorSource = source('Turtall og sakking', '§2-5-7, s. 68 og ordlisten, s. 293', 68);
  const driveSource = source('Energiflyt og effektdel', '§§1-3-2 til 1-3-3, s. 14, ordlisten om Carrier Frequency og PWM', 14);
  const panelSource = source('Frontpanel og betjeningssekvens', '§§2-5 til 2-5-5, s. 58–66, og §3-2, s. 70–71', 58);
  const parameterSource = source('Dokumenterte parametere', '§§3-3-2 og 3-3-4, s. 77, §3-4, s. 89 og §3-5, s. 90–92', 89);
  const safetySource = source('Sikkerhetsadvarsler', 'Safety Precautions, s. xiii–xiv, og §6-4, s. 282', 282);

  const { defineQuestion } = AutoLabQuestions;
  const formula = 'n_s = 120 × f / p';
  const symbols = [
    ['n_s', 'Synkront turtall i omdreininger per minutt.'],
    ['f', 'Elektrisk frekvens i hertz.'],
    ['p', 'Antall magnetpoler.'],
  ];

  const prose = (title, ...paragraphs) => ({ type: 'text', title, paragraphs });
  const check = (title, ...paragraphs) => ({ type: 'text', title, paragraphs, disclosure: true });
  const safety = (...paragraphs) => ({ type: 'safety', paragraphs });
  const choice = (prompt, choices, answer, explanation, hint) => ({ prompt, choices, answer, explanation, hint: { text: hint } });
  const number = (prompt, answer, unit, explanation, text, eq = formula, meanings = symbols) => ({
    prompt, answer, unit, explanation, hint: { text, formula: eq, symbols: meanings },
  });
  const slipSymbols = [
    ['n', 'Beregnet turtall på motorakselen i omdreininger per minutt.'],
    ['n_s', 'Magnetfeltets synkrone turtall i omdreininger per minutt.'],
    ['s', 'Sakking som desimaltall. Del prosenttallet på 100.'],
  ];

  const drivePractice = {
    1: [
      choice("Flasker velter bare når båndet starter. Hvilket forsøk gir mest informasjon om årsaken?", ["Sammenlign to akselerasjonsramper med samme last og slutthastighet.", "Senk slutthastigheten og bytt flasketype samtidig.", "Les av merkefrekvensen etter at båndet har stoppet."], 0,
        "Når bare rampen endres, kan du knytte flaskenes bevegelse til akselerasjonen. Observer også om båndet når ønsket hastighet.",
        "Tenk på når feilen oppstår. Hvilken innstilling påvirker overgangen fra stillstand til drift?"),
      choice("En vifte har referanse 40 Hz. Omformeren viser 40 Hz, men luftmengden er lav. Hva gjenstår å kontrollere?", ["Faktisk luftmengde og luftveiens motstand.", "Om referansen kan skrives med flere desimaler.", "Om den viste frekvensen tilsvarer 40 m³/h."], 0,
        "Frekvensen beskriver den elektriske utgangen. Et tett filter kan redusere luftmengden selv om frekvensen stemmer.",
        "Skriv enheten ved siden av hver verdi. Hvilken måling viser om ventilasjonsbehovet er dekket?"),
    ],
    2: [
      choice("En firepolet motor mates med 25 Hz. Målt akselturtall er 720 o/min. Hvor stor er sakkingen?", ["4 %", "30 %", "96 %"], 0,
        "Feltet roterer med 120 × 25 / 4 = 750 o/min. Forskjellen er 30 o/min, altså 30 / 750 × 100 = 4 %.",
        "Finn feltets turtall først. Del forskjellen mellom felt og aksel på feltets turtall, og regn om til prosent."),
      choice("En asynkronmotor går som motor ved fast frekvens. Belastningen øker litt, og turtallet faller. Hva har skjedd med sakkingen?", ["Den har økt.", "Den har blitt null.", "Den er uendret fordi frekvensen er fast."], 0,
        "Feltet holder samme turtall når frekvens og poltall er uendret. Avstanden ned til akselens turtall har økt.",
        "Tegn én linje for feltets turtall og én for akselen. Hvilken linje flytter seg når lasten øker?"),
    ],
    3: [
      choice("Utgangsfrekvensen endres fra 20 til 40 Hz mens nettet er 50 Hz. Hvilken del lager den nye utgangsfrekvensen?", ["Vekselretteren.", "Likeretteren på nettsiden.", "Kondensatoren alene."], 0,
        "Vekselretterens brytere danner et pulsmønster med ønsket grunnfrekvens fra mellomkretsens likespenning.",
        "Følg energien fra nettet gjennom DC-leddet. Hvilken del bestemmer pulsmønsteret mot motoren?"),
      choice("Omformeren er koblet fra nettet i en modell, men DC-spenningen avtar gradvis. Hva forklarer forløpet?", ["Kondensatorene kan lagre energi.", "Nettfrekvensen synker langsomt til null.", "Utgangsdisplayet holder motoren magnetisert."], 0,
        "Kondensatorene i mellomkretsen kan holde farlig spenning etter frakobling. Følg produsentens krav og godkjent sikkerhetsprosedyre.",
        "Finn komponenten som jevner ut likespenningen ved å ta opp og avgi ladning."),
    ],
    4: [
      choice("En ideell U/f-kurve har 400 V ved 50 Hz. Hvilken spenning passer ved 35 Hz under grensen?", ["280 V", "350 V", "400 V"], 0,
        "Forholdet er 400 V / 50 Hz = 8 V/Hz. Ved 35 Hz gir det 8 × 35 = 280 V.",
        "Finn volt per hertz ved grunnfrekvensen. Kontroller at svaret ligger under spenningstaket."),
      choice("En motor er på spenningsgrensen og frekvensen økes videre. Kan du regne med samme maksimale moment?", ["Nei, feltet svekkes når forholdet U/f faller.", "Ja, momentet er alltid likt ved samme spenning.", "Ja, høyere frekvens gir alltid høyere moment."], 0,
        "Over grunnfrekvensen kan spenningen være begrenset. Lavere magnetisk fluks reduserer tilgjengelig moment ved samme strømgrense.",
        "Skisser U/f med fast teller og økende nevner. Vurder hva det gjør med feltstyrken."),
    ],
    5: [
      choice("En nivåmåling blir urolig bare mens motoren går. Hvilken sammenligning tester mulig kobling fra motorkabelen i simulatoren?", ["Samme drift med to ulike avstander mellom kabelveiene.", "Endret referanse og ny kabelvei samtidig.", "To avlesninger mens motoren står stille."], 0,
        "Uendret drift og ulik avstand gjør det mulig å undersøke påvirkning fra kabelføringen. Et slikt funn må bekreftes i anlegget.",
        "Gjenskap symptomet. Hold lasten og frekvensen like mens du endrer én egenskap ved kabelveien."),
      choice("En tegning viser skjermtilkobling, men mangler dokumentasjon av PE. Hva må avklares?", ["Hvordan beskyttelseslederen er utført og dimensjonert.", "Om skjermsymbolet kan brukes som bevis for alle beskyttelsestiltak.", "Om rampetiden kompenserer for en manglende PE."], 0,
        "Skjermens EMC-funksjon dokumenterer ikke alene en egnet beskyttelsesleder. Kontroller løsning og krav for aktuelt utstyr.",
        "Skill mellom å redusere elektromagnetisk påvirkning og å beskytte ved elektrisk feil."),
    ],
    6: [
      choice("Skiltet viser 230/400 V Δ/Y og 5,4/3,1 A. Hvilket par gjelder i øvingen ved 230 V mellom fasene?", ["Δ og 5,4 A.", "Y og 5,4 A.", "Δ og 3,1 A."], 0,
        "Verdiene foran skråstrekene hører sammen. Ved 230 V i trekant får hver vikling 230 V.",
        "Les spenning, kobling og strøm loddrett som to sett. Ikke bland opplysninger fra ulike sett."),
      choice("Et skilt viser 1 440 o/min ved 50 Hz. Hvordan bør opplysningen brukes?", ["Som akselturtall ved merkedrift.", "Som garantert turtall ved alle laster.", "Som et krav om at feltet roterer med 1 440 o/min."], 0,
        "En firepolet asynkronmotor har 1 500 o/min synkront ved 50 Hz. Akselen kan gå saktere under last.",
        "Skill mellom feltets beregnede turtall og det mekaniske turtallet under oppgitt belastning."),
    ],
    7: [
      choice("Du kan endre frekvens på panelet, men RUN starter ikke motoren i simulatoren. Hva bør du kontrollere?", ["Valgt kommandokilde og øvrige startvilkår.", "Bare antallet desimaler i referansen.", "Om en lengre rampe velger panelet som startkilde."], 0,
        "Frekvensreferanse og startkommando kan komme fra ulike kilder. Undersøk A002 og simulatorens startvilkår.",
        "Å angi hvor fort motoren skal gå og å gi tillatelse til start er to ulike signaler. Hvilket gjelder symptomet?"),
      choice("F004 er endret i paneløvelsen. Hvordan kontrollerer du faktisk retning?", ["Sammenlign valgt retning med d003 under simulert drift.", "Bruk F004 som eneste bevis for bevegelse.", "Les akselerasjonstiden i F002."], 0,
        "F004 angir valgt retning ved panelstyring. d003 viser driftsstatus og kan også vise stillstand.",
        "Finn forskjellen mellom en parameter som angir et ønske og en monitor som viser tilstand."),
    ],
    8: [
      choice("PLS sender 12 mA til en lineær inngang satt til 4–20 mA og 10–50 Hz. Hva blir referansen?", ["30 Hz", "25 Hz", "20 Hz"], 0,
        "12 mA er halvveis i strømområdet. Start ved 10 Hz og legg til halvparten av 40 Hz.",
        "Finn andelen over levende nullpunkt. Legg merke til at også frekvensområdet starter over null."),
      choice("Referansen er 35 Hz og omformeren viser klart signal, men startkommandoen mangler i simulatoren. Hva forventer du fra stillstand?", ["Utgangen blir stående på 0 Hz.", "Motoren starter automatisk ved 35 Hz.", "Referansen dobles til startsignal mottas."], 0,
        "I denne modellen kreves en startkommando i tillegg til klarsignal og referanse. De tre signalene har forskjellige funksjoner.",
        "Lag en liste over ønsket hastighet, tillatelse og ordre. Hvilken av dem ber om bevegelse?"),
    ],
    9: [
      choice("En idealisert vifte følger kubikkloven. Hvor stor del av opprinnelig akseleffekt kreves ved 80 % turtall?", ["51,2 %", "80 %", "64 %"], 0,
        "Effektforholdet blir 0,8 × 0,8 × 0,8 = 0,512. Elektrisk energibruk må måles over tid ved relevant luftleveranse.",
        "Skriv turtallsforholdet som desimaltall og opphøy i tredje potens. Konverter tilbake til prosent."),
      choice("Et bånd bruker 3 kW i 2 timer før endring og 2 kW i 3 timer etterpå. Samme antall varer er levert. Hva skjer med energien per vare?", ["Den er uendret.", "Den synker med en tredel.", "Den øker med halvparten."], 0,
        "Begge seriene bruker 6 kWh. Fordelt på samme antall varer gir det lik energibruk per vare.",
        "Beregn effekt ganger tid for hvert tilfelle før du sammenligner. Kontroller at produksjonsmengden er lik."),
    ],
    10: [
      choice("En simulert motor har aktiv STO mens lasten kan drive akselen. Hvilken fare må fortsatt vurderes?", ["Bevegelse fra tyngde eller annen ytre kraft.", "At STO automatisk holder alle laster mekanisk.", "At STO alltid kobler fra nettspenningen."], 0,
        "STO hindrer momentdannelse fra drivsystemet. En hengende last kan fremdeles bevege seg og kan kreve egne tiltak.",
        "Tegn alle kreftene på lasten. Hvilke av dem er uavhengige av motorens drivmoment?"),
      choice("Displayet slukker etter frakobling. Hvilken dokumentasjon trengs før elektrisk arbeid kan vurderes som sikkert?", ["Bekreftelse av sikker frakobling og kontroll etter godkjent prosedyre.", "Kun et bilde av det mørke displayet.", "Kun tidspunktet da stoppknappen ble trykket."], 0,
        "Et slukket display dokumenterer verken sikring mot innkobling eller spenningsløs tilstand. Lagret energi må også håndteres etter gjeldende prosedyre.",
        "Vurder om et display kan vise tilstanden til alle energikilder, også ved feil i selve displayet."),
    ],
    11: [
      choice("PLS viser 75 % kommando. Omformeren leser 50 % på inngangen. Hvor avgrenser du først?", ["Mellom PLS-utgang og omformerens inngangsskalering.", "I lageret på motorakselen.", "I båndets mekaniske utveksling."], 0,
        "Verdiene spriker før den mekaniske delen. Kontroller signaltype, skalering og faktisk signal i modellen.",
        "Finn første ledd der forventet og observert verdi skiller lag. Begynn ved kilden til kommandoen."),
      choice("Ved feil viser simulatoren normal referanse, normal utgangsfrekvens og normalt akselturtall, men båndet står. Hva er en relevant hypotese?", ["Feil i kraftoverføringen etter motorakselen.", "Manglende startkommando som eneste årsak.", "Feil verdi i frekvensreferansen som eneste årsak."], 0,
        "Akselen roterer. Undersøk sammenhengen mellom aksel, kobling og bånd i modellen. Fysisk kontroll krever sikker arbeidsmåte.",
        "Følg bevegelsen fra motor til last. Hvor er siste bekreftede bevegelse?"),
    ],
    12: [
      choice("Arbeidsordren krever kontrollert stopp ved bortfall av referanse. Hva viser at funksjonen er prøvd?", ["En logg over signalbrudd, respons, stopptid og kriterium.", "Bare normalhastigheten før prøven.", "En liste med alle parameternavn uten observerte verdier."], 0,
        "En etterprøvbar funksjonstest viser utgangspunkt, hendelse og målt resultat opp mot kravet.",
        "Hva trenger neste skift for å kunne sammenligne den observerte stoppen med bestillingen?"),
      choice("Kravet er at gjenvunnet signal alene ikke skal starte båndet. Hvilken sekvens tester dette i simulatoren?", ["Gjenopprett signalet uten ny startordre og observer før en separat start.", "Gi ny start og gjenopprett signalet samtidig.", "Kontroller normal drift uten å simulere brudd."], 0,
        "Ved å skille hendelsene i tid kan du se om signalet alene gir uønsket oppstart. Kontroller deretter tillatt start separat.",
        "Hvis to kommandoer kommer samtidig, hvordan kan du vite hvilken som utløste bevegelsen?"),
    ],
  };

  function chapter(content, practice, questions) {
    const withMetadata = (rows, kind) => rows.map((row, index) => defineQuestion({
      id: 'frekvens:' + content.number + ':' + kind + ':' + (index + 1),
      topic: content.title, level: 'grunnnivå', source: content.sources[0], ...row,
    }));
    return { ...content, practice: withMetadata(practice.concat(drivePractice[content.number]), 'oving'), questions: withMetadata(questions, 'test') };
  }

  const motor = chapter({
    number: 2,
    title: 'Kapittel 2 – Motorlære',
    objectives: [
      'Forklar hvorfor frekvens og poltall bestemmer magnetfeltets turtall.',
      'Beregn synkront turtall og rotorturtall ved oppgitt sakking.',
      'Sammenlign en beregnet verdi med det en turtallsmåler ville vist på en motor under last.',
    ],
    introduction: 'Et transportbånd skal gå saktere når varer skal sorteres. Omformeren kan senke motorens frekvens. For å anslå hvor fort båndet går, må du skille mellom hvor raskt magnetfeltet roterer og hva akselen faktisk gjør.',
    blocks: [
      prose('Slik oppstår et roterende felt',
        'Statoren er den delen av motoren som står stille. Trefasestrømmene når toppene sine til ulike tider og går gjennom viklinger som ligger forskjøvet i rommet. Sammen danner de et magnetfelt som roterer. Rotoren er den bevegelige delen som sitter på akselen.',
        'Frekvens f måles i hertz (Hz). En frekvens på 50 Hz betyr 50 elektriske perioder per sekund. Med to poler gir én elektrisk periode én mekanisk runde for feltet. Fire poler betyr to polpar og to perioder per feltomdreining. Flere poler gir dermed lavere feltturtall ved samme frekvens. Poltallet følger viklingen i den aktuelle motoren. I modellen lar vi valget representere sammenligning av motorer.'),
      prose('Synkront turtall og sakking',
        'Synkront turtall n_s er magnetfeltets turtall, i omdreininger per minutt (o/min). Ett minutt har 60 sekunder og antall polpar er p / 2. Dermed er n_s = 60 × f / (p / 2) = 120 × f / p.',
        'Når statorfeltet passerer rotorlederne, induseres strøm i rotoren. Samspillet mellom rotorstrømmen og feltet gir dreiemoment. Hvis rotoren gikk nøyaktig like fort som feltet i denne idealiserte modellen, ville feltet stå stille sett fra rotoren, og induksjonen som skaper moment ville forsvinne.',
        'Sakking er differansen mellom feltturtall og rotorturtall, relativt til feltturtallet. Når n_s er større enn null, er s = (n_s − n) / n_s. For å gå fra prosent til desimaltall deler du på 100. Da kan rotorturtallet beregnes som n = n_s × (1 − s). Ved økt mekanisk last øker sakkingen normalt i motorens vanlige arbeidsområde.'),
      prose('Gjennomregnet eksempel',
        'En firepolet motor får 50 Hz. Magnetfeltet roterer med n_s = 120 × 50 / 4 = 1 500 o/min. Med 4 % sakking er s = 0,04, og akselen går med n = 1 500 × 0,96 = 1 440 o/min. Differansen er 60 o/min.',
        'Hvis du halverer frekvensen til 25 Hz og holder samme sakking i øvingen, blir turtallene 750 og 720 o/min. I verkstedet kan sakkingen endres med lasten. Du trenger en egnet turtallsmåling for å vite akselens turtall.'),
      safety('Bruk den virtuelle modellen til å prøve ytterpunkter. På et fysisk anlegg kan akselen eller lasten bevege seg når omformeren får en startkommando. Praktisk måling krever avtalt arbeidsmåte, vern rundt bevegelige deler og oppfølging av lærer.'),
      {
        type: 'activity', title: 'Motorlaboratorium', activity: 'motor', mode: 'guided',
        instructions: [
          'Start med 50 Hz, 4 poler og 4 % sakking. Kontroller de to turtallene mot eksemplet.',
          'Endre bare frekvensen til 25 Hz. Gå deretter tilbake til 50 Hz og velg 8 poler. Sammenlign resultatene.',
          'Velg 4 poler og 50 Hz igjen. Endre sakkingen fra 4 til 8 %. Se hvilken avlesning som står stille.',
        ],
        prompts: {
          predict: 'Hvilket turtall vil endre seg når bare sakkingen øker?',
          observe: 'Noter felt- og rotorturtall ved 4 % og 8 % sakking.',
          explain: 'Hvorfor endrer økt sakking akselturtallet selv om frekvensen er uendret?',
        },
      },
      {
        type: 'task', title: 'Arbeidsoppdrag · innstilling av transportbånd',
        instructions: [
          'Øvingsdata: En firepolet motor ved 3 % sakking skal gi omtrent 1 164 o/min på akselen.',
          'Beregn først hvilket feltturtall du trenger, og hvilken frekvens det svarer til. Kontroller deretter innstillingen i motorlaboratoriet.',
          'Kontroller innstillingen igjen med 6 % sakking uten å endre frekvens. Beskriv hvordan du ville sjekket akselturtallet i et godkjent verkstedoppsett.',
        ],
        prompts: { apply: 'Skriv valgt frekvens, begge rotorturtall og hvorfor én frekvensinnstilling kan gi to ulike akselturtall.' },
      },
      check('Etterkontroll og modellens grenser',
        'Ved 3 % sakking er feltturtallet 1 164 / 0,97 = 1 200 o/min. Med fire poler svarer dette til 40 Hz. Ved 6 % sakking gir samme frekvens 1 200 × 0,94 = 1 128 o/min.',
        'Sakking velges direkte i modellen. Modellen beregner ikke moment, strøm, varme, regulering eller oppstart. Ved 0 Hz viser vi stillstand i modellen. Prosentvis sakking kan ikke beregnes fra målte turtall med n_s = 0 fordi det ville krevd å dele på null. Ved 0 % gir modellen like turtall, som er et teoretisk grensepunkt for induksjonsmotoren.'),
    ],
    sources: [motorSource, safetySource],
  }, [
    number('Frekvens f = 40 Hz\nAntall poler p = 6\n\nBeregn synkront turtall n_s.', 800, 'o/min',
      '120 × 40 / 6 = 800 o/min.', 'Sett inn frekvens og antall poler. I dette uttrykket er p antall poler.'),
    number('Synkront turtall n_s = 1 500 o/min\nSakking = 5 %\n\nBeregn akselturtall n.', 1425, 'o/min',
      '5 % = 0,05. Dermed blir turtallet 1 500 × 0,95 = 1 425 o/min.',
      'Trekk den relative sakkingen fra 1 før du ganger med feltturtallet.', 'n = n_s × (1 − s)', slipSymbols),
    choice('Hva skjer når poltallet går fra 4 til 8 ved samme frekvens?',
      ['Feltturtallet halveres.', 'Feltturtallet dobles.', 'Bare sakkingen endres.'], 0,
      'Poltallet står i nevneren. Med dobbelt så mange poler tar feltet dobbelt så mange elektriske perioder per runde.',
      'Sammenlign antall elektriske perioder feltet trenger for én runde.'),
  ], [
    number('Frekvens f = 50 Hz\nAntall poler p = 6\n\nBeregn synkront turtall n_s.', 1000, 'o/min',
      '120 × 50 / 6 = 1 000 o/min.', 'Bruk frekvensen og poltallet i uttrykket for feltturtall.'),
    number('Synkront turtall n_s = 750 o/min\nSakking = 4 %\n\nBeregn akselturtall n.', 720, 'o/min',
      '750 × (1 − 0,04) = 720 o/min.', 'Omregn sakking fra prosent til desimaltall.', 'n = n_s × (1 − s)', slipSymbols),
    choice('Motorlasten økes ved fast frekvens i normalt arbeidsområde. Hva skjer vanligvis?',
      ['Akselturtallet synker litt og sakkingen øker.', 'Feltturtallet synker mens akselturtallet er uendret.', 'Sakkingen må bli null.'], 0,
      'Feltet følger f og p. Rotoren trenger normalt en større relativ hastighetsforskjell for å levere mer moment.',
      'Skill mellom elektrisk bestemt feltturtall og akselturtall under last.'),
    choice('Hva viser et turtallsmåleinstrument som måler motorakselen?',
      ['Frekvensen i nettet.', 'Det faktiske akselturtallet.', 'Omformerens bærefrekvens.'], 1,
      'Målingen følger akselen. En frekvensvisning i Hz kan brukes til å estimere feltets turtall, men gir ikke direkte akselturtall.',
      'Tenk på hvilken fysisk del man måler på.'),
  ]);

  const converter = chapter({
    number: 3,
    title: 'Kapittel 3 – Frekvensomformerens virkemåte',
    objectives: [
      'Følg energien fra trefasenettet gjennom likeretter, mellomkrets og vekselretter til motoren.',
      'Forklar hvordan PWM lager en styrbar spenningsgrunnkomponent.',
      'Skill mellom nettfrekvens, utgangens grunnfrekvens, svitsjefrekvens og motorstrøm.',
    ],
    introduction: 'En pumpe skal gå rolig når nivået er lavt, og raskere når tanken fylles. Nettet leverer fremdeles 50 Hz. Omformeren lager en ny elektrisk utgang med frekvensen motoren trenger.',
    blocks: [
      prose('Inngang og likeretter',
        'Nettet leverer vekselspenning (AC). Tre fasekurver er jevnt forskjøvet i en trefaset kilde. Linjespenning U_LL er spenningen mellom to faser. Oppgitte 230 V eller 400 V i øvingen er effektivverdier mellom fasene.',
        'Likeretteren i denne modellen er en trefaset diodebro. En diode leder hovedsakelig én vei. Ved hvert tidspunkt bidrar fasene med høyest og lavest øyeblikksspenning til henholdsvis pluss og minus. Spenningen mellom dem beholder polariteten, men pulserer seks ganger i løpet av én nettperiode. Ved 50 Hz er dette 300 pulser per sekund.'),
      prose('DC-mellomkretsen',
        'DC betyr likespenning. Kondensatoren er et energilager. Den lades opp nær spenningstoppene fra likeretteren og leverer energi videre når inngangen synker mellom toppene. Spenningen blir jevnere, men har fortsatt rippel, en liten periodisk variasjon.',
        'I en idealisert diodebro med kondensator kommer spenningen ved liten last nær toppverdien av linjespenningen. Vi bruker U_DC ≈ √2 × U_LL. For 400 V gir det omtrent 566 V. Dette er et regneeksempel. Fall i komponentene, last og rippel påvirker en virkelig mellomkrets.'),
      prose('Vekselretter, PWM og motorstrøm',
        'Vekselretteren bruker styrte effektbrytere til å koble motorfasene mot de to skinnene i mellomkretsen. Spenningen mellom to utganger kan dermed veksle raskt mellom positive, negative og null nivåer.',
        'PWM står for pulsbreddemodulasjon. Styringen varierer hvor lenge effektbryterne er innkoblet i hver svitsjeperiode. Ser vi på disse pulsene samlet, får spenningen en langsom grunnkomponent. Dens frekvens bestemmer hvor fort magnetfeltet roterer. Svitsjefrekvensen forteller hvor raskt bryterne arbeider og er høyere enn denne grunnfrekvensen.',
        'Motoren får pulsspenningen på klemmene. Strømmen følger en glattere kurve fordi induktansen i viklingene motvirker raske strømendringer. Virkelig motorstrøm har fortsatt svitsjerippel og påvirkes blant annet av motor, last og styring. Den blå grunnkomponenten i modellen er en komponent av spenningen, mens den oransje kurven illustrerer strøm.'),
      safety('Kondensatoren kan holde på farlig spenning etter frakobling. Skjermbildet og kurvene er laget for øving. Måling og arbeid på virkelig utstyr må følge produsentens dokumentasjon og verkstedets sikre arbeidsmåte.'),
      {
        type: 'activity', title: 'Fra nett til motor', activity: 'drive', mode: 'guided',
        instructions: [
          'Velg 400 V og gå gjennom alle fire blokkene. Sammenlign polaritet og rippel før og etter mellomkretsen.',
          'Åpne Vekselretter og PWM. Øk grunnfrekvensen fra 25 til 50 Hz. Tell perioder over samme 80 ms og gå tilbake til Inngang AC for å sjekke nettfrekvensen.',
          'Velg 230 V. Sammenlign den oppgitte ideelle DC-toppen med 400 V-tilfellet. Bølgeformene er normalisert og har derfor hver sin relative skala.',
        ],
        prompts: {
          predict: 'Hva forventer du skjer med de tre kurvene på utgangen når grunnfrekvensen økes?',
          observe: 'Hvor mange hele perioder har den blå kurven ved 25 og 50 Hz over 80 ms?',
          explain: 'Hvorfor ser motorstrømmens kurve glattere ut enn pulsspenningen?',
        },
      },
      {
        type: 'task', title: 'Arbeidsoppdrag · forklar pumpens signaler',
        instructions: [
          'En pumpe er satt til 25 Hz på utgangen mens nettet leverer 50 Hz. Velg disse innstillingene i modellen.',
          'Beskriv signalene ved inngang, etter likeretter, på mellomkretsen og ved motoren. Forklar hvorfor to personer kan si henholdsvis «pulser» og «nær sinus» om motordriften og begge beskrive noe riktig.',
          'Gjør rede for hva som endrer seg hvis omformeren i modellen får 230 V i stedet for 400 V ved samme utgangsfrekvens.',
        ],
        prompts: { apply: 'Skriv en kort forklaring til en kollega som blander grunnfrekvens, svitsjing og motorstrøm.' },
      },
      check('Etterkontroll og modellens grenser',
        '25 Hz gir to perioder på 80 ms, mens 50 Hz gir fire. Nettet blir på 50 Hz i begge tilfeller. Den idealiserte DC-toppen går fra omtrent 566 V til 325 V ved å bytte fra 400 V til 230 V.',
        'Kurvene er egne, normaliserte illustrasjoner av prinsippet. Bærefrekvensen i tegningen er senket til 600 Hz for at pulsene skal kunne ses. Rippel, svitsjestrøm, spenningstap og motorens last er ikke beregnet. En frekvensomformer må velges for den aktuelle forsyningen og motoren.'),
    ],
    sources: [driveSource, source('Begreper om likeretter, PWM og rippel', 'ordliste, s. 289–293', 289), safetySource],
  }, [
    choice('Hvilken del gjør trefaset vekselspenning om til pulserende likespenning?',
      ['DC-mellomkretsen.', 'Likeretteren.', 'Motoren.'], 1,
      'Diodebroen gir en spenning med samme polaritet gjennom nettperioden.',
      'Finn blokken før kondensatoren i energiflyten.'),
    number('Linjespenning U_LL = 230 V\nForutsetning: idealisert diodebro og liten last\n\nBeregn omtrent DC-topp. Rund av til nærmeste volt.', 325, 'V',
      '√2 × 230 V ≈ 325 V.', 'Gå fra oppgitt effektivverdi til modellens toppverdi.',
      'U_DC ≈ √2 × U_LL', [['U_DC', 'Idealisert DC-topp i volt.'], ['U_LL', 'Linjespenningens effektivverdi i volt.']]),
    choice('Hvorfor er motorstrømmen vanligvis glattere enn PWM-spenningen?',
      ['Viklingenes induktans motvirker raske strømendringer.', 'Mellomkretsen forsyner alltid motoren med ren DC.', 'Strømmen følger alltid spenningen uten forsinkelse.'], 0,
      'Induktansen begrenser hvor raskt strømmen kan stige eller falle når spenningen svitsjer.',
      'Se hvilken egenskap i selve motorviklingen som påvirker strømendringen.'),
  ], [
    choice('Hva gjør kondensatoren i mellomkretsen?',
      ['Den endrer nettfrekvensen.', 'Den lagrer energi og gjør likespenningen jevnere.', 'Den endrer antall magnetpoler.'], 1,
      'Den lades ved spenningstoppene og leverer energi mellom toppene.',
      'Se på forskjellen i rippel før og etter kondensatoren.'),
    number('Grunnfrekvens f = 25 Hz\nVisningstid = 80 ms\n\nHvor mange hele perioder vises?', 2, 'perioder',
      '80 ms = 0,08 s, og 25 perioder/s × 0,08 s = 2 perioder.',
      'Gjør om millisekunder til sekunder før du ganger.', 'Antall perioder = f × t',
      [['f', 'Grunnfrekvens i hertz.'], ['t', 'Varighet i sekunder.']]),
    choice('Hva er forskjellen mellom PWM-spenningen og spenningsgrunnkomponenten?',
      ['De er identiske på hvert tidspunkt.', 'PWM-spenningen er likespenningen i mellomkretsen.', 'PWM-spenningen har raske pulser. Grunnkomponenten beskriver den langsomme, sinusformede delen.'], 2,
      'Pulsbreddene endres gjennom grunnperioden. Det gir en styrbar grunnkomponent i pulssignalet.',
      'Sammenlign grafen for spenningen på utgangen med den blå kurven.'),
    choice('Hva skjer med nettfrekvensen når motorens grunnfrekvens økes fra 25 til 50 Hz?',
      ['Den forblir 50 Hz.', 'Den øker til 100 Hz.', 'Den følger PWM-svitsjingen.'], 0,
      'DC-mellomkretsen skiller energiflyten fra valget av ny utgangsfrekvens.',
      'Skille mellom nettet som energikilde og vekselretterens styring.'),
  ]);

  const mx2 = chapter({
    number: 7,
    title: 'Kapittel 7 – Omron MX2',
    objectives: [
      'Finn funksjonskoden, åpne datavisningen og lagre eller forlat en endring fra panelet.',
      'Velg lokal referanse og lokal startkommando hver for seg.',
      'Kontroller referanse, utgang og rampetider, og skill driftsstopp fra sikker frakobling.',
    ],
    introduction: 'Et transportbånd skal prøves i lokal drift før et annet styresystem overtar. Operatøren må vite hvem som får gi startsignal, hvor hastighetsreferansen kommer fra og hvordan en innstilling blir lagret.',
    blocks: [
      safety('Panelet er en virtuell treningsmodell. På fysisk utstyr er STOP/RESET en driftsfunksjon. Verken STOP/RESET eller STO (sikker utkobling av moment) gir sikker elektrisk frakobling. Mellomkretsen kan fortsatt være spenningssatt. Ved arbeid på utstyret gjelder skolens sikre arbeidsmåte og manualen for det faktiske apparatet.'),
      prose('Referanseutstyr og avgrensning',
        'Panelets tastelogikk og parameterkoder bygger på Omron MX2, modellfamilie 3G3MX2, manual I570-E2-02F. Bruk modellen til å øve på en avgrenset lokal betjeningssekvens. Kontroll mot skolens komplette modellnummer og panel er foreløpig.',
        'Øvingspanelet bruker utvalgte koder i d-, F- og A-gruppene og viser øvrige gruppers startkoder for å øve på menyruten. Bare dokumenterte alternativer 01 (terminal) og 02 (panel) vises for A001 og A002. Prosessen, startverdiene, hele trinn i Hz og s, og grensene 0–50 Hz og 1–20 s er konstruerte øvingsdata. Utgangslast, automatisk referanseoverstyring, alarmer og andre driftsmoduser inngår ikke.'),
      prose('Les displayet før du endrer',
        'd001 er avlesning av utgangsfrekvensen. Hz-indikatoren viser enheten. PWR betyr at modellen har strøm. RUN viser drift, mens RUN-tast-indikatoren forteller om den lokale RUN-tasten har myndighet. PRG indikerer at en redigerbar parameter er valgt.',
        'På frontpanelet i manualen har CYCLE et vendepilsymbol og SET en rettvinklet pil. Kort CYCLE går fra en verdi til funksjonskoden uten å lagre. Fra kode går CYCLE videre til første kode i neste gruppe. Lang CYCLE (omtrent ett sekund) går til verdien for d001. Pilene velger kode i gruppen eller endrer verdien. SET åpner datavisningen fra en kode. Når verdien vises, lagrer SET og går tilbake til funksjonskoden.'),
      prose('Parameteroppslag',
        'A001 velger frekvenskilde. Med 02 får panelet bruke F001 som frekvensreferanse. A002 velger startkommando. Med 02 får den lokale RUN-tasten sende startsignal. Med 01 forventer den aktuelle funksjonen signal fra terminal. A001 og A002 endres i øvingen mens omformeren står.',
        'F001 er ønsket frekvens fra panelet når A001 er 02. F002 og F003 er akselerasjons- og deselerasjonstid for hele området fra null til maksimal frekvens og fra maksimal frekvens til null. Under en lineær rampe fra 0 til 25 Hz med maksimal frekvens 50 Hz og F002 = 5 s, tar økningen 25 / 50 × 5 = 2,5 s.',
        'F001–F003 virker allerede når du endrer verdien i redigeringen. SET lagrer den for neste oppstart. Kort CYCLE lagrer ikke. I øvingen kan du se forskjellen mellom aktiv verdi og lagret verdi ved å bruke simulert omstart.'),
      {
        type: 'activity', title: 'Virtuelt MX2-panel', activity: 'mx2', mode: 'guided',
        prompts: {
          predict: 'Vil RUN-tasten få myndighet hvis bare A001 settes til 02? Begrunn før du prøver.',
          observe: 'Noter hva RUN-tast-indikatoren og d001 viser før, under og etter kjøring.',
          explain: 'Hvorfor viser d001 en annen verdi enn F001 en stund etter start? Hva viser at innstillingen er lagret?',
          apply: 'Oppsummer valgene og kontrollene fra det selvstendige arbeidsoppdraget.',
        },
      },
      {
        type: 'task', title: 'Arbeidsoppdrag · klargjør til lokal drift',
        instructions: [
          'Bruk «Selvstendig oppdrag» i panelet. Arbeidsordren er 30 Hz, 6 s akselerasjon og 4 s deselerasjon ved simulert maksimalfrekvens 50 Hz.',
          'Finn begge kommandokildene i parameteroppslaget. Lagre kildene, frekvensreferansen og begge rampetidene.',
          'Kjør fra panelet, følg d001 til referansen er nådd, stans og kontroller at lagrede innstillinger overlever en simulert omstart.',
        ],
        prompts: { apply: 'Lever en kort driftslogg med innstillinger, forventede rampetider, det du observerte og hvilken sikkerhetskontroll en driftsstopp ikke erstatter.' },
      },
      prose('Ekstra paneløvelse · velg og kontroller retning',
        'I fri utforsking velger du lokal kjøreretning med F004. Verdien 00 velger fremover ved lokal RUN, og 01 velger revers. Omformeren må stå før verdien endres. Bruk SET for å lagre.',
        'Åpne d003 ved å gå fra d001 til neste monitor i den avgrensede øvingsmenyen. Les FWD, REV eller STOP. Sammenlign dette med den lokale kjøreordren. På fysisk utstyr må trygg og forventet bevegelsesretning avklares før prøving. Panelets FWD og REV sier hvilken retning omformeren angir, og et transportbånds faktiske bevegelse må vurderes på anlegget.'),
      prose('Før arbeid med fysisk panel',
        'Finn komplett modellnummer på typeskiltet, og sammenlign betjeningspanel, meny og lokal kommandokilde med produsentens dokumentasjon for apparatet. Regionalt oppsett, versjon og montert utstyr kan påvirke hva du ser. Øvingsmodellen sender ingen signaler ut av nettleseren.'),
    ],
    sources: [panelSource, parameterSource, safetySource],
  }, [
    choice('Hvilken parameter velger hvem som kan gi startkommando?',
      ['A001', 'A002', 'F001'], 1,
      'A002 velger startkilde. A001 velger frekvenskilde, og F001 er en frekvensverdi.',
      'Se i parameteroppslaget etter valget som styrer RUN-tastens myndighet.'),
    choice('Du har endret en verdi og vil lagre den. Hvilken tast trykker du fra datavisningen?',
      ['CYCLE', 'RUN', 'SET'], 2,
      'SET lagrer verdien og fører displayet tilbake til funksjonskoden.',
      'Se på tastene når displayet viser verdien. En av dem avslutter datavisning med lagring.'),
    number('Maksimal frekvens = 50 Hz\nFrekvensreferanse = 25 Hz\nAkselerasjonstid F002 = 8 s\nForutsetning: lineær rampe fra stillstand\n\nHvor lang tid tar rampen til referansen?', 4, 's',
      '25 / 50 × 8 s = 4 s.', 'Finn hvilken andel av full frekvensendring omformeren skal gjennom.',
      'Tid = (referanse / maksimal frekvens) × F002',
      [['F002', 'Tiden for hele akselerasjonsrampen, i sekunder.']]),
  ], [
    choice('Hvilken kode viser omformerens utgangsfrekvens under akselerasjon?',
      ['F002', 'd001', 'A001'], 1,
      'd001 viser utgangsfrekvensen. Referansen og rampetiden finnes under andre koder.',
      'Velg en avlesning fra monitorgruppen.'),
    choice('A001 er 02 og A002 er 01. Hva er lokalt i dette oppsettet?',
      ['Både frekvensreferanse og startkommando.', 'Startkommandoen alene.', 'Frekvensreferansen, mens startkommandoen kommer fra terminal.'], 2,
      'A001 = 02 velger F001 fra operatørpanelet. A002 = 01 bruker terminal som startkilde.',
      'Les de to valgkodene hver for seg i parameteroppslaget.'),
    number('Maksimal frekvens = 50 Hz\nUtgangsfrekvens før stopp = 30 Hz\nDeselerasjonstid F003 = 4 s\nForutsetning: lineær rampe til stillstand\n\nHvor lang tid tar den beregnede rampen?', 2.4, 's',
      '30 / 50 × 4 s = 2,4 s.', 'Deselerasjonstiden er oppgitt for hele området. Beregn andelen.',
      'Tid = (startfrekvens / maksimal frekvens) × F003', [['F003', 'Tiden for hele deselerasjonsrampen, i sekunder.']]),
    choice('Displayet viser 0 Hz etter STOP/RESET. Hva kan du slutte om elektrisk frakobling?',
      ['0 Hz er tilstrekkelig til å begynne elektrisk arbeid.', 'Displayverdien gir ingen bekreftelse på elektrisk frakobling.', 'STOP/RESET har tømt mellomkretsen.'], 1,
      'Utgangsfrekvensen sier noe om drift. Farlig spenning kan fortsatt finnes, og sikker frakobling må verifiseres etter godkjent arbeidsmåte.',
      'Skill mellom å stanse et drivverk og å fjerne elektrisk energi.'),
  ]);
  return [motor, converter, mx2, ...extendDriveLessons({
    chapter, prose, check, safety, source, choice, number, safetySource,
  })].sort((left, right) => left.number - right.number);
})();
