'use strict';

const SystemModels = (() => {
  const { formatNumber } = AutoLabUI;
  const node = (tag, text = '', className = '') => {
    const element = document.createElement(tag);
    element.textContent = text;
    if (className) element.className = className;
    return element;
  };

  function table(title, columns, rows = []) {
    const element = node('table', '', 'net-table');
    const stackOnMobile = columns.length > 2;
    if (stackOnMobile) {
      element.classList.add('net-table-stack');
      element.setAttribute('role', 'table');
    }
    element.createCaption().textContent = title;
    const header = element.createTHead().insertRow();
    for (const name of columns) {
      const cell = node('th', name);
      cell.scope = 'col';
      header.append(cell);
    }
    element.createTBody();
    for (const row of rows) appendTableRow(element, columns, row);
    return element;
  }

  function appendTableRow(table, columns, values) {
    const line = table.tBodies[0].insertRow();
    const stackOnMobile = columns.length > 2;
    if (stackOnMobile) line.setAttribute('role', 'row');
    values.forEach((value, index) => {
      const cell = line.insertCell();
      if (stackOnMobile) {
        const label = node('span', columns[index], 'net-table-label');
        label.setAttribute('aria-hidden', 'true');
        cell.setAttribute('role', 'cell');
        cell.append(label);
      }
      cell.append(document.createTextNode(value));
    });
  }

  function diagram(title, labels) {
    const figure = node('figure', '', 'network-figure');
    const list = node('ol', '', 'network-steps');
    figure.append(node('figcaption', title), list);
    const items = labels.map(label => node('li', label));
    list.append(...items);
    return {
      figure,
      trace(active = [], fault = -1) {
        items.forEach((item, index) => {
          item.dataset.active = String(active.includes(index));
          item.dataset.fault = String(index === fault);
        });
      },
    };
  }

  function lab(host, signal) {
    const panel = node('div', '', 'network-panel');
    const controls = node('div', '', 'model-controls');
    const actions = node('div', '', 'lab-row');
    const status = node('div', '', 'net-result');
    status.setAttribute('role', 'status');
    panel.append(controls, actions, status);
    host.append(panel);

    function field(label, input) {
      const wrapper = node('label', '', 'model-control');
      const caption = node('span', label);
      caption.id = 'network-control-' + controls.children.length;
      input.setAttribute('aria-labelledby', caption.id);
      wrapper.append(caption, input);
      controls.append(wrapper);
      return input;
    }
    function select(label, options, value = options[0][0]) {
      const input = node('select');
      for (const [key, name] of options) {
        const option = node('option', name);
        option.value = key;
        input.append(option);
      }
      input.value = value;
      return field(label, input);
    }
    function input(label, value, inputmode = 'text') {
      const box = node('input');
      box.value = value;
      box.inputMode = inputmode;
      box.autocomplete = 'off';
      box.spellcheck = false;
      return field(label, box);
    }
    function button(label, action) {
      const element = node('button', label, 'secondary');
      element.type = 'button';
      element.addEventListener('click', action, { signal });
      actions.append(element);
      return element;
    }
    const results = rows => status.replaceChildren(...rows.map(text => node('div', text)));
    return { panel, controls, select, input, button, results };
  }

  const connection = [['on', 'Tilkoblet'], ['off', 'Brudd']];
  const enabled = field => field.value === 'on';

  function signals(host, { signal }) {
    const ui = lab(host, signal);
    const object = ui.select('Flaske foran sensor', [['yes', 'Ja'], ['no', 'Nei']]);
    const permission = ui.select('Startvilkår i PLS', [['yes', 'Oppfylt'], ['no', 'Mangler']]);
    const mode = ui.select('Teori i praksis', [['sequence', 'Sekvensstyring'], ['level', 'Lukket nivåsløyfe']]);
    const actual = ui.select('Målt nivå i tank', [['35', '35 %'], ['55', '55 %'], ['75', '75 %']], '35');
    const hmi = ui.select('HMI-lenke', connection);
    const path = diagram('Signalvei i tappelinjen', ['Feltmåling', 'Inngang', 'PLS', 'Pådrag', 'HMI']);
    ui.panel.prepend(path.figure);
    ui.button('Kjør ett styresteg', () => {
      const automatic = mode.value === 'level';
      const allow = permission.value === 'yes';
      const bottle = object.value === 'yes';
      const error = 55 - Number(actual.value);
      const output = !allow ? 'Stoppvilkår aktivt' : automatic
        ? 'Ventilkommando ' + (40 + error) + ' %'
        : bottle ? 'Tappeventil på' : 'Tappeventil av';
      path.trace(enabled(hmi) ? [0, 1, 2, 3, 4] : [0, 1, 2, 3], enabled(hmi) ? -1 : 4);
      const measure = automatic ? 'AI: ' + actual.value + ' % · avvik: ' + error + ' prosentpoeng' : 'DI: ' + Number(bottle);
      ui.results([measure, 'PLS beregner: ' + output, enabled(hmi) ? 'HMI mottar ny status.' : 'HMI-status er foreldet. Lokal PLS kjører fortsatt i denne modellen.']);
    });
  }

  function topology(host, { signal }) {
    const ui = lab(host, signal);
    const media = [['none', 'Frakoblet'], ['io', 'Digital I/O'], ['eth', 'Ethernet'], ['serial', 'RS-485']];
    const edges = [
      ['Sensor → distribuert I/O', 'io'], ['Distribuert I/O → svitsj', 'eth'],
      ['Svitsj → WAGO PLS', 'eth'], ['HMI → svitsj', 'eth'], ['WAGO PLS → omformer', 'serial'],
      ['Distribuert I/O → indikatorlampe', 'io'],
    ];
    const inputs = edges.map(([label]) => ui.select(label, media));
    const breaks = ui.select('Kabelbrudd i øvingsanlegget', [['none', 'Ingen'], ...edges.map(([label], i) => [String(i), label])]);
    const path = diagram('Noder i øvingsanlegget', ['Sensor og lampe', 'Distribuert I/O', 'Svitsj', 'WAGO PLS', 'Omformer']);
    ui.panel.prepend(path.figure);
    ui.button('Kontroller forbindelsene', () => {
      const observations = edges.map(([label, expected], i) => {
        const word = inputs[i].value === 'none' ? 'Frakoblet'
          : inputs[i].value !== expected ? 'Feil medium'
            : breaks.value === String(i) ? 'Kabelbrudd simulert' : 'Forbindelse OK';
        return [label, word];
      });
      const okay = index => observations[index][1] === 'Forbindelse OK';
      const failed = observations.findIndex((_, i) => !okay(i));
      const nodes = [0, 1, 2, 2, 4, 1];
      path.trace(failed < 0 ? [0, 1, 2, 3, 4] : [], failed < 0 ? -1 : nodes[failed]);
      ui.results([
        'Sensorverdi framme i PLS: ' + ([0, 1, 2].every(okay) ? 'ja' : 'nei'),
        'HMI når PLS: ' + ([2, 3].every(okay) ? 'ja' : 'nei') + ' · PLS-lenke til omformer: ' + (okay(4) ? 'ja' : 'nei'),
        'PLS-lenke til indikatorlampe: ' + ([1, 2, 5].every(okay) ? 'ja' : 'nei'),
      ]);
      output.replaceChildren(table('Lenke for lenke', ['Forbindelse', 'Kontroll'], observations));
    });
    const output = node('div');
    ui.panel.append(output);
  }

  function ipv4(text) {
    const parts = String(text).trim().split('.');
    if (parts.length !== 4 || parts.some(part => !/^(0|[1-9][0-9]{0,2})$/.test(part) || Number(part) > 255)) return null;
    return parts.reduce((value, part) => value * 256 + Number(part), 0);
  }

  const dotted = value => [24, 16, 8, 0].map(shift => (value >>> shift) & 255).join('.');
  function subnet(address, prefix) {
    const n = ipv4(address);
    const p = Number(prefix);
    if (n === null || !Number.isInteger(p) || p < 1 || p > 30) return null;
    const mask = (0xffffffff << (32 - p)) >>> 0;
    const network = (n & mask) >>> 0;
    const broadcast = (network | ~mask) >>> 0;
    return { n, mask, network, broadcast, host: n > network && n < broadcast };
  }
  function linkIpv4(a, prefixA, b, prefixB, link = true) {
    const left = subnet(a, prefixA);
    const right = subnet(b, prefixB);
    let code = 'ok';
    if (!left || !right) code = 'invalid';
    else if (!left.host || !right.host) code = 'reserved';
    else if (left.n === right.n) code = 'duplicate';
    else if (!link) code = 'link';
    else if (((right.n & left.mask) >>> 0) !== left.network || ((left.n & right.mask) >>> 0) !== right.network) code = 'subnet';
    return { code, left, right };
  }
  const ipMessages = {
    ok: 'Begge endepunktene ser den andre som lokal. Direkte IP-kommunikasjon er mulig i modellen.',
    invalid: 'Ugyldig IPv4-adresse eller prefiks. Øvingen bruker /1 til /30.',
    reserved: 'En av adressene er nett- eller kringkastingsadresse i sitt subnett.',
    duplicate: 'Begge endepunktene har samme IP-adresse. Gi hvert endepunkt sin egen vertadresse.',
    link: 'Modellen mangler fysisk Ethernet-lenke.',
    subnet: 'Minst ett endepunkt ser den andre som utenfor sitt subnett. Denne benken har ingen ruter.',
  };

  function addressing(host, { signal }) {
    const ui = lab(host, signal);
    const left = ui.input('PLS · IPv4-adresse', '192.168.10.20');
    const lp = ui.input('PLS · prefiks (uten /)', '24', 'numeric');
    const right = ui.input('HMI · IPv4-adresse', '192.168.10.30');
    const rp = ui.input('HMI · prefiks (uten /)', '24', 'numeric');
    const cable = ui.select('Ethernet-lenke', connection);
    const path = diagram('Direkte samband uten ruter', ['PLS', 'Svitsj', 'HMI']);
    ui.panel.prepend(path.figure);
    const output = node('div');
    ui.panel.append(output);
    ui.button('Prøv adresseplanen', () => {
      const result = linkIpv4(left.value, lp.value, right.value, rp.value, enabled(cable));
      const row = (label, net) => [label, net ? dotted(net.mask) : '—', net ? dotted(net.network) : '—', net ? dotted(net.broadcast) : '—'];
      output.replaceChildren(table('Beregnet fra hvert endepunkts maske',
        ['Endepunkt', 'Maske', 'Nettadresse', 'Kringkasting'], [row('PLS', result.left), row('HMI', result.right)]));
      path.trace(result.code === 'ok' ? [0, 1, 2] : [0], result.code === 'ok' ? -1 : 1);
      ui.results([ipMessages[result.code]]);
    });
  }

  const operations = [['03', '03 · Les holding-register'], ['04', '04 · Les input-register'], ['06', '06 · Skriv ett holding-register']];
  const registers = [
    ['Holding', '0 · 40001', 'Øvingssettpunkt · 0–500 teller'],
    ['Holding', '1 · 40002', 'Maksgrense · fast 500 teller i modellen'],
    ['Input', '0 · 30001', 'Målt frekvens · fast 370 teller'],
    ['Input', '1 · 30002', 'Statusord · fast 1'],
  ];
  const exception = {
    '01': 'Unntak 01 · funksjonen støttes ikke.',
    '02': 'Unntak 02 · adressen kan ikke brukes med denne funksjonen.',
    '03': 'Unntak 03 · datafeltet i forespørselen er ugyldig.',
  };
  function modbus(operation, offset, value, setpoint) {
    if (!operations.some(([code]) => code === operation)) return { exception: '01' };
    if (offset !== 0 && offset !== 1) return { exception: '02' };
    if (operation === '04') return { value: offset === 0 ? 370 : 1 };
    if (operation === '03') return { value: offset === 0 ? setpoint : 500 };
    if (offset !== 0) return { exception: '02' };
    if (!Number.isInteger(value) || value < 0 || value > 65535) return { exception: '03' };
    return { value, setpoint: value };
  }

  function whole(value) {
    return /^[0-9]+$/.test(String(value).trim()) ? Number(value) : NaN;
  }
  const serialSpeeds = [['9600', '9 600 baud'], ['19200', '19 200 baud'], ['38400', '38 400 baud']];
  const serialFrames = [['8E1', '8E1 · 8 data, lik paritet, 1 stopp'], ['8N2', '8N2 · 8 data, ingen paritet, 2 stopp'], ['8O1', '8O1 · 8 data, ulik paritet, 1 stopp']];
  const serialMessages = {
    cable: 'Tidsavbrudd · ingen respons i modellen når det er brudd i bussen.',
    settings: 'Tidsavbrudd · sender og mottaker tolker tegn ulikt. Kontroller hastighet og rammeoppsett.',
    unit: 'Tidsavbrudd · ingen deltaker har valgt enhetsadresse på denne bussen.',
    direction: 'Tidsavbrudd · differensialparet er snudd i øvingsmodellen. Kontroller utstyrstegningen.',
    termination: 'Ugyldig ramme · modellert CRC-feil i det lange strekket. Kontroller terminering og fysisk signal.',
  };
  function serialLink({ cable, framesMatch, speedMatch, address, unit, reversed, termination, long }) {
    if (!cable) return 'cable';
    if (!framesMatch || !speedMatch) return 'settings';
    if (address !== unit) return 'unit';
    if (reversed) return 'direction';
    if (long && termination !== 'both') return 'termination';
    return 'ok';
  }
  function telegram(host, { signal, config }) {
    const serial = config?.serial === true;
    const ui = lab(host, signal);
    const path = diagram(serial ? 'RTU på RS-485' : 'TCP på øvingsbenken',
      serial ? ['Klient spør', 'Serieledning', 'Enhet 7', 'Klient får svar'] : ['Klient spør', 'Ethernet / IP / TCP', 'Modbus-tjener', 'Klient får svar']);
    ui.panel.prepend(path.figure);
    const line = ui.select(serial ? 'RS-485-kabel' : 'Ethernet-kabel', connection);
    const func = ui.select('Modbus-funksjon', operations);
    const address = ui.input('Registernummer i meldingen (offset)', '0', 'numeric');
    const value = ui.input('Råverdi ved skriving (teller)', '250', 'numeric');
    let unit, baud, frame, pair, end, network, port;
    if (serial) {
      unit = ui.input('Klientens mål-ID', '7', 'numeric');
      baud = ui.select('Klientens baudrate', serialSpeeds, '19200');
      frame = ui.select('Klientens rammeoppsett', serialFrames);
      pair = ui.select('Differensialpar', [['correct', 'Som angitt i øvingstegningen'], ['reverse', 'Ledere byttet om']]);
      end = ui.select('Terminering · langt øvingsstrekk', [['both', 'I begge fysiske ender'], ['one', 'I én ende'], ['none', 'Ingen']]);
    } else {
      network = ui.input('Adresse til tjener (IPv4)', '192.168.10.40');
      port = ui.input('TCP-port', '502', 'numeric');
    }
    const output = node('div');
    let setpoint = 200;
    let transaction = 0;
    const log = node('ol', '', 'net-observation');
    const map = node('details');
    map.append(node('summary', 'Åpne det fiktive registerkartet'), table('Registerkart for øvingsenheten', ['Bank', 'Offset · visningsnummer', 'Innhold'], registers));
    ui.panel.append(map, output, log);
    ui.button('Send forespørsel', () => {
      const offset = whole(address.value);
      const written = whole(value.value);
      const addressTarget = serial ? whole(unit.value) : ipv4(network.value);
      if (!Number.isInteger(offset) || offset > 65535 ||
        (func.value === '06' && (!Number.isInteger(written) || written > 65535)) ||
        (serial ? !Number.isInteger(addressTarget) || addressTarget < 1 || addressTarget > 247
          : addressTarget === null || !Number.isInteger(whole(port.value)) || whole(port.value) < 1 || whole(port.value) > 65535)) {
        path.trace([], 0);
        output.replaceChildren();
        ui.results(['Ugyldig inndata i øvingen. Bruk offset og råverdi 0–65535, RTU-ID 1–247 eller gyldig IPv4 og port 1–65535.']);
        return;
      }
      if (func.value === '06' && offset === 0 && written > 500) {
        path.trace([], 0);
        output.replaceChildren();
        ui.results(['Skriving sperret lokalt. Øvingssettpunktet tillater 0–500 teller. Ingen forespørsel sendt.']);
        return;
      }
      transaction++;
      const hop = serial ? serialLink({
        cable: enabled(line), framesMatch: frame.value === '8E1', speedMatch: baud.value === '19200',
        address: addressTarget, unit: 7, reversed: pair.value === 'reverse', termination: end.value, long: true,
      }) : !enabled(line) ? 'cable' : network.value.trim() !== '192.168.10.40' ? 'ip' : whole(port.value) !== 502 ? 'port' : 'ok';
      const target = serial ? 'ID ' + unit.value : network.value.trim() + ':' + whole(port.value);
      const outer = serial ? 'Enhetsadresse og CRC-16' : 'MBAP · transaksjons-ID ' + transaction + ' · enhets-ID 1 i modellen';
      const request = 'Funksjon ' + func.value + ' · offset ' + offset + (func.value === '06' ? ' · råverdi ' + written : ' · 1 register');
      if (hop !== 'ok') {
        path.trace([0], 1);
        const failure = serial ? serialMessages[hop] : {
          cable: 'Ingen fysisk lenke. Tjeneren nås ikke.', ip: 'Ingen av øvingens tjeneradresser svarer på denne adressen.',
          port: 'IP peker på riktig vert, men Modbus-tjenesten i modellen lytter på port 502.',
        }[hop];
        output.replaceChildren(table('Forespørsel og observasjon', ['Mål', 'Forespørsel', 'Respons'], [[target, request, 'Ingen gyldig Modbus-respons']]));
        ui.results([failure]);
        return;
      }
      const reply = modbus(func.value, offset, written, setpoint);
      if (reply.setpoint !== undefined) setpoint = reply.setpoint;
      const response = reply.exception ? exception[reply.exception] : 'Råverdi ' + reply.value +
        (func.value === '06' ? ' · skrivekvittering' : ' · lesesvar');
      const scaled = !reply.exception && offset === 0 ? ' · frekvensverdi ' + formatNumber(reply.value / 10) + ' Hz' : '';
      path.trace([0, 1, 2, 3]);
      output.replaceChildren(table('Forespørsel og svar', ['Transport', 'Forespørsel', 'Respons'], [[outer, request, response]]));
      ui.results([response + scaled]);
      const item = node('li', target + ' · ' + request + ' · ' + response);
      log.prepend(item);
      if (log.children.length > 4) log.lastChild.remove();
    });
    ui.button('Nullstill forsøket', () => {
      setpoint = 200;
      transaction = 0;
      output.replaceChildren();
      log.replaceChildren();
      path.trace();
      ui.results([]);
    });
  }

  const protocolCases = [
    ['sensor', 'Les prosessdata og diagnostikk fra én digital sensorport', 'iolink', 'IO-Link gir toveis punkt-til-punkt mellom masterport og sensor.'],
    ['motion', 'Samordnet bevegelse på en maskin med installert EtherCAT-styring', 'ethercat', 'Velg en støttegodkjent EtherCAT-løsning for sykliske data og synkronisering.'],
    ['building', 'Utveksle ventilasjonsverdier og status på tvers av byggsystemer', 'bacnet', 'BACnet beskriver byggobjekter, egenskaper og tjenester.'],
    ['lighting', 'Grupper og dim armaturer på en lokal lysbuss', 'dali', 'DALI er utformet for kontroll av adresserbart belysningsutstyr.'],
    ['process', 'Utvid godkjent prosessfeltsegment med eksisterende FOUNDATION Fieldbus H1', 'fieldbus', 'Velg kompatibelt H1-utstyr med godkjent fysisk installasjon og integrasjon.'],
    ['retrofit', 'Hent noen få registerverdier fra en seriebasert omformer', 'rtu', 'Modbus RTU passer dersom utstyrets serieparametere, rolle og registerkart samsvarer.'],
  ];
  const protocols = [['iolink', 'IO-Link'], ['ethercat', 'EtherCAT'], ['bacnet', 'BACnet'], ['dali', 'DALI'], ['fieldbus', 'FOUNDATION Fieldbus H1'], ['rtu', 'Modbus RTU']];
  function compare(host, { signal }) {
    const ui = lab(host, signal);
    const need = ui.select('Arbeidsordre', protocolCases.map(([key, title]) => [key, title]));
    const choice = ui.select('Protokoll i skissen', protocols);
    const path = diagram('Begrunn et valg', ['Oppgave og data', 'Kompatibelt grensesnitt', 'Støttet protokoll', 'Funksjonsprøve']);
    ui.panel.prepend(path.figure);
    ui.button('Vurder valget', () => {
      const [, , expected, why] = protocolCases.find(([key]) => key === need.value);
      const okay = expected === choice.value;
      path.trace(okay ? [0, 1, 2, 3] : [0, 1], okay ? -1 : 2);
      ui.results([okay ? 'Passer de oppgitte kravene. ' + why : 'Valget passer ikke arbeidsordren. ' + why,
        'Kontroller så begge endepunkter, enhetsbeskrivelse og hvilke data som faktisk kan utveksles.']);
    });
  }

  function architecture(host, { signal }) {
    const ui = lab(host, signal);
    const mode = ui.select('Kommunikasjonsmønster', [['request', 'Klient spør tjener'], ['pub', 'Utgiver og abonnent via meldingsformidler']]);
    const sink = ui.select('Visning som skal motta verdien', [['aligned', 'Riktig node eller emne'], ['wrong', 'Annen node eller emne']]);
    const cloud = ui.select('Forbindelse til historikk', connection);
    const value = ui.select('Nytt lokalt antall flasker', [['12', '12 flasker'], ['18', '18 flasker'], ['27', '27 flasker']]);
    const path = diagram('Fra felt til produksjonsdata', ['Sensor', 'PLS', 'Edge / datatjeneste', 'Historikk / MES']);
    ui.panel.prepend(path.figure);
    let previous = 'Ingen gyldig fjernverdi';
    ui.button('Overfør ett datapunkt', () => {
      const target = sink.value === 'aligned';
      const transmitted = target && enabled(cloud);
      if (transmitted) previous = value.value + ' flasker';
      path.trace(transmitted ? [0, 1, 2, 3] : [0, 1, 2], transmitted ? -1 : 3);
      ui.results([
        'Lokal PLS: ' + value.value + ' flasker.',
        mode.value === 'request' ? 'Klient ba om en navngitt node. Tjeneren svarer med verdi eller status.'
          : 'Utgiver annonserte anlegg/tapping/antall. Abonnenten må abonnere på et samsvarende emne.',
        transmitted ? 'Historikk: ' + previous + ' (fersk).' : 'Historikk: ' + previous + ' (ikke oppdatert). ' +
          (target ? 'Forbindelsen er brutt.' : 'Adressen eller emnet stemmer ikke.'),
      ]);
    });
  }

  function alarms(host, { signal }) {
    const ui = lab(host, signal);
    const process = ui.select('Øvingshendelse', [['normal', 'Normal temperatur'], ['high', 'Høy temperatur'], ['trip', 'Simulert uavhengig sikkerhetsutkobling']]);
    const hmi = ui.select('Lenke til HMI', connection);
    const path = diagram('Tre separate observasjoner', ['Prosessverdi', 'Driftsalarm på HMI', 'Uavhengig sikkerhetsstatus']);
    ui.panel.prepend(path.figure);
    const events = node('ol', '', 'net-observation');
    events.setAttribute('aria-label', 'Hendelseslogg');
    ui.panel.append(events);
    let active = false, unacknowledged = false, tripped = false, tick = 0;
    function record(event) {
      events.prepend(node('li', 'Steg ' + ++tick + ' · ' + event));
      if (events.children.length > 6) events.lastChild.remove();
    }
    function show() {
      path.trace(enabled(hmi) ? [0, 1, 2] : [0, 2], enabled(hmi) ? -1 : 1);
      ui.results([
        enabled(hmi) ? 'HMI: ' + (active ? (unacknowledged ? 'Alarm aktiv og ikke kvittert.' : 'Alarm aktiv og kvittert.')
          : (unacknowledged ? 'Normal prosess · tidligere alarm avventer kvittering.' : 'Normal prosess.'))
          : 'HMI: status utilgjengelig. Siste verdi må merkes foreldet.',
        'Sikkerhetssystem (øvingssignal): ' + (tripped ? 'Utløst · separat reset kreves når årsaken er borte.' : 'Ingen aktiv utkobling.'),
      ]);
    }
    ui.button('Spill av hendelsen', () => {
      const high = process.value !== 'normal';
      if (high && !active) unacknowledged = true;
      active = high;
      if (process.value === 'trip') tripped = true;
      record(process.selectedOptions[0].text);
      show();
    });
    ui.button('Kvitter på HMI', () => {
      if (enabled(hmi)) { unacknowledged = false; record('Alarmkvittering'); }
      else record('Kvittering utilgjengelig');
      show();
    });
    ui.button('Prøv separat reset i modellen', () => {
      if (!active && tripped) { tripped = false; record('Sikkerhetsindikasjon nullstilt'); }
      else record('Reset ikke utført');
      show();
    });
    show();
  }

  function commissioning(host, { signal }) {
    const ui = lab(host, signal);
    const caseInput = ui.select('Arbeidsordre og symptom', [
      ['ip', 'Etter panelbytte · HMI viser utgått verdi'], ['cable', 'Etter kabelarbeid · ingen respons fra omformer'],
      ['id', 'Etter omformerbytte · ingen respons fra omformer'], ['scale', 'Etter programendring · 370 Hz på HMI'],
    ]);
    const mask = ui.select('HMI-adresse i konfigureringen', [['good', '192.168.10.30/24'], ['bad', '192.168.20.30/24']]);
    const wire = ui.select('RS-485-strekk', connection);
    const unit = ui.select('Mål-ID i PLS', [['7', '7'], ['8', '8']]);
    const scale = ui.select('Visning på HMI', [['10', 'Råverdi delt på 10'], ['1', 'Råverdi direkte']]);
    const path = diagram('Lesekontroll fra kilde til skjerm', ['Omformer · RTU', 'PLS · register 370', 'TCP · HMI', 'Visning i Hz']);
    ui.panel.prepend(path.figure);
    const output = node('div');
    ui.panel.append(output);
    function reset() {
      mask.value = caseInput.value === 'ip' ? 'bad' : 'good';
      wire.value = caseInput.value === 'cable' ? 'off' : 'on';
      unit.value = caseInput.value === 'id' ? '8' : '7';
      scale.value = caseInput.value === 'scale' ? '1' : '10';
      output.replaceChildren();
      path.trace();
      ui.results([]);
    }
    caseInput.addEventListener('change', reset, { signal });
    ui.button('Nullstill arbeidsordren', reset);
    ui.button('Kjør funksjonsprøve', () => {
      const ip = mask.value === 'good';
      const physical = enabled(wire);
      const rtu = physical && unit.value === '7';
      const reading = rtu && ip ? 370 / Number(scale.value) : null;
      const passed = reading === 37;
      const problem = !rtu ? 0 : !ip ? 2 : !passed ? 3 : -1;
      path.trace(passed ? [0, 1, 2, 3] : Array.from({ length: problem }, (_, i) => i), problem);
      output.replaceChildren(table('Protokoll for funksjonsprøve', ['Kontroll', 'Forventet', 'Observert'], [
        ['RS-485-strekk', 'Hel', physical ? 'Hel' : 'Brudd'],
        ['RTU-forespørsel', 'ID 7 og gyldig svar', 'ID ' + unit.value + (rtu ? ' · 370 teller' : ' · tidsavbrudd')],
        ['PLS → HMI', 'Samme subnett', ip ? 'Samband OK' : 'Uten ruter · ingen fersk verdi'],
        ['Panel HMI', '37 Hz · fersk', reading === null ? 'Utilgjengelig / foreldet' : formatNumber(reading) + ' Hz · fersk'],
      ]));
      ui.results([passed ? 'Funksjonsprøve bestått · kabel, leseoperasjon, IP og vist verdi stemmer.'
        : 'Prøven viser avvik. Følg den første overgangen der forventet og observert verdi skiller lag.']);
    });
    reset();
  }

  function evidence(host, { title, columns, rows, stepwise }, { review = false } = {}) {
    const wrapper = node('div', '', 'network-panel network-figure');
    const data = table(title, columns);
    wrapper.append(data);
    host.append(wrapper);
    let shown = 0;
    const append = () => appendTableRow(data, columns, rows[shown++]);
    if (!stepwise || review) {
      while (shown < rows.length) append();
      return;
    }
    append();
    const step = node('button', 'Vis neste målepunkt', 'secondary');
    step.type = 'button';
    const progress = node('p', 'Målepunkt 1 av ' + rows.length);
    progress.setAttribute('role', 'status');
    step.addEventListener('click', () => {
      append();
      progress.textContent = 'Målepunkt ' + shown + ' av ' + rows.length;
      step.disabled = shown === rows.length;
    });
    wrapper.append(step, progress);
  }

  const activities = { signals, topology, addressing, telegram, compare, architecture, alarms, commissioning };
  return { activities, evidence, ipv4, subnet, dotted, linkIpv4, modbus, serialLink };
})();
