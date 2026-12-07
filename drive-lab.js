'use strict';

const DriveLab = (() => {
  const { node, range, pick, metric, value } = DriveModels.controls;
  const fmt = AutoLabUI.formatNumber;

  function board(host, controls, readings, render) {
    const inputs = node('div', '', 'model-controls');
    inputs.append(...controls.map(control => control.field));
    const metrics = node('dl', '', 'model-metrics');
    metrics.append(...readings.map(reading => reading.cell));
    const explanation = node('p', '', 'model-explanation lab-status');
    explanation.setAttribute('role', 'status');
    host.append(inputs, metrics, explanation);
    const update = () => {
      controls.forEach(control => control.update?.());
      explanation.textContent = render();
    };
    return { inputs, metrics, explanation, update };
  }

  function listen(controls, update, signal) {
    for (const { input } of controls) input.addEventListener('input', update, { signal });
    update();
  }

  function button(label, action, signal) {
    const control = node('button', label, 'secondary');
    control.type = 'button';
    control.addEventListener('click', action, { signal });
    return control;
  }

  function application(host, { signal }) {
    const load = pick('Prosess', [['pump', 'Sentrifugalpumpe'], ['belt', 'Transportbånd'], ['lift', 'Løfteverk']], 'pump');
    const need = pick('Tiltak', [['speed', 'Endre hastighet'], ['ramp', 'Prioriter myk oppstart'], ['hold', 'Avklar last og brems']], 'speed');
    const outcome = metric('Vurdering', 'applicationResult');
    const goals = {
      pump: ['speed', 'Ved varierende vannbehov kan pumpens turtall tilpasses. Kontroller nødvendig trykk, vannmengde og minste tillatte turtall.'],
      belt: ['ramp', 'En roligere start begrenser rykk i transportbåndet. Last, friksjon og nødvendig startmoment må fortsatt vurderes.'],
      lift: ['hold', 'Lasten kan drive motoren under senking. Brems, laststyring og sikkerhet må avklares før omformer og innstillinger velges.'],
    };
    const view = board(host, [load, need], [outcome], () => {
      const [recommended, message] = goals[load.input.value];
      outcome.output.textContent = need.input.value === recommended ? 'Treffer hovedbehovet' : 'Undersøk hovedbehovet';
      return message;
    });
    listen([load, need], view.update, signal);
  }

  function profile(host, { signal }) {
    const frequency = range('Frekvens', 0, 70, 25, 'Hz');
    const torque = range('Antatt akselmoment', 0, 30, 15, 'Nm');
    const voltage = metric('Spenning i U/f-modellen', 'ufVoltage');
    const ratio = metric('Forholdet U/f', 'ufRatio');
    const power = metric('Beregnet akseleffekt', 'ufPower');
    const chart = node('canvas');
    chart.className = 'lab-chart';
    chart.setAttribute('role', 'img');
    const view = board(host, [frequency, torque], [voltage, ratio, power], () => {
      const f = Number(frequency.input.value);
      const m = Number(torque.input.value);
      const u = Math.min(400, 8 * f);
      // Four poles and fixed 4% slip as in the worked examples.
      const rpm = 30 * f * .96;
      voltage.output.textContent = value(u, 'V');
      ratio.output.textContent = f ? value(u / f, 'V/Hz') : 'Udefinert ved 0 Hz';
      power.output.textContent = value(m * 2 * Math.PI * rpm / 60 / 1000, 'kW');
      chart.setAttribute('aria-label', 'U/f-kurve fra 0 til 70 Hz, spenning når 400 V ved 50 Hz. Markør ved ' + f + ' Hz.');
      plotProfile(chart, f, u);
      if (!f) return 'Ved 0 Hz viser modellen 0 V og 0 kW. Forholdet U/f er udefinert.';
      return f > 50
        ? 'Spenningsgrensen er nådd. Lavere U/f gir svakere felt og normalt mindre tilgjengelig moment. Momentet i effektregnestykket er en antakelse og må kontrolleres.'
        : 'Spenningen følger frekvensen i modellen. Ved fast antatt moment øker akseleffekten med akselhastigheten.';
    });
    view.inputs.after(chart);
    window.addEventListener('resize', view.update, { signal });
    listen([frequency, torque], view.update, signal);
  }

  function plotProfile(canvas, f, u) {
    const width = Math.max(180, canvas.clientWidth);
    const height = 166;
    const density = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = width * density;
    canvas.height = height * density;
    const context = canvas.getContext('2d');
    context.setTransform(density, 0, 0, density, 0, 0);
    const x = hz => 43 + hz / 70 * (width - 57);
    const y = volts => 126 - volts / 400 * 103;
    context.font = '12px system-ui';
    context.fillStyle = '#253e50';
    context.strokeStyle = '#526d81';
    context.beginPath();
    context.moveTo(x(0), y(400));
    context.lineTo(x(0), y(0));
    context.lineTo(x(70), y(0));
    context.stroke();
    context.fillText('400 V', 2, y(400) + 4);
    context.fillText('0', x(0) - 4, 144);
    context.fillText('50', x(50) - 6, 144);
    context.fillText('70 Hz', x(70) - 34, 144);
    context.strokeStyle = '#006c62';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(x(0), y(0));
    context.lineTo(x(50), y(400));
    context.lineTo(x(70), y(400));
    context.stroke();
    context.fillStyle = '#a84d17';
    context.beginPath();
    context.arc(x(f), y(u), 5, 0, 2 * Math.PI);
    context.fill();
  }

  function emc(host, { signal }) {
    const path = pick('Kabelføring', [['near', 'Motorkabel parallelt med signalkabel'], ['split', 'Adskilte kabelveier']], 'near');
    const screen = pick('Skjerm i øvingsoppsettet', [['poor', 'Dårlig høyfrekvent kontakt'], ['good', 'God forbindelse etter manualen']], 'poor');
    const output = metric('Anslått støyfare', 'emcRisk');
    const view = board(host, [path, screen], [output], () => {
      const risks = Number(path.input.value === 'near') + Number(screen.input.value === 'poor');
      output.output.textContent = ['Lavere i modellen', 'Én årsak gjenstår', 'To mulige støykilder'][risks];
      return (path.input.value === 'near' ? 'Parallell føring gir større mulighet for kobling til signalkabelen. ' : 'Avstand reduserer muligheten for kobling mellom kabelveiene. ') +
        (screen.input.value === 'poor' ? 'Skjermen trenger egnet høyfrekvent forbindelse etter dokumentasjonen.' : 'Skjermen har en sammenhengende høyfrekvent returvei i modellen. PE er fortsatt et eget sikkerhetskrav.');
    });
    listen([path, screen], view.update, signal);
  }

  function nameplate(host, { signal }) {
    const label = pick('Valgt merkeskiltlinje', [['delta', '230 V Δ · 5,4 A'], ['star', '400 V Y · 3,1 A']], 'delta');
    const base = pick('Grunnfrekvens for motoren', [[50, '50 Hz'], [60, '60 Hz']], 50);
    const poles = pick('Antall poler', [[2, '2'], [4, '4'], [6, '6']], 2);
    const expected = metric('Kontroll av øvingsdata', 'plateResult');
    const supplied = metric('Feltturtall ved merkefrekvens', 'plateSpeed');
    const view = board(host, [label, base, poles], [expected, supplied], () => {
      const n = 120 * Number(base.input.value) / Number(poles.input.value);
      supplied.output.textContent = value(n, 'o/min');
      const notes = [];
      if (label.input.value !== 'star') notes.push('Finn merkeskiltlinjen som gjelder ved 400 V mellom fasene i dette eksempelet.');
      if (base.input.value !== '50') notes.push('Les merkefrekvensen på skiltet.');
      if (poles.input.value !== '4') notes.push('Feltturtallet må passe med en asynkronmotor som er merket 1 430 o/min ved 50 Hz.');
      expected.output.textContent = notes.length ? 'Kontroller innstillingene' : 'Samsvarer med øvingsskiltet';
      return notes.join(' ') || '400 V Y, 3,1 A og 50 Hz hører sammen på øvingsskiltet. Fire poler gir 1 500 o/min i feltet, litt over skiltets akselturtall.';
    });
    listen([label, base, poles], view.update, signal);
  }

  function system(host, { signal, config }) {
    const type = pick('Referansesignal', [['current', '4–20 mA'], ['voltage', '0–10 V']], 'current');
    const current = range('Strømsignal', 0, 22, 4, 'mA');
    current.input.step = '.1';
    const voltage = range('Spenningssignal', 0, 10, 0, 'V');
    voltage.input.step = '.1';
    const acceleration = range('Akselerasjonstid', 1, 10, 5, 's');
    const braking = range('Deselerasjonstid', 1, 10, 5, 's');
    const requested = metric('Skalert referanse', 'plcReference');
    const delivered = metric('Simulert utgangsfrekvens', 'plcOutput');
    const motor = metric('Beregnet akselturtall', 'plcMotor');
    const time = metric('Simulert tid', 'plcTime');
    const state = { run: false, actual: 0, elapsed: 0, workOrder: 'drift' };
    const flow = node('div', '', 'lab-flow');
    const stages = ['PLS · kommando', 'Omformer · tilstand', 'Motor · respons'].map(label => {
      const tile = node('div');
      const reading = node('p');
      tile.append(node('strong', label), reading);
      flow.append(tile);
      return reading;
    });
    const actions = node('div', '', 'lab-row');
    const log = node('ol', '', 'lab-log');
    log.hidden = !config?.challenge;
    const steps = [type, current, voltage, acceleration, braking];
    const reference = () => type.input.value === 'current'
      ? (Number(current.input.value) - 4) / 16
      : Number(voltage.input.value) / 10;
    const atSpecifiedRamps = () => acceleration.input.value === '5' && braking.input.value === '5';
    const view = board(host, steps, [requested, delivered, motor, time], () => {
      current.field.hidden = type.input.value !== 'current';
      voltage.field.hidden = type.input.value !== 'voltage';
      const share = reference();
      const invalid = share < 0 || share > 1;
      if (invalid) state.run = false;
      requested.output.textContent = invalid ? 'Utenfor øvingsområdet' : value(50 * share, 'Hz');
      delivered.output.textContent = value(state.actual, 'Hz');
      motor.output.textContent = value(state.actual * 28.8, 'o/min');
      time.output.textContent = value(state.elapsed, 's');
      stages[0].textContent = state.run ? 'Digital START er aktiv' : 'Digital START er av';
      stages[1].textContent = invalid ? 'Signalavvik · start sperret' : 'Gyldig analog referanse';
      stages[2].textContent = state.actual > 0 ? 'Simulert rotasjon' : 'Simulert stillstand';
      if (invalid) return 'Signalet ligger utenfor gyldig område. Modellen fjerner startkommandoen og ramper mot null. Etter at signalet er rettet, kreves ny start.';
      if (!state.run) return state.actual > 0
        ? 'START er av. Utgangen er nå ' + value(state.actual, 'Hz') + ' og går videre mot null med deselerasjonsrampen.'
        : 'Gyldig referanse kan finnes uten at motoren går. Digital start er en egen kommando.';
      return state.actual === 50 * share
        ? 'Utgangen følger referansen. Beregnet akselturtall har 4 % sakking i modellen.'
        : 'Utgangen er nå ' + value(state.actual, 'Hz') + '. Bruk «Gå 1 s frem» og sammenlign med referansen.';
    });
    const record = event => {
      if (!config?.challenge) return;
      const line = node('li', value(state.elapsed, 's') + ' · ' + event + ' · ' +
        requested.output.textContent + ' referanse · ' + delivered.output.textContent + ' ut');
      log.prepend(line);
      if (log.children.length > 10) log.lastChild.remove();
    };
    actions.append(
      button('Digital start', () => {
        state.run = reference() >= 0 && reference() <= 1;
        view.update();
        record(state.run ? 'Start sendt' : 'Start sperret');
      }, signal),
      button('Digital stopp', () => { state.run = false; view.update(); record('Stopp sendt'); }, signal),
      button('Gå 1 s frem', () => {
        const target = state.run ? reference() * 50 : 0;
        const difference = target - state.actual;
        const ramp = Number((difference < 0 ? braking : acceleration).input.value);
        state.actual += Math.sign(difference) * Math.min(Math.abs(difference), 50 / ramp);
        state.elapsed++;
        if (config?.challenge && state.workOrder === 'drift' && state.run && type.input.value === 'current'
          && current.input.value === '12' && atSpecifiedRamps() && state.actual === 25) state.workOrder = 'signalavvik';
        view.update();
        record('Rampen oppdatert');
      }, signal),
      button('Nullstill modell', () => {
        type.input.value = 'current';
        current.input.value = 4;
        voltage.input.value = 0;
        acceleration.input.value = braking.input.value = 5;
        Object.assign(state, { run: false, actual: 0, elapsed: 0, workOrder: 'drift' });
        log.replaceChildren();
        view.update();
      }, signal)
    );
    if (config?.challenge) actions.append(button('Kontroller arbeidsordren', () => {
      view.explanation.textContent = state.workOrder === 'gjennomført' && !state.run && state.actual === 0
        ? 'Arbeidsordren er gjennomført i modellen. Bruk loggen til å dokumentere normal drift, signalavvik og stopp.'
        : 'Dokumenter drift ved 12 mA med begge ramper på 5 s. Fremprovoser et signal under 4 mA, følg utgangen til stillstand og sjekk at gjenopprettet signal alene holder anlegget i ro.';
    }, signal));
    view.inputs.after(actions);
    view.metrics.classList.add('lab-system-readings');
    view.metrics.after(flow);
    host.append(log);
    listen(steps, () => {
      let event;
      if (config?.challenge && type.input.value === 'current' && atSpecifiedRamps()) {
        if (state.workOrder === 'signalavvik' && state.run && state.actual === 25 && Number(current.input.value) < 4) {
          state.workOrder = 'gjenvinning';
          event = 'Signal falt under 4 mA';
        } else if (state.workOrder === 'gjenvinning' && !state.run && state.actual === 0 && current.input.value === '12') {
          state.workOrder = 'gjennomført';
          event = '12 mA tilbake uten ny start';
        }
      }
      view.update();
      if (event) record(event);
    }, signal);
  }

  function energy(host, { signal }) {
    const speed = range('Relativt turtall', 50, 100, 80, '%');
    const hours = range('Driftstid', 1, 12, 8, 'timer');
    const load = pick('Lasttype', [['fan', 'Sentrifugalvifte'], ['belt', 'Transportbånd med fast moment']], 'fan');
    const power = metric('Beregnet elektrisk effekt', 'energyPower');
    const usage = metric('Beregnet energibruk', 'energyUse');
    const full = metric('Referanse ved fullt turtall', 'energyFull');
    const gauge = node('progress', '', 'lab-gauge');
    gauge.setAttribute('aria-label', 'Andel av energibruk ved fullt turtall');
    gauge.max = 100;
    const view = board(host, [speed, hours, load], [power, usage, full], () => {
      const fraction = Number(speed.input.value) / 100;
      const time = Number(hours.input.value);
      const factor = load.input.value === 'fan' ? fraction ** 3 : fraction;
      const baseline = 4.5 / .9; // 4.5 kW shaft power at full speed, 90% combined efficiency.
      power.output.textContent = value(baseline * factor, 'kW');
      usage.output.textContent = value(baseline * factor * time, 'kWh');
      full.output.textContent = value(baseline * time, 'kWh');
      gauge.value = factor * 100;
      return load.input.value === 'fan'
        ? 'Viftemodellen bruker tredje potens av turtallsforholdet. Resultatet gjelder den idealiserte driftskurven med fast virkningsgrad.'
        : 'Ved fast moment er effekten proporsjonal med turtallet. Virkelig drift må sammenlignes ved samme leverte nytte.';
    });
    view.explanation.before(gauge);
    listen([speed, hours, load], view.update, signal);
  }

  function safety(host, { signal }) {
    const command = pick('Hendelse i modellen', [['stop', 'Driftsstopp'], ['sto', 'STO er aktiv'], ['isolated', 'Forsyningen er isolert']], 'stop');
    const verified = pick('Spenningstilstand', [['unknown', 'Ikke kontrollert'], ['checked', 'Kontrollert etter godkjent arbeidsmåte']], 'unknown');
    const status = metric('Vurdering før elektrisk arbeid', 'safetyResult');
    const view = board(host, [command, verified], [status], () => {
      const state = command.input.value;
      if (state === 'stop') {
        status.output.textContent = 'Stans er en driftsfunksjon';
        return 'Ved driftsstopp kan forsyning og mellomkrets fortsatt være spenningssatt. En ny kommando kan sette anlegget i bevegelse.';
      }
      if (state === 'sto') {
        status.output.textContent = 'Momentfunksjonen er sperret';
        return 'STO kan hindre moment fra motoren innenfor det godkjente sikkerhetssystemet. Motoren kan fortsatt rulle, og kretsen kan være spenningssatt.';
      }
      const checked = verified.input.value === 'checked';
      status.output.textContent = checked ? 'Isolert og kontrollert i øvingssaken' : 'Spenningstilstanden må avklares';
      return checked
        ? 'I øvingssaken er energikildene isolert og spenningstilstanden kontrollert. Kontroll av andre energikilder og lærerens godkjenning inngår i fysisk arbeid.'
        : 'Kondensatoren kan holde på energi etter frakobling. Modellens valg kan ikke bekrefte spenningsløs tilstand.';
    });
    command.input.addEventListener('input', () => { verified.input.value = 'unknown'; }, { signal });
    listen([command, verified], view.update, signal);
  }

  function diagnose(host, { signal }) {
    const cases = {
      wire: {
        evidence: ['PLS: START = 1', 'Fra PLS: 12 mA', 'Omformerinngang: 0 mA', 'Omformerutgang: 0 Hz'],
        answer: 'path',
        reason: 'Verdiene avviker mellom sender og mottaker. Undersøk signalløkken og sammenlign med skjemaet i godkjent, sikret oppsett.',
      },
      source: {
        evidence: ['PLS: START = 1', 'Fra PLS: 12 mA', 'Omformerinngang: 12 mA', 'Utgang: 0 Hz · lokal kommandokilde'],
        answer: 'source',
        reason: 'Referansen er fremme. Omformeren venter på en startkommando fra den konfigurerte kilden. Kontroller valgt kilde mot arbeidsordren.',
      },
      shaft: {
        evidence: ['PLS: START = 1', 'Fra PLS: 12 mA', 'Omformerinngang: 12 mA', 'Utgang: 25 Hz · transportbåndet står'],
        answer: 'shaft',
        reason: 'Utgangsfrekvensen følger ordren, men lastens respons avviker. Sikre anlegget og undersøk motor, kobling og last med lærer.',
      },
    };
    const scenario = pick('Symptomscenario', [['wire', 'Avvik i signalløkken'], ['source', 'Start uteblir'], ['shaft', 'Lasten beveger seg ikke']], 'source');
    const hypothesis = pick('Første hypotese', [['path', 'Signalløkken'], ['source', 'Kommandokilden'], ['shaft', 'Motor og mekanisk last']], 'path');
    const observations = node('ol', '', 'lab-log');
    const outcome = node('p', 'Les én observasjon om gangen.', 'model-explanation lab-status');
    outcome.setAttribute('role', 'status');
    let revealed = 0;
    const actions = node('div', '', 'lab-row');
    const reveal = button('Les neste observasjon', () => {
      observations.append(node('li', cases[scenario.input.value].evidence[revealed++]));
      reveal.disabled = revealed === 4;
    }, signal);
    actions.append(reveal, button('Prøv hypotesen', () => {
      const item = cases[scenario.input.value];
      if (revealed < item.evidence.length) {
        outcome.textContent = 'Sammenlign hele signalkjeden før du vurderer hypotesen.';
      } else if (item.answer === hypothesis.input.value) {
        outcome.textContent = 'Hypotesen passer med observasjonene. ' + item.reason;
      } else {
        outcome.textContent = 'Se hvor forventet verdi og avlesning først skiller lag. ' + item.reason;
      }
    }, signal));
    scenario.input.addEventListener('input', () => {
      revealed = 0;
      reveal.disabled = false;
      observations.replaceChildren();
      outcome.textContent = 'Les én observasjon om gangen.';
    }, { signal });
    const fields = node('div', '', 'model-controls');
    fields.append(scenario.field, hypothesis.field);
    host.append(fields, actions, observations, outcome);
  }

  return { application, profile, emc, nameplate, system, energy, safety, diagnose };
})();
