'use strict';

const ProcessModels = (() => {
  const { node, range, pick, metric, value } = DriveModels.controls;
  const clamp = (number, min, max) => Math.max(min, Math.min(max, number));

  function mount(host, signal, inputs, readings, calculate, actions = []) {
    const controls = node('div', '', 'model-controls');
    controls.append(...inputs.map(input => input.field));
    const buttons = node('div', '', 'lab-row');
    const results = node('dl', '', 'model-metrics');
    results.append(...readings.map(reading => reading.cell));
    const explanation = node('p', '', 'model-explanation');
    explanation.setAttribute('role', 'status');
    host.append(controls);
    if (actions.length) host.append(buttons);
    host.append(results, explanation);
    const render = () => {
      inputs.forEach(input => input.update?.());
      explanation.textContent = calculate();
    };
    for (const input of inputs) input.input.addEventListener('input', render, { signal });
    for (const [title, action] of actions) {
      const button = node('button', title, 'secondary');
      button.type = 'button';
      button.addEventListener('click', () => { action(); render(); }, { signal });
      buttons.append(button);
    }
    render();
  }

  function measurement(host, { signal }) {
    const height = range('Fysisk nivå', 0, 4, 2, 'm');
    height.input.step = '.25';
    const span = pick('PLS-område', [['4', '0–4 m'], ['8', '0–8 m']], '4');
    const wire = pick('Målesløyfe', [['normal', 'I drift'], ['open', 'Signalavbrudd']], 'normal');
    const current = metric('Sløyfestrøm', 'processCurrent');
    const display = metric('Nivå på HMI', 'processDisplay');
    mount(host, signal, [height, span, wire], [current, display], () => {
      const share = Number(height.input.value) / 4;
      const interrupted = wire.input.value === 'open';
      current.output.textContent = value(interrupted ? 0 : 4 + 16 * share, 'mA');
      display.output.textContent = interrupted ? 'Signalavvik' : value(share * Number(span.input.value), 'm');
      return interrupted ? 'I øvingen er 0 mA et signalavvik. En fungerende sløyfe gir 4 mA allerede ved tom tank.'
        : span.input.value === '4' ? 'Mottaker og transmitter bruker samme nivåspenn.'
          : 'Strømmen er uendret. PLS-en regner med et større spenn enn transmitteren er stilt inn for.';
    });
  }

  function tank(host, { signal }) {
    const supply = range('Innløp', 0, 5, 3, 'L/s');
    const demand = range('Utløp', 0, 5, 1, 'L/s');
    const height = metric('Nivå', 'tankHeight');
    const balance = metric('Netto tilførsel', 'tankBalance');
    const time = metric('Tid', 'tankTime');
    const fill = node('progress', '', 'lab-gauge');
    fill.max = 2;
    fill.setAttribute('aria-label', 'Nivå i øvingstanken, maksimalt 2 meter');
    let level = 1;
    let seconds = 0;
    const difference = () => Number(supply.input.value) - Number(demand.input.value);
    mount(host, signal, [supply, demand], [balance, height, time], () => {
      height.output.textContent = value(level, 'm');
      balance.output.textContent = value(difference(), 'L/s');
      time.output.textContent = value(seconds, 's');
      fill.value = level;
      if ((level >= 2 && difference() > 0) || (level <= 0 && difference() < 0)) return 'Nivået er ved modellens grense. I drift må videre fylling eller tapping håndteres.';
      if (!difference()) return 'Innløp og utløp er i balanse. Nivået holder seg.';
      return difference() > 0 ? 'Volumet øker. Det løfter nivået.' : 'Volumet minker. Nivået synker.';
    }, [
      ['Gå 1 s frem', () => { level = clamp(Math.round((level + difference() / 20) * 100) / 100, 0, 2); seconds++; }],
      ['Nullstill tank', () => { level = 1; seconds = 0; supply.input.value = 3; demand.input.value = 1; }],
    ]);
    host.querySelector('dl').after(fill);
  }

  function control(host, { signal }) {
    const mode = pick('Reguleringsmodus', [['manual', 'Manuell'], ['p', 'P'], ['pi', 'PI']], 'manual');
    const setpoint = range('Børverdi', 0, 100, 60, '%');
    const manual = range('Manuelt pådrag', 0, 100, 40, '%');
    const gain = range('Proporsjonalforsterkning', 0, 5, 2, '');
    const rate = range('Integralleddets forsterkning', 0, 1, 0, 'per s');
    rate.input.step = '.1';
    rate.input.value = '.2';
    const demand = range('Forstyrrelse', 0, 40, 10, '%');
    const measured = metric('Prosessverdi', 'controlMeasured');
    const error = metric('Avvik', 'controlError');
    const effort = metric('Pådrag i siste steg', 'controlEffort');
    const elapsed = metric('Tid', 'controlTime');
    let y = 40, output = 40, integral = 0, seconds = 0;
    const deviation = () => Number(setpoint.input.value) - y;
    const populate = () => {
      const selected = mode.input.value;
      manual.field.hidden = selected !== 'manual';
      gain.field.hidden = selected === 'manual';
      rate.field.hidden = selected !== 'pi';
      measured.output.textContent = value(y, '%');
      error.output.textContent = value(deviation(), 'prosentpoeng');
      effort.output.textContent = value(output, '%');
      elapsed.output.textContent = value(seconds, 's');
      if (seconds && (output === 0 || output === 100)) return 'Pådraget er ved en fysisk grense. Et vedvarende avvik kan skyldes for stort prosessbehov.';
      if (selected === 'pi') return 'PI bruker avviket nå og avviket som har samlet seg over tid. Gå ett steg frem for å følge virkningen.';
      if (selected === 'p') return 'P gir korreksjon i forhold til avviket nå. En lastendring kan gi et stabilt restavvik.';
      return 'Ved manuell styring følger pådraget operatørens innstilling. Regulatoren korrigerer ikke for avvik.';
    };
    mode.input.addEventListener('input', () => { integral = 0; }, { signal });
    mount(host, signal, [mode, setpoint, manual, gain, rate, demand], [measured, error, effort, elapsed], populate, [
      ['Gå 1 s frem', () => {
        const selected = mode.input.value;
        const e = deviation();
        const base = 40 + Number(gain.input.value) * e;
        if (selected === 'pi') {
          const next = integral + Number(rate.input.value) * e;
          if ((base + next <= 100 || e < 0) && (base + next >= 0 || e > 0)) integral = next;
        }
        output = selected === 'manual' ? Number(manual.input.value) : clamp(base + integral, 0, 100);
        y = clamp(y + (output - Number(demand.input.value) - y) / 5, 0, 100);
        seconds++;
      }],
      ['Nullstill reguleringen', () => {
        mode.input.value = 'manual'; setpoint.input.value = 60; manual.input.value = 40;
        gain.input.value = 2; rate.input.value = '.2'; demand.input.value = 10;
        y = output = 40; integral = seconds = 0;
      }],
    ]);
  }

  function diagnosis(host, { signal }) {
    const cases = {
      wire: ['Referanse 2 m · 0 mA ved PLS · signalavvik på HMI', 'signal', 'Første avvik er målt strøm i strømsløyfen.'],
      scale: ['Referanse 2 m · 12 mA ved PLS · 4 m på HMI', 'scale', 'Strømmen stemmer for 2 m. Mottakerens skalering gir feil nivå.'],
      valve: ['Gyldig nivå · regulatoren ber om 70 % · ventil viser 10 %', 'valve', 'Kommando og faktisk ventilstilling avviker. Undersøk den grensen først.'],
    };
    const scenario = pick('Spor', [['wire', 'Manglende signal'], ['scale', 'Uventet nivå'], ['valve', 'Svak prosessrespons']], 'scale');
    const hypothesis = pick('Undersøk først', [['signal', 'Strømsløyfe'], ['scale', 'Skalering'], ['valve', 'Pådrag og ventil']], 'signal');
    const reading = metric('Observasjoner', 'processEvidence');
    let checked = false;
    for (const input of [scenario, hypothesis]) input.input.addEventListener('input', () => { checked = false; }, { signal });
    mount(host, signal, [scenario, hypothesis], [reading], () => {
      const [observations, answer, reason] = cases[scenario.input.value];
      reading.output.textContent = observations;
      if (!checked) return 'Sammenlign forventede og observerte verdier før du prøver hypotesen.';
      return (hypothesis.input.value === answer ? 'Hypotesen passer. ' : 'Se etter første avvik. ') + reason;
    }, [['Kontroller hypotesen', () => { checked = true; }]]);
  }

  return { measurement, tank, control, diagnosis };
})();
