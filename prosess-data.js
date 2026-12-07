'use strict';

const ProcessLessons = (() => {
  const { defineQuestion } = AutoLabQuestions;
  const sources = {
    loops: { title: 'NI · Fundamentals of the 4–20 mA Current Loop',
      url: 'https://www.ni.com/en/shop/data-acquisition/fundamentals--system-design--and-setup-for-the-4-to-20-ma-curren.html',
      reference: 'Transmitter, signalområde og mottaker' },
    controls: { title: 'Åström og Murray · Feedback Systems, 2. utgave', url: 'https://fbsbook.org/',
      reference: 'System Modeling, Feedback Principles og PID Control' },
    curriculum: { title: 'Udir · VG2 automatisering', url: 'https://www.udir.no/lk20/aut02-03',
      reference: 'AUT02-03, kompetansemål i automatiseringssystemer' },
  };
  const text = (title, ...paragraphs) => ({ type: 'text', title, paragraphs });
  const activity = (name, title, instructions, predict, observe, explain) => ({
    type: 'activity', activity: name, activityId: '1', title, instructions, prompts: { predict, observe, explain },
  });
  const task = (title, instructions, apply) => ({ type: 'task', title, instructions, prompts: { apply } });
  const choice = (prompt, choices, answer, explanation, hint) => ({ prompt, choices, answer, explanation, hint: { text: hint } });
  const number = (prompt, answer, unit, explanation, hint) => ({ prompt, answer, unit, explanation, hint: { text: hint } });
  function chapter(number, shortTitle, concept, objectives, introduction, blocks, references, definitions) {
    const title = 'Kapittel ' + number + ' – ' + shortTitle;
    const build = (question, kind, index) => defineQuestion({
      id: 'prosess:' + number + ':' + kind + ':' + (index + 1),
      concept, topic: title, level: 'grunnnivå', source: references[0], ...question,
    });
    return { title, shortTitle, number, objectives, introduction, blocks, sources: references,
      practice: [build(definitions[0], 'oving', 0)],
      questions: definitions.slice(1).map((question, index) => build(question, 'test', index)) };
  }

  return [
    chapter(1, 'Målekjeden', 'maalekjede', [
      'Følg en måleverdi fra prosess til den som leser den.',
      'Skaler et 4–20 mA-signal og oppdag en feil i visningsområdet.',
    ], 'En pumpestasjon viser feil vannstand. Hvor i kjeden kan et riktig elektrisk signal bli til en feil nivåverdi?', [
      text('Fra virkelig nivå til vist verdi',
        'Sensoren registrerer en fysisk størrelse. Transmitteren omformer målingen til strøm. PLS-en leser signalet og regner om til en prosessenhet. Operatørskjermen, HMI, viser resultatet. I øvingen gir 0–4 meter 4–20 mA. 4 mA er et gyldig nullpunkt.'),
      activity('measurement', 'Følg signalet', ['Velg 2 m. Bytt deretter visningsområde fra 4 til 8 m i PLS-en.', 'Prøv signalavbrudd og sammenlign med tom tank.'],
        'Hva forventer du av strømmen og visningen når bare PLS-området endres?',
        'Skriv ned fysisk nivå, sløyfestrøm og vist nivå for begge skaleringene.',
        'Hvordan kan det stå 4 m på HMI når transmitteren fortsatt ser 2 m?'),
      text('Regn begge veier',
        'I er sløyfestrøm i milliampere (mA), og h er nivå i meter (m). For 0–4 m er andelen x = h / 4 m uten enhet. Strømmen er I = 4 mA + x × 16 mA. Mottakeren regner om med x = (I − 4 mA) / 16 mA og multipliserer med sitt innstilte nivåspenn.',
        'Områdefeil endrer regnestykket i mottakeren. Kabelbrudd kan fjerne signalet. Den virkelige reaksjonen på signalfeil avhenger av transmitter, inngang og anleggets konfigurasjon.'),
      task('Arbeidsoppdrag · overlever en kontrollplan',
        ['Planlegg kontroll ved 0, 2 og 4 m. Beregn forventet strøm og vist nivå.', 'Velg én observasjon som skiller feil PLS-spenn fra et brudd.'],
        'Skriv en tabell med målepunkt, verdi, enhet og avvik.'),
    ], [sources.loops, sources.curriculum], [
      number('Nivåspenn = 4 m\nSløyfestrøm = 12 mA\n\nBeregn nivået.', 2, 'm', '12 mA er midt mellom 4 og 20 mA. Halve nivåspennet er 2 m.', 'Trekk fra 4 mA før du finner andelen.'),
      choice('Hva endrer seg når bare visningsområdet dobles?', ['Prosessnivået.', 'Verdien mottakeren viser.', 'Strømmen fra transmitteren.'], 1, 'PLS-en bruker samme målt strøm i en annen omregning.', 'Finn steget i signalkjeden som endres.'),
      number('Nivå = 3 m\nOmråde = 0–4 m\n\nBeregn sløyfestrømmen.', 16, 'mA', '3 av 4 m gir 75 %. 4 mA + 0,75 × 16 mA = 16 mA.', 'Bruk strømspennet og det levende nullpunktet.'),
      choice('Hva er forventet når tanken er tom og sløyfen fungerer?', ['4 mA.', '0 mA.', '20 mA.'], 0, 'Tom tank gir gyldig minimum på 4 mA.', 'Skill tom tank fra manglende signal.'),
    ]),
    chapter(2, 'Prosessdynamikk', 'prosessdynamikk', [
      'Forklar hvorfor nivå er avhengig av både innløp og utløp.',
      'Forskjell på en innsatsendring, en forstyrrelse og en observert virkning.',
    ], 'Operatøren åpner en ventil, men nivået endrer seg gradvis. Hvor fort endrer det seg, og hva skjer når utløpet også endres?', [
      text('Tankens massebalanse',
        'I en tank med loddrette vegger er endringen i volum lik volumet som kommer inn minus volumet som går ut. Når begge volumstrømmene er like, står nivået stille. Nivået kan være stabilt på flere forskjellige høyder.'),
      activity('tank', 'Prøv ulike inn- og utløp',
        ['Velg 3 L/s inn og 1 L/s ut, og gå fram tre sekunder.', 'Øk utløpet til 3 L/s og fortsett. Prøv deretter nettoutløp.'],
        'Tegn eller beskriv nivåets utvikling før du trykker.',
        'Hva skjer ved like strømmer, selv når begge er større enn null?',
        'Hvordan kjenner du igjen en forstyrrelse som endrer nettostrømmen?'),
      text('Fra liter til meter',
        'q_inn og q_ut er volumstrømmer i liter per sekund (L/s). Δt er tid i sekunder (s). Tverrsnittsarealet A er i kvadratmeter (m²). Nivåendringen i meter er Δh = (q_inn − q_ut) × Δt / (1 000 × A). Faktoren 1 000 gjør liter om til kubikkmeter.',
        'Modellen bruker A = 0,02 m² og steg på ett sekund. Å fylle 2 liter netto øker nivået med 0,10 m. Modellen holder nivået mellom 0 og 2 m. Ved grensene må videre fylling eller tapping vurderes fysisk.'),
      task('Arbeidsoppdrag · hold buffertanken stabil',
        ['Finn ut hvor lenge tanken kan ta imot 2 L/s netto fra 1,0 m til grensen ved 2,0 m.', 'Foreslå en regulert størrelse og et pådrag som kan holde nivået.'],
        'Lever beregnet tid og en begrunnelse for valg av påvirkningsmulighet.'),
    ], [sources.controls, sources.curriculum], [
      choice('Hva skjer med nivået når innløp og utløp er like?', ['Det stiger.', 'Det holder seg konstant.', 'Det går mot null.'], 1, 'Volumet i tanken endres ikke ved null nettostrøm.', 'Trekk utløpet fra innløpet.'),
      number('Areal = 0,02 m²\nNettotilførsel = 2 L/s\nTid = 1 s\n\nBeregn økningen i nivå.', .1, 'm', '2 L = 0,002 m³. 0,002 / 0,02 = 0,10 m.', 'Gjør liter om til kubikkmeter og del på arealet.'),
      choice('Hva er en forstyrrelse i denne øvingen?', ['Et uventet større utløp.', 'En ny etikett på skjermen.', 'En ny enhet i rapporten.'], 0, 'Utløpet endrer volumet som er igjen i tanken.', 'Finn en ytre endring som påvirker massebalansen.'),
      number('Nivåøkning = 0,10 m/s\nStart = 1,0 m\nGrense = 2,0 m\n\nHvor mange sekunder tar økningen?', 10, 's', '1,0 m / 0,10 m/s = 10 s.', 'Del nødvendig nivåendring på endring per sekund.'),
    ]),
    chapter(3, 'Tilbakekobling og PI', 'pi-regulering', [
      'Skill mellom børverdi, prosessverdi, avvik og pådrag.',
      'Sammenlign manuell styring, P og PI ved en forstyrrelse.',
    ], 'En temperatur skal holdes selv når produktstrømmen endres. En operatør justerer pådraget manuelt. Regulatoren kan i stedet bruke feilen til å korrigere.', [
      text('Negativ tilbakekobling',
        'Børverdien r er målet, prosessverdien y er målingen, og e = r − y er avviket. Regulatoren sammenligner målet og målingen og beregner pådraget u. Sensoren måler ny respons. I denne modellen er alle fire verdiene prosent av hvert sitt område. e oppgis i prosentpoeng.'),
      activity('control', 'Prøv P og PI med samme forstyrrelse',
        ['Prøv manuell drift ved 40 % pådrag. Velg P og gå fem sekunder frem.', 'Velg PI og juster integralleddet. Gå flere steg og prøv en større forstyrrelse.'],
        'Hva tror du skjer med avviket når integralleddet får virke over tid?',
        'Noter avvik og pådrag ved samme børverdi før og etter at PI er valgt.',
        'Hvorfor må det fysiske pådraget begrenses til et mulig område?'),
      text('P, I og metning',
        'P-leddet er Kp × e, der Kp er forholdet mellom endring i pådrag og endring i avvik. I-leddet bygger opp korreksjon når avviket varer. Per steg legger modellen Ki × e × Δt til integralleddet. Ki angir virkningen per sekund, og Δt er ett sekund.',
        'Automatisk pådrag i øvingen er 40 % grunntilførsel pluss P- og I-leddet, begrenset til 0–100 %. Oppbygging stoppes når pådraget er mettet og avviket trekker lenger i samme retning. Modellen er diskret og idealisert. Innstilling av regulator i et virkelig anlegg krever godkjent test, riktige enheter og vurdering av tidsforsinkelse.'),
      task('Arbeidsoppdrag · sammenlign to innstillinger',
        ['Start hvert forsøk fra standardverdi. Bruk den samme børverdien og forstyrrelsen.', 'Sammenlign avvik, tid og eventuelle oversving.'],
        'Begrunn hvilken innstilling du vil undersøke videre og hva du vil måle i fysisk lab.'),
    ], [sources.controls, sources.curriculum], [
      number('Børverdi = 60 %\nProsessverdi = 45 %\n\nBeregn avvik i prosentpoeng.', 15, 'prosentpoeng', '60 − 45 = 15 prosentpoeng.', 'Trekk prosessverdien fra børverdien.'),
      choice('Hvordan virker I-leddet ved vedvarende avvik?', ['Det bygger opp en korreksjon over tid.', 'Det stopper målingen.', 'Det bestemmer signalstøyen.'], 0, 'Integralleddet summerer bidraget fra avviket over tid.', 'Tenk på varigheten av avviket.'),
      number('Avvik = 12 prosentpoeng\nKp = 2\n\nBeregn P-leddets bidrag til pådraget.', 24, 'prosentpoeng', '2 × 12 = 24 prosentpoeng.', 'Multipliser avviket med proporsjonalforsterkningen.'),
      choice('Hva betyr at pådraget er mettet ved 100 %?', ['Prosessen virker for raskt.', 'Pådraget kan ikke øke mer i øvingen.', 'Avviket blir automatisk null.'], 1, 'Utgangen er begrenset selv når regulatoren ber om mer.', 'Se hvilken grense utgangen når.'),
    ]),
    chapter(4, 'Feilsøking i sløyfen', 'sloyfefeil', [
      'Avgrens feilsted med uavhengige observasjoner.',
      'Dokumenter hypotese, godkjent kontroll og ny funksjonsprøve.',
    ], 'Operatøren melder om feil nivå. Det kan skyldes sensoren, mottakerens skalering eller et fastlåst pådrag.', [
      { type: 'safety', paragraphs: ['Bruk simulatoren til å planlegge kontrollen. Avklar risiko, målepunkter og tillatelse med lærer før inngrep i utstyret.'] },
      text('Forventning først',
        'Sammenlign en uavhengig referanse med signalet fra transmitteren. Fortsett gjennom PLS-skalering, regulatorens kommando og aktuatorens stilling. Finn det første stedet der målingen avviker fra det du forventer.'),
      activity('diagnosis', 'Prøv en begrunnet hypotese', ['Velg et spor, les målepunktene og velg det første relevante feilstedet. Gjenta for de andre sporene.'],
        'Hvorfor kan riktig nivå på skjermen fortsatt følges av feil prosessrespons?',
        'Oppgi første målte avvik i hver sak.',
        'Begrunn en kontroll som kan skille to mulige forklaringer.'),
      task('Arbeidsoppdrag · skriv en skiftlogg',
        ['Dokumenter prosessens tilstand, forventede og observerte verdier, målepunkter og tiltak.', 'Beskriv repetisjonen som kan vise at feilen er fjernet.'],
        'Lag et overleveringsnotat som en medelev kan etterprøve.'),
    ], [sources.loops, sources.controls, sources.curriculum], [
      choice('Riktig strøm måles, men mottakerens nivå er feil. Hva kontrolleres først?', ['Inngangskonfigurasjon og skalering.', 'Tankens farge.', 'Nettspenningen i et annet bygg.'], 0, 'Avviket oppstår etter at signalet kommer inn.', 'Følg signalveien frem til første avvik.'),
      choice('Regulatoren ber om 70 %, og ventilens stilling er 10 %. Hva er første relevante grense?', ['Fysisk nivå til sensor.', 'Kommando til aktuator.', 'Regnearkets måleområde.'], 1, 'Kommando og fysisk aktuatortilbakemelding skiller lag.', 'Se hvor ordre og respons kan sammenlignes.'),
      choice('Hva bidrar mest til en etterprøvbar prøve?', ['Endre flere parametere i samme forsøk.', 'Gjenta samme tilstand med samme målepunkter.', 'Noter bare at prosessen virker.'], 1, 'Sammenlignbare vilkår gjør avvik synlig.', 'Gi neste tekniker nok informasjon til å gjenta prøven.'),
      choice('Hva bør beskrives før fysisk måling?', ['Bare forventet skjermfarge.', 'Hvem som ga oppgaven.', 'Sikker tilstand, metode, målepunkt og forventet verdi.'], 2, 'Trygg og etterprøvbar måling krever planlagte betingelser.', 'Skill mellom plan, måling og resultat.'),
    ]),
  ];
})();
