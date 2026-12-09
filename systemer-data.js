'use strict';

const SystemLessons = (() => {
  const { defineQuestion } = AutoLabQuestions;
  const refs = {
    wago: { title: 'WAGO · CC100 751-9301, eksempel på seriell Modbus RTU',
      url: 'https://github.com/WAGO/cc100-serial-communication/tree/f9a2cb69a63356813bfb698cc987b36d5049cd5c',
      reference: 'Supplement. Maskinvaren og seriell lesing er dokumentert i produsentens eksempel med Node-RED og energimåler.' },
    codesys: { title: 'WAGO · Firmware SDK for CC100',
      url: 'https://github.com/WAGO/cc100-firmware-sdk/tree/b2a09cc66ad07af54a34701d6cfc90f31aca5cd0',
      reference: 'Supplement. README dokumenterer CODESYS 3 fra firmware 23.' },
    ethernet: { title: 'WAGO · CC100 firmware',
      url: 'https://github.com/WAGO/cc100-firmware',
      reference: 'Supplement. Oppdateringsveiledningen viser Ethernet-innstillinger og statisk IPv4-adresse.' },
    mx2: { title: 'pymx2 · eksempel på kommunikasjon med Omron MX2',
      url: 'https://github.com/vpaeder/pymx2/tree/030a6dcb56fe42c36b379f8362452b4c72281c9e',
      reference: 'Supplerende tredjepartskilde. Driverkoden bruker seriell Modbus med RS-485 og CRC-16. Bruk produktmanualen for skolens variant til fysisk oppsett.' },
    tcp: { title: 'libmodbus · TCP og lesing av holding-register',
      url: 'https://github.com/stephane/libmodbus/blob/master/docs/modbus_read_registers.md',
      reference: 'Supplement. Dokumentert implementasjon av funksjon 03 og nullbasert startadresse.' },
    input: { title: 'libmodbus · Lesing av input-register',
      url: 'https://github.com/stephane/libmodbus/blob/master/docs/modbus_read_input_registers.md',
      reference: 'Supplement. Dokumentert bruk av funksjon 04.' },
    write: { title: 'libmodbus · Skriving av ett holding-register',
      url: 'https://github.com/stephane/libmodbus/blob/master/docs/modbus_write_register.md',
      reference: 'Supplement. Dokumentert bruk av funksjon 06.' },
    transport: { title: 'libmodbus · TCP- og RTU-innstillinger',
      url: 'https://github.com/stephane/libmodbus/blob/a9b025d12289855490b10d77461c99e001abfc0f/docs/modbus_new_rtu.md',
      reference: 'Supplement. Dokumentasjon av baud, paritet, databit, stoppbit og serie-ID. TCP-oppsettet i samme dokumentasjon viser standardport 502.' },
    opc: { title: 'OPC Foundation · UA Nodeset',
      url: 'https://github.com/OPCFoundation/UA-Nodeset/tree/ed0b821f6a6f1f0c440c442ed95a9146ae8b7f8d',
      reference: 'Supplement. Offisielle informasjonsmodeller og maskinlesbare NodeSets.' },
    mqtt: { title: 'Eclipse Paho · MQTT', url: 'https://github.com/eclipse-paho/paho.mqtt.python',
      reference: 'Supplement. Referansedokumentasjon for publisering, emner, abonnement og meldingsformidler.' },
    matter: { title: 'Connectivity Standards Alliance · Matter SDK',
      url: 'https://github.com/project-chip/connectedhomeip/tree/e7fd3b2d03f55e91d1dd4785bd843231db891dd1',
      reference: 'Supplement. Referanseimplementasjon for IP-basert samhandling i smarte hjem.' },
    model: { title: 'AutoLab · virtuelt øvingsanlegg',
      reference: 'Adresseplan, registerkart, kontrollverdier, feil og akseptkriterier er konstruerte. Kontroller skolens utstyr og produktdokumentasjon før verkstedarbeid.' },
  };
  const text = (title, ...paragraphs) => ({ type: 'text', title, paragraphs });
  const deeper = (title, ...paragraphs) => ({ ...text(title, ...paragraphs), disclosure: true });
  const activity = (activity, title, instructions, predict, observe, explain, config) => ({
    type: 'activity', activity, config, title, instructions, prompts: { predict, observe, explain },
  });
  const task = (title, instructions, apply) => ({ type: 'task', title, instructions, prompts: { apply } });
  const safety = (...paragraphs) => ({ type: 'safety', paragraphs });
  const curriculum = [
    'Programmere og funksjonsteste styring, og forklare virkemåten i automatiserte systemer.',
    'Bruke industriell kommunikasjon og feilsøke systematisk med dokumentasjon.',
    'Konfigurere og funksjonsteste industriell kommunikasjon og HMI i et godkjent øvingsoppsett.',
    'Bruke industriell kommunikasjon og måle, tolke og dokumentere digitale signaler.',
    'Bruke dokumentasjon, gjennomføre funksjonsprøve og feilsøke industriell kommunikasjon.',
    'Planlegge arbeid og begrunne valg av kommunikasjon, utstyr og metode.',
    'Forklare industriell kommunikasjon og vurdere digital sikkerhet i automatiseringssystemer.',
    'Konfigurere og funksjonsteste HMI, samt vurdere risiko og sikker arbeidsmåte.',
    'Planlegge, gjennomføre, vurdere og dokumentere arbeid og funksjonsteste systemet etter endring.',
  ];

  function chapter(number, shortTitle, concept, pages, goals, introduction, blocks, supplements = []) {
    const source = {
      title: 'Darre og Skaraas · Automatiseringssystemer 2. Reguleringsteknikk og sikkerhet',
      reference: 'Fagbokforlaget (2022), kap. 18, trykte sider ' + pages + '. Faglig grunnlag.',
    };
    const { practice, groups } = SystemBanks[number - 1];
    const title = 'Kapittel ' + number + ' – ' + shortTitle;
    const build = (row, kind, slug) => {
      const { evidence, hint, ...question } = row;
      return { ...defineQuestion({
        ...question, hint: typeof hint === 'string' ? { text: hint } : hint,
        id: 'systemer:' + number + ':' + kind + ':' + slug, topic: title, concept, source, level: 'grunnnivå',
      }), evidence };
    };
    const questions = groups.map(([slug, cases]) => cases.map((row, index) => build(row, 'test', slug + '-' + (index + 1))));
    return {
      number, shortTitle, title, concept, objectives: goals, introduction,
      blocks: [...blocks, deeper('Kobling til læreplanen', 'AUT02-03 · Automatiseringssystemer. ' + curriculum[number - 1])],
      sources: [source, ...supplements, refs.model],
      practice: practice.map((row, index) => build(row, 'oving', index + 1)), groups: questions, questions: questions.flat(),
    };
  }

  return [
    chapter(1, 'Styring, regulering og kontroll', 'styring-kontroll', '211–224', [
      'Følg et felt- og et pådragssignal gjennom I/O og PLS.',
      'Skill sekvensstyring fra lukket regulering og forklar rollen til HMI, SCADA og DCS.',
      'Bruk uavhengige observasjoner for å skille lokal driftsfeil fra visningsfeil.',
    ], 'På tappelinjen åpner PLS-en en ventil når en flaske er på plass. Samtidig holder en nivåsløyfe væsken i buffertanken stabil. Operatøren ser status på et HMI.', [
      text('Fra felt til program og tilbake',
        'I/O betyr inn- og utganger. En fotocelle kan gi en binær verdi på en digital inngang (DI). En magnetventil kan ha en binær kommando fra en digital utgang (DO). En nivåtransmitter kan gi 4–20 mA til en analog inngang (AI). En analog utgang (AO) kan gi en trinnløs kommando til et pådragsorgan. Et digitalt feltinstrument kan også sende kontinuerlige prosessverdier som tall over et nettverk.',
        'Tappesekvensen har vilkår og tilstander. Når flaska er på plass, starter et steg. Et sensorsignal kan avslutte steget. Nivåregulatoren sammenligner en ny målt verdi (PV) med børverdi (SP) og justerer pådraget gjentatte ganger. Det er denne tilbakekoblingen som gjør nivåsløyfen lukket. En PLS kan utføre begge oppgavene.'),
      text('Fra panel til kontrollsystem',
        'HMI er grensesnittet en operatør bruker til å lese status og gi tillatte kommandoer. PLS utfører lokal logikk. SCADA samler og viser verdier, historikk og alarmer på tvers av utstyr og anlegg. En RTU er en fjernenhet, for eksempel ved en pumpestasjon. Et DCS fordeler lokal regulering og prosesskontroll på flere kontrollere og I/O-punkter. DCS og SCADA kan ha overlappende funksjoner.',
        'Distribuert I/O sitter nær sensorer og aktuatorer. Lokale ledninger ender i modulen, og I/O-verdiene utveksles med PLS over en felles forbindelse. I et feltbussbasert kontrollsystem (FCS) kan feltinstrumenter utveksle måleverdier, pådrag og diagnostikk digitalt. I løsninger som støtter det, kan funksjonsblokker også kjøre i feltutstyret. Et kanalskjema gjør det mulig å følge signalet enten det krysskobles fysisk eller tilordnes elektronisk.',
        'Driftsteknologi (OT) måler og styrer den fysiske prosessen. Informasjonsteknologi (IT) håndterer blant annet planlegging, kontorsystemer og virksomhetsdata. Tappelinjen trenger sikker lokal drift og kan samtidig levere produksjonstall til planleggingen. Kapittel 7 følger dette skillet videre.'),
      activity('signals', 'Kjør tappelinjen ett styresteg', [
        'Prøv sekvensstyring med og uten flaske. Sett så startvilkåret til Mangler.',
        'Velg lukket nivåsløyfe. Prøv 35 % og 75 % med børverdi 55 %. Koble deretter ut HMI-lenken og kjør et nytt steg.',
      ], 'Hva tror du PLS gjør når HMI mister forbindelsen i denne modellen?', 'Noter inngang, beregnet kommando og hvilken status HMI kan vise.', 'Forklar forskjellen mellom manglende startvilkår og mistet visning.'),
      text('Feilsøking med forventede verdier',
        'Les først den fysiske indikatoren og inngangen i PLS. Sjekk så startvilkåret, utgangskommandoen og om indikatoren eller ventilen følger kommandoen. Til slutt sammenligner du disse med HMI. Hvis lokal respons stemmer og HMI står stille, avgrenser du feilen til visnings- eller kommunikasjonsveien før du endrer styreprogrammet. Faktisk oppførsel ved kommunikasjonsbrudd må bestemmes for hvert anlegg.'),
      task('Arbeidsoppdrag · tegn signalveien for et tappepunkt', [
        'Lag en tabell med fysisk signal, I/O-type, PLS-variabel, forventet status og målepunkt.',
        'Prøv én sekvens, ett nivåavvik og ett HMI-brudd. Dokumenter hva som fortsatt fungerer.',
        'Marker hvor du kan følge kanal og variabel på en WAGO-benks I/O-liste og i et CODESYS-prosjekt.',
      ], 'Lever signalvei og kontrollpunkter en medelev kan gjenta.'),
    ], [refs.codesys]),

    chapter(2, 'Kabling, Ethernet og seriell buss', 'kabling-serie', '224–233 og 240–241', [
      'Skill mellom konnektor, elektrisk grensesnitt, topologi og protokoll.',
      'Koble PLS, HMI, I/O, sensor, aktuator og omformer i en nettverksskisse.',
      'Avgrens et kabelbrudd uten å endre andre virksomme forbindelser.',
    ], 'En ny tappestasjon får distribuert I/O over Ethernet og en omformer som skal prøves på en separat RS-485-gren.', [
      text('Kabelvei og signalmedium',
        'En databuss er en delt kommunikasjonsvei. I øvingen går hver Ethernet-forbindelse til en svitsjport. Svitsjen videresender Ethernet-rammer i det lokale nettet. I en totråds RS-485-buss ligger enhetene typisk langs et stampar. Signalets verdi leses fra spenningsforskjellen mellom lederne. Alltid bruk klemmenavn og polaritet fra produktets tegning.',
        'RS-232 brukes typisk punkt til punkt med ubalansert signal mot en felles referanse. RS-422 og RS-485 bruker differensialsignal. Vanlig RS-422 har én sender per lederpar. En RS-485-buss kan ha flere enheter, men i denne RTU-øvingen sender bare én om gangen. En D-sub-kontakt eller RJ45 forteller ikke alene hvilken standard eller pinneføring som gjelder.'),
      text('Terminering, avgrening og støy',
        'Terminering tilpasses kabelen og monteres normalt i de to fysiske endene av den aktuelle totrådsbussen. Den reduserer refleksjoner. Små avgreninger kan følge utstyrskravene, mens lange avgreninger og feil terminering kan gi ustabil kommunikasjon. Slike feil avhenger av lengde, hastighet og installasjon. Følg produktdokumentasjonen for kabel, skjerm, referanseleder, termineringsverdi og føringsvei.',
        'PoE leverer både data og strøm via Ethernet til kompatible enheter. En svitsj kan gi både en aktiv lenke og en separat strømtilførsel til et PoE-kamera. Kontroll av lenke alene forteller ikke om en Modbus-tjener eller prosessverdi virker.'),
      activity('topology', 'Koble den virtuelle tappestasjonen', [
        'Koble sensor og lampe til distribuert I/O med Digital I/O. Koble I/O, HMI og PLS til svitsjen med Ethernet. Koble PLS og omformer med RS-485.',
        'Kontroller forbindelsene. Legg så inn ett brudd i HMI-grenen og ett i I/O-grenen, hver for seg.',
      ], 'Hvilke funksjoner blir borte hvis det oppstår brudd mellom svitsj og PLS?', 'Noter hvilke deler som fortsatt har en forbindelse ved hvert brudd.', 'Forklar hvorfor Ethernet-forbindelsene og RS-485-grenen kan feile uavhengig av hverandre.'),
      text('Feilsøking fra fysisk tegn til telegram',
        'Sammenlign faktisk forbindelse med tegningen. Kontroller strøm, valgt port og synlig lenkestatus. Et brudd i én Ethernet-gren kan la de andre grenene virke. På en delt busstamme kan flere enheter miste kommunikasjon. Når den fysiske veien er på plass, går du videre til innstillinger og telegram.'),
      task('Arbeidsoppdrag · lever kabel- og portliste', [
        'Tegn Ethernet-stjerne, direkte I/O og totråds seriebuss. Merk hver ende, port og aktivitet som forsvinner ved brudd.',
        'Prøv ett simulert feil medium og ett brudd. Velg hvilken kontroll som skiller dem.',
      ], 'Lever kabelplan, resultat og begrunnelse. Sammenlign med faktisk dokumentert grensesnitt på skolebenken.'),
    ], [refs.wago, refs.ethernet]),

    chapter(3, 'IP-adresse, maske og nettverk', 'ipv4', '214–215 og 255–261', [
      'Forklar formålet med IPv4-adresse, prefiks, svitsj og gateway.',
      'Beregn nettadresse, kringkastingsadresse og vertsområde for /24, /25 og /26.',
      'Finn hvorfor to enheter på samme svitsj mangler IP-samband.',
    ], 'Et nytt HMI får strøm og lenke, men ser ingen PLS. Begge er koblet til samme svitsj i det isolerte øvingsnettet.', [
      text('Supplement · IPv4 er en logisk adresse',
        '4 oktetter med 8 bit gir 32 bit. En del av adressen beskriver nettet, resten beskriver verten i nettet. CIDR-prefikset forteller hvor mange bit fra venstre som tilhører nettet. /24 har masken 255.255.255.0. En svitsj kan sende rammer mellom porter, men gjør ikke to forskjellige IP-subnett til ett. En standard gateway er neste ruter når målet er utenfor lokalt subnett.',
        'Hvert endepunkt bruker sin egen maske for å avgjøre om målet er lokalt. Mismatchede masker kan gi at den ene enheten vurderer den andre som lokal, mens motsatt vei vurderes som ekstern. Den virtuelle benken har ingen gateway og forutsetter vanlig IPv4-unicast i /1 til /30.'),
      text('Regn ut subnettet',
        'Nettadresse = IPv4-adresse bitvis OG subnettmaske. En snarvei for /25 og /26 er å dele siste oktett i blokker. /25 har maske 255.255.255.128 og blokker på 128: 0–127 og 128–255. /26 har maske 255.255.255.192 og blokker på 64. Første adresse i hver blokk er nettadressen, og siste er kringkastingsadressen. Vertene ligger mellom dem.',
        'Eksempel · 192.168.10.141/26 ligger i blokka 128–191. Nettadressen er 192.168.10.128 og kringkasting er 192.168.10.191. Brukbare verter i oppgaven går fra .129 til .190, altså 62. Med /24 ligger samme adresse i 192.168.10.0/24 og har kringkasting på .255.'),
      activity('addressing', 'Prøv en adresseplan', [
        'Start med PLS 192.168.10.20/24 og HMI 192.168.10.30/24. Prøv planen.',
        'Sett PLS og HMI til /26, og HMI til 192.168.10.70. Prøv igjen. Bytt HMI til .50, deretter .20.',
      ], 'Hvilket resultat vil en aktiv kabel gi dersom adressene tilhører ulike subnett?', 'Skriv ned begge nettadressene og eventuell duplikatmelding.', 'Forklar forskjellen på kabelbrudd, duplikatadresse og ulikt subnett.'),
      text('Fra adresseplan til første sjekk',
        'Avklar adresse, maske, VLAN eller fysisk segment og gateway ut fra godkjent nettplan. Kontroller hver verdi på begge endepunkter. En fysisk lenke er nødvendig, men mislykket IP-prøve kan skyldes annet enn kabel. Vellykket IP-samband sier på sin side ingenting sikkert om tjenestens port, Modbus-funksjon eller register.'),
      task('Arbeidsoppdrag · planlegg to adresser etter panelbytte', [
        'PLS er 192.168.10.133/26. Gi HMI en egen vertadresse på samme subnett og oppgi nettadresse og kringkasting.',
        'Prøv også en konflikt og feil subnett. Rett feilen og gjenta samme kontroll med tilkoblet kabel.',
      ], 'Lever en IP-plan med en vellykket prøve, to feileksempler og forventet neste kontroll mot applikasjonen.'),
    ], [refs.ethernet]),

    chapter(4, 'Modbus TCP og registerkart', 'modbus-tcp', '252–253', [
      'Følg en Modbus TCP-forespørsel fra klient til tjener og tilbake.',
      'Velg funksjon, registerbank og offset fra et registerkart og regn om råverdi.',
      'Skill ugyldig register, avvist skriveverdi og manglende tjeneste.',
    ], 'HMI skal lese målt frekvens og vise riktig enhet. En tekniker må også kunne endre et settpunkt i en konstruert Modbus-tjener.', [
      text('Forespørsel og svar',
        'Modbus definerer hva en forespørsel spør etter, og hvordan svaret beskrives. I øvingen åpner klienten samband til tjenerens IPv4-adresse og TCP-port 502. Deretter sender den en Modbus-forespørsel. Modbus TCP-rammen har et MBAP-hode med blant annet transaksjons-ID, lengde og enhets-ID. Transaksjons-ID knytter svar til forespørsel. Enhets-ID kan brukes ved ruting gjennom en gateway. Følg dokumentasjonen for den konkrete tjeneren.',
        'PDU er innholdsdelen med funksjonskode og data. ADU er hele Modbus-meldingen, som i TCP inkluderer MBAP-hodet. Modbus TCP har ingen RTU-CRC i ADU-en. Simulatoren viser valg og respons i tabell fremfor rå nettverkstrafikk. Tjeneren finnes bare i denne nettlesersiden.'),
      text('Bruk registerbeskrivelsen',
        'Coils og discrete inputs er bitverdier. Holding- og input-registre er 16-bits ord. Funksjon 03 leser holding, 04 leser input, og 06 skriver ett holding-register. Bokas registereksempler forklarer protokollmønsteret. Registeret kan få et visningsnummer i manualen, som 40001. I øvingen er 40001 første holding-register og offset 0 i forespørselen. Dobbeltsjekk om verktøyet forventer visningsnummer eller offset.',
        'Et korrekt svar kan fremdeles tolkes feil. I registerkartet her er 370 teller × 0,1 Hz/teller = 37 Hz. Først velger du bank, deretter offset, til slutt datatype, skalering og enhet. Verdier over flere registre krever dokumentert ordrekkefølge. Ikke overfør øvingskartet til en omformer.'),
      activity('telegram', 'Send forespørsel til den fiktive tjeneren', [
        'Åpne kartet. Les input offset 0 med funksjon 04. Les holding offset 0 med funksjon 03 og sammenlign.',
        'Skriv 250 til holding offset 0 med funksjon 06 og les tilbake. Prøv offset 9, deretter gyldig offset med feil TCP-port.',
      ], 'Kan to registerbanker ha samme offset og gi ulike verdier?', 'Noter funksjon, offset, råverdi, respons og omregnet Hz når verdien har enheten Hz.', 'Forklar hvordan et unntakssvar bekrefter mer av kommunikasjonen enn et tidsavbrudd.'),
      text('Tolk utfallet før neste tiltak',
        'Når en tjener svarer med unntak 02, har den tolket forespørselen langt nok til å avvise adressen eller adressespennet. Ved manglende svar må du undersøke fysisk vei, IP, port og tjeneste. Modbus-unntak 03 gjelder ugyldig innhold i forespørselen, for eksempel når antall registre å lese er null. I modellen sperrer klienten lokalt verdier utenfor det fiktive settpunktområdet 0–500 teller før sending. Følg en vellykket skrivekvittering med uavhengig lesing og kontroll av forventet virkning.'),
      task('Arbeidsoppdrag · verifiser data til HMI', [
        'Lag et registerkart for fire øvingspunkter. Oppgi lesing eller skriving, offset, bank, datatype, skalering og enhet.',
        'Vis en godkjent lesing, en skriveprøve med tilbakeavlesing og én kontroll av feil funksjon eller bank. Bruk bare øvingsenheten til skriving.',
      ], 'Lever en protokoll med forespørsel, respons, tolket verdi og hvilken observasjon som støtter konklusjonen.'),
    ], [refs.tcp, refs.input, refs.write, refs.transport]),

    chapter(5, 'Modbus RTU og RS-485', 'modbus-rtu', '226–232 og 252–253', [
      'Still en virtuell klient inn mot en seriell Modbus-enhet.',
      'Forklar enhetsadresse, baudrate, paritet, stoppbiter og CRC.',
      'Skill kabelbrudd, innstillingsfeil, adressefeil og registerfeil.',
    ], 'På en pakkemaskin svarer en omformer på statuslesing når seriell port, fysiske forbindelser og Modbus-adresse er i orden. Ved utskifting av enhet må innstillingene kontrolleres.', [
      text('Én seriell forespørsel om gangen',
        'RS-485 beskriver den elektriske overføringen. Modbus RTU beskriver seriell innramming og innhold. Klienten spør en enhet ved adresse, og bare den valgte enheten svarer ved normal unicast. Adressen ligger sammen med funksjon og data i rammen. CRC-16 brukes til å oppdage overføringsfeil. Seriell adresse 0 er reservert for kringkasting uten svar. Prøven bruker bare adresser 1–247 og selektiv trafikk.',
        'Både datahastighet og tegnformat må stemme. I 8E1 kommer ett startbit, åtte databiter, én bit for lik paritet og ett stoppbit. Det er 11 bit på linja per tegn. Ved 19 200 bit/s tar åtte slike tegn 8 × 11 / 19 200 s, omtrent 4,58 ms. Ventetid, stilleperioder og behandling kommer i tillegg. Baud og bit/s sammenfaller for denne binære linjekodingen.'),
      text('Utstyr i Stord-øvingen',
        'WAGO viser Modbus RTU på seriegrensesnittet til CC100 751-9301 i et eget produsenteksempel. Det eksemplet bruker Node-RED med energimåler. WAGO dokumenterer CODESYS 3 fra firmware 23 for CC100. I et CODESYS-prosjekt må du velge skolens faktiske enhetsbeskrivelse, serieport, tilgjengelige Modbus-komponent og korrekt rolle. En port i maskinvaren beviser ikke hvilke protokoller prosjektet har aktivert.',
        'Den åpne driveren pymx2 gir et eksempel på Modbus over RS-485 med Omron MX2. Før en fysisk økt sjekker du eksakt 3G3MX2-variant, terminaltegning, firmware, hvilken kommando- eller referansekilde som er valgt og registerkartet for den modellen. Ethernet via separat grensesnitt eller gateway må bekreftes for installasjonen. Øvings-ID 7, 19 200 baud, 8E1 og øvingsregister brukes kun i simulatoren.'),
      activity('telegram', 'Feilsøk en seriell respons', [
        'Send først 04 til ID 7, offset 0. Bytt mål-ID til 8 og prøv igjen. Sett ID til 7 før du endrer baudrate.',
        'Gjenopprett baudrate og rammeoppsett. Prøv så brudd og feil terminering, én endring om gangen.',
        'Med korrekt samband, be om offset 10. Sammenlign responsen med tidsavbruddene.',
      ], 'Vil tjeneren svare med et Modbus-unntak hvis klienten spør feil enhetsadresse?', 'Loggfør først godkjent prøve og deretter hvilken observasjon hver feil gir.', 'Forklar hvordan unntak, feil ramme og uteblitt svar leder til ulike kontroller.', { serial: true }),
      text('Sjekk fysisk og logisk i riktig rekkefølge',
        'Bruk tegning, tilgjengelig lenkeinformasjonsgrunnlag og serieoppsett på begge sider. Dobbeltsjekk unike adresser og sammenfallende baud, paritet og stoppbiter. En CRC-feil peker på en ugyldig ramme og gir grunn til å undersøke fysisk signal eller serieparametere. I øvingen viser et langt strekk med feil terminering en konstruert CRC-feil. Virkelige feil kan være sporadiske og avhenge av installasjonen.'),
      task('Arbeidsoppdrag · bytte omformer på benken', [
        'Lag en kontrollplan for å finne port, klemmer, ID, baud, tegnformat og statusregister fra dokumentasjonen.',
        'Prøv korrekt oppsett, én adressefeil og ett kabelbrudd i simulatoren. Gjenta godkjent statuslesing etter hver retting.',
      ], 'Skriv før- og ettertabell i en skiftrapport. Angi hva som må sammenlignes med fysisk utstyr.'),
    ], [refs.wago, refs.codesys, refs.mx2, refs.transport]),

    chapter(6, 'Velg protokoll for felt og bygg', 'protokollvalg', '233–259', [
      'Velg kommunikasjonsløsning fra krav til data, medium, komponenter og oppdatering.',
      'Sammenlign feltprotokoller, industrielt Ethernet og bygg- eller boligprotokoller.',
      'Forklar hvorfor lik kabel eller markedsnavn ikke sikrer interoperabilitet.',
    ], 'Samme industribygg har et hurtig transportbånd, smarte feltsensorer, et ventilasjonsanlegg og belysning. Krav og utstyr avgjør hvordan de knyttes sammen.', [
      text('Felt og maskin',
        'AS-i brukes blant annet for sensor- og aktuatorsignaler langs en buss, der én styringsenhet spør feltenhetene. IO-Link er punkt til punkt fra en masterport til én enhet, og kan gi prosessdata, parametere og diagnostikk. En IO-Link-master kan gi enhetene vei videre til et industrielt nett.',
        'Boka viser en AS-i-løsning der overvåkede sikkerhetsenheter og en sikkerhetsmonitor inngår i en egen sikkerhetsfunksjon. Å overføre vanlig sensorstatus på en buss gir i seg selv ingen dokumentasjon på sikkerhetsytelse. Ved valg av løsning må krav, komponenter og hele sikkerhetsfunksjonen vurderes samlet.',
        'PROFIBUS DP er en feltbuss for blant annet distribuert I/O. PROFIBUS PA og FOUNDATION Fieldbus H1 er løsninger for prosessfeltinstrumenter med egen fysisk installasjon. I prosess brukes også HART, der digital kommunikasjon kan legges oppå et 4–20 mA-signal. En installasjon kan kombinere flere av disse. En systemport eller kobler må forstå både data og grensesnitt på hver side.'),
      text('Industrielt Ethernet',
        'PROFINET og EtherCAT bruker Ethernet-teknologi, med ulike kommunikasjonsregler for industrielle behov. PROFINET brukes til sykliske I/O-data og diagnostikk. EtherCAT behandler data i en ramme mens den passerer nodene og kan synkronisere enheter. Samme plugg betyr ikke at protokollene kan snakke direkte med hverandre. Ethernet-APL er et fysisk lag for industrielt Ethernet over enkeltpar i prosessanlegg. Det sier ikke alene hvilken applikasjonsprotokoll som brukes.',
        'Modbus TCP gir enkel adresse- og registerbasert utveksling. Valg til en rask maskinakse må ta hensyn til tidskrav, synkronisering og produktstøtte. Et protokollnavn gir ingen garanti for en bestemt syklustid.'),
      text('Bygg og bolig',
        'BACnet brukes til samhandling i bygg, for eksempel for ventilasjon. Det beskriver objekter, egenskaper og tjenester. KNX brukes til tekniske funksjoner som lys, varme og solskjerming. DALI retter seg mot lysstyring, der adressering og grupper gjør styring fleksibel. Et SD-anlegg kan knytte sammen undersentraler via systemporter. En integrator må dokumentere hvilken verdi, enhet og funksjon som faktisk krysser grensen.',
        'Z-Wave og Zigbee finnes i smarte boliger. Thread er et IP-basert nettverk for enheter med lavt effektbehov, mens Matter beskriver samhandling på applikasjonsnivå og kan bruke Thread, Wi-Fi eller Ethernet. Dette viser hvorfor et fysisk medium, et nettverk og en applikasjonsprotokoll bør beskrives hver for seg.'),
      activity('compare', 'Velg protokoll til arbeidsordren', [
        'Prøv først diagnostikk på en smart sensorport. Bytt så til belysning og til syklisk bevegelse.',
        'Sammenlign hva som kreves av en ny prosessfeltgiver og en omformer med dokumentert seriell registerlesing.',
      ], 'Hvilke krav står igjen selv om begge enhetene har RJ45?', 'Noter krav, valg og én avgrensning for tre arbeidsordrer.', 'Begrunn valgene ut fra funksjon og utstyr fremfor bare kabelform.'),
      task('Arbeidsoppdrag · utvid et produksjonsbygg', [
        'Foreslå en løsning til to gamle feltinstrumenter, én ny smart sensor, en maskincelle og ventilasjonsstyring.',
        'Velg ett avsnitt å feilsøke. Dokumenter nødvendig enhetsbeskrivelse, de data som skal sjekkes og hva som er godkjent svar.',
      ], 'Lever sammenligning med forutsetninger og én interoperabilitetsprøve.'),
    ], [refs.matter]),

    chapter(7, 'Fra feltdata til produksjonsdata', 'systemarkitektur', '260–267', [
      'Skill klient/tjener fra utgiver/abonnent og forklar anvendelsen av OPC UA og MQTT.',
      'Plasser felt, PLS, SCADA, MES, ERP og Edge i en dataflyt.',
      'Forsøk å gjenfinne fersk verdi og skille tap av historikk fra lokal driftsfeil.',
    ], 'Tappelinjen styrer flaskene lokalt. Produksjonsoppfølgingen trenger antall enheter og kvalitetsstatus, mens bedriften trenger ordretall og vareflyt.', [
      text('Datamønstre og betydning',
        'Med klient/tjener leser en klient en bestemt verdi eller tjeneste fra en tjener. OPC UA kan modellere data som noder med struktur, datatype og metadata. OPC UA har flere kommunikasjonsmønstre, blant annet klient/tjener og PubSub. Utstyrsstøtte, datamodell og valgt sikkerhetsoppsett avgjør hva som faktisk kan brukes.',
        'Med MQTT publiserer en utgiver meldinger til emner hos en meldingsformidler. Abonnenter velger emner de vil motta. En utgiver trenger ikke å kjenne alle abonnenter. Oppdatering kan være periodisk eller ved en endring. AMQP er en annen meldingsstandard og kan blant annet brukes med meldingskøer. TSN er en familie av standarder for tidsfølsom trafikk over Ethernet. TSN erstatter ikke datamodellen.'),
      text('Hvor behandles dataene?',
        'PLS styrer lokal prosess, HMI og SCADA presenterer status og historikk, MES følger produksjon og sporbarhet, og ERP følger blant annet ordre og ressursplanlegging. PLM beskriver produktets livsløp, mens ALM gjelder applikasjoner og programvare. Produksjonsdata kan oppsummeres før de sendes videre.',
        'Edge betyr databehandling nær utstyret. En lokal tjeneste kan regne ut flasketall per minutt og videresende bare en oppsummering. Fog kan legge inn et mellomnivå før sentrale systemer. Sammenlign ferskhet, tid og datakvalitet før du trekker konklusjon fra en fjernvisning. En digital tvilling eller maskinlæringsmodell trenger gyldige og relevante data for å gi en brukbar vurdering.'),
      activity('architecture', 'Følg ett produksjonstall', [
        'Send en verdi i klient/tjener-modus. Bytt til utgiver/abonnent og prøv et emne som ikke stemmer.',
        'Velg riktig emne og oppdater historikken. Bryt forbindelsen, endre lokalt tall og send på nytt.',
      ], 'Kan PLS-telleren endre seg selv om produksjonshistorikken står stille?', 'Noter råverdi, fjernverdi og om verdien er fersk.', 'Forklar hvor du sjekker node eller emne før du leter etter en fysisk prosessfeil.'),
      text('Digital sikkerhet i drift',
        'Skill nettsoner etter oppgave. La bare dokumentert, nødvendig dataflyt passere mellom produksjon og øvrige systemer. Gi kontoer bare de rettighetene de trenger. TLS kan beskytte en forbindelse mot avlytting og endring, og sertifikater kan bekrefte identitet når de valideres. Det erstatter verken en sikkerhetsvurdering eller valg av riktige operatørrettigheter.'),
      task('Arbeidsoppdrag · dokumenter produksjonstall til MES', [
        'Tegn dataflyten fra fotocelle til lokal teller, operatørbilde og MES. Oppgi hvor verdi, enhet, tidsstempel og kvalitet settes.',
        'Prøv feil emne eller node og deretter forbindelsesbrudd. Planlegg lokal visning hvis fjernverdien er foreldet.',
      ], 'Lever en dataliste og en sammenligning av tre kjøringer. Beskriv hvem som trenger lesetilgang.'),
    ], [refs.opc, refs.mqtt]),

    chapter(8, 'HMI, alarmer og sikkerhet', 'hmi-sikkerhet', '268–277', [
      'Skill driftsalarm, kvittering, normaltilstand og uavhengig sikkerhetsutkobling.',
      'Tolk en hendelseslogg og vis foreldede data tydelig.',
      'Forklar hva støttesystemer og fjernstyring gjør for drift og situasjonsforståelse.',
    ], 'Ved unormal temperatur på tappelinjen må operatøren se både hvor alarmen kom fra og om prosessen fortsatt er unormal. Et eget sikkerhetssystem kan gi separat utkoblingsstatus.', [
      text('Operatørbilde ved normal drift og feil',
        'Et godt HMI viser verdi, enhet, tilstand, alarm og hva operatøren bør undersøke. Prioriter alarmer etter konsekvens og handling. Bruk tekst eller symbol i tillegg til farge. Logg tid og kilde, slik at første hendelse kan skilles fra følgehendelser. Bruk layout som kan leses uten å måtte sammenligne mange like skjermbilder.',
        'Når operatøren kvitterer, registreres at alarmen er sett. Tilstanden kan fortsatt være aktiv. Retur til normal, kvittering og eventuell reset er ulike hendelser. Hvis forbindelsen til HMI faller bort, skal gammel verdi kunne identifiseres som foreldet eller skjules etter anleggets design.'),
      text('Uavhengig sikkerhet og støttesystemer',
        'Et sikkerhetsinstrumentert system (SIS) kan iverksette en bestemt sikkerhetsfunksjon parallelt med vanlig prosesskontroll. Sikkerhetsfunksjoner og gjenstart må vurderes for anlegget. En ordinær HMI-knapp eller driftsstatus beviser ikke at maskinen er sikker. En årsak–virkning-matrise beskriver hva som forventes å bli utløst ved en definert hendelse. En logg kan vise rekkefølgen i en kjede av hendelser.',
        'Med 2-av-3-stemming i en teoretisk modell blir vilkåret oppfylt når minst to av tre detektorer melder samme tilstand. Valg av detektorer, håndtering av detektorfeil og faktisk utkobling må beskrives i anleggets sikkerhetsdokumentasjon.',
        'PAGA gir høyttalermeldinger og generell alarm. Intercom brukes til samband mellom operatør og feltpersonell. CCTV kan gi situasjonsbilder. En ROV fjernstyres av en operatør. En AUV utfører en planlagt undervannsoppgave med større selvstendighet. Avklar funksjon ved kommunikasjonstap og hvem som har ansvar for inngrep.'),
      safety('Laboratoriet viser simulerte data. Planlegg fysisk arbeid med lærer og godkjent arbeidsmåte. Sikkerhetsfunksjoner beskrives og kontrolleres i henhold til anleggets dokumentasjon.'),
      activity('alarms', 'Kjør alarm → kvitter → normal', [
        'Spill av høy temperatur. Kvitter på HMI og les status. Gå så til normal temperatur.',
        'Prøv simulert sikkerhetsutkobling. Kvitter på HMI. Spill av normal og prøv deretter separat reset i modellen.',
        'Prøv HMI-brudd og se hvilke observasjoner som er utilgjengelige for operatøren.',
      ], 'Vil kvittering av alarmen fjerne den aktive feiltilstanden?', 'Registrer steg for alarm, kvittering, normalisering og separat reset.', 'Forklar forskjellen mellom det en operatør har sett, det prosessen viser og det sikkerhetsfunksjonen har gjort.'),
      text('Avgrens første hendelse',
        'Ved mange meldinger, sorter etter tidspunkt og sammenlign med uavhengig måling eller godkjent hendelseslogg. En status som sluttet å endre seg samtidig med nettbrudd må kontrolleres før den brukes som prosessverdi. Test returen til normal og kontrollert gjenopptak etter den definerte prosedyren.'),
      task('Arbeidsoppdrag · utform HMI for tre hendelser', [
        'Skisser hvordan normal temperatur, aktiv alarm og brutt kommunikasjon vises med tekst, enhet og tidsstempel.',
        'Prøv alarm, kvittering, retur til normal og separat øvingsreset. Sett dem i riktig rekkefølge i loggen.',
      ], 'Lever en visningsskisse og funksjonsprøve med status og ansvar ved hvert steg.'),
    ]),

    chapter(9, 'Idriftsett og feilsøk tappelinjen', 'idriftsettelse', '214–223, 252–253 og 268–275', [
      'Planlegg merking, adresser, registerkart og akseptkriterier for et sammenkoblet anlegg.',
      'Bruk uavhengige kontrollpunkter til å rette kabel-, adresse- og skaleringsfeil.',
      'Dokumenter før- og etterverdier med enheter og gjenta funksjonsprøven.',
    ], 'Etter planlagt vedlikehold skal tappelinjen overleveres. HMI-PC, WAGO PLS og distribuert I/O står på Ethernet i øvingen. PLS leser status fra den virtuelle omformeren over RS-485.', [
      text('Arbeidsordre og kriterier',
        'Oppgi enheter og roller, fysisk port, nettadresse og maske, serie-ID og innstillinger, register og datatype, forventet råverdi og enhet på HMI. I øvingen er PLS på 192.168.10.20/24, HMI på 192.168.10.30/24 og omformerens seriemål ID 7. Den skisserte omformeren gir 370 teller i en konstruert måleverdi. Akseptanse er fersk visning 37 Hz og gyldig respons på begge sambandsledd.',
        'På skolebenken identifiserer du nøyaktig WAGO CC100-varenummer, CODESYS-mål, omformerens type og fastvare, panelmodell og I/O-stasjonens protokoller. Sammenlign prosjektets faktisk aktiverte roller mot manualen. Start med dokumentert lese- og visningsprøve. Ev. kommandoer og fysisk funksjonstest avklares med lærer.'),
      text('Kontroller ett ledd av gangen',
        'Følg serien fra RS-485 til PLS-verdi, deretter fra PLS over Ethernet til HMI. Tidsavbrudd fra omformeren gir en egen seriegren å sjekke. Hvis PLS allerede leser 370 teller og operatørbildet er utilgjengelig, sjekk Ethernet/IP eller HMI-tilgang. Hvis HMI får 370 teller ferskt, men viser 370 Hz, sjekk om skaleringsfaktoren 0,1 Hz/teller er riktig brukt.',
        'En endring skal kunne etterprøves ved samme målepunkt, modus og kriterium. Loggfør førverdi og prøve etter tiltak. Gjenopprett oppsettet som var godkjent, og test nylig endrede deler og avhengigheter før overlevering.'),
      activity('commissioning', 'Idriftsett og prøv fire feilbilder', [
        'Velg en arbeidsordre. Kjør prøve og les forventet og observert for alle ledd.',
        'Noter første avvik. Endre bare den innstillingen eller forbindelsen som forklarer observasjonen.',
        'Gjenta samme prøve. Fortsett til de fire ulike arbeidsordrene er dokumentert.',
      ], 'Hvilke to observasjoner skiller et RTU-adresseproblem fra feil HMI-maske?', 'Noter hvilken verdi som var gyldig sist, hvor den forsvant og hva HMI viser etter retting.', 'Begrunn hvordan den gjentatte prøven viser at akkurat det observerte avviket er borte.'),
      task('Industrioppdrag · overlever tappelinjen til neste skift', [
        'Lever en skisse og en konfigurasjonstabell for PLS, HMI, omformer, svitsj, I/O, sensor og lampe.',
        'Beskriv kontrollert oppstart, forventet respons og resultat ved de fire simulerte feilene. Knytt tiltak til første avvik.',
        'Ta med ny prøve etter tiltak, resterende fysisk kontroll og hvordan anlegget gis tilbake til ansvarlig lærer eller operatør.',
      ], 'Skriv rapporten slik at en medelev kan gjennomføre samme prøve og bedømme om kriteriet er nådd.'),
    ], [refs.wago, refs.codesys, refs.ethernet, refs.tcp]),
  ];
})();
