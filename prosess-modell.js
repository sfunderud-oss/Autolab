'use strict';

const ProcessModels = (() => {
  const { node, range, pick, metric, value } = DriveModels.controls;
  const clamp = (number, min, max) => Math.max(min, Math.min(max, number));
  const atmosphere = 101.3; // kPa absolutt i øvingene
  const gravity = 9.81; // m/s²
  const onOff = [['off', 'Av'], ['on', 'På']];
  const fraction = (reading, min, max) => (reading - min) / (max - min);
  const currentFor = share => 4 + 16 * share;
  const scaled = (current, min, max) => min + fraction(current, 4, 20) * (max - min);
  const tankLevel = (height, net, seconds, area, max) =>
    clamp(height + net * seconds / (1000 * area), 0, max);
  const pressureHead = (density, height) => density * gravity * height / 1000;

  function setReadings(pairs) {
    for (const [reading, number, unit] of pairs) reading.output.textContent = value(number, unit);
  }

  function referenceTable(title, columns, values) {
    const table = node('table', '', 'process-reference');
    table.createCaption().textContent = title;
    const header = table.createTHead().insertRow();
    for (const heading of columns) {
      const cell = node('th', heading);
      cell.scope = 'col';
      header.append(cell);
    }
    const body = table.createTBody();
    for (const row of values) {
      const tr = body.insertRow();
      for (const cell of row) tr.insertCell().textContent = cell;
    }
    const details = node('details');
    details.append(node('summary', 'Åpne oppslagstabellen'), table);
    return details;
  }

  function integrate(integral, delta, basis, error) {
    const candidate = integral + delta;
    if (basis + candidate > 100 && error > 0) return integral;
    if (basis + candidate < 0 && error < 0) return integral;
    return candidate;
  }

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
    return { render, buttons, controls, results, explanation };
  }

  function measurement(host, { signal }) {
    const height = range('Fysisk nivå', 0, 4, 2, 'm');
    height.input.step = '.25';
    const span = pick('PLS-område', [['4', '0–4 m'], ['8', '0–8 m']], '4');
    const wire = pick('Målesløyfe', [['normal', 'I drift'], ['open', 'Signalavbrudd']], 'normal');
    const current = metric('Sløyfestrøm', 'processCurrent');
    const display = metric('Nivå på HMI', 'processDisplay');
    mount(host, signal, [height, span, wire], [current, display], () => {
      const interrupted = wire.input.value === 'open';
      const milliamps = currentFor(fraction(Number(height.input.value), 0, 4));
      current.output.textContent = value(interrupted ? 0 : milliamps, 'mA');
      display.output.textContent = interrupted ? 'Signalavvik' : value(scaled(milliamps, 0, Number(span.input.value)), 'm');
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
      ['Gå 1 s frem', () => {
        level = Math.round(tankLevel(level, difference(), 1, 0.02, 2) * 100) / 100;
        seconds++;
      }],
      ['Nullstill tank', () => { level = 1; seconds = 0; supply.input.value = 3; demand.input.value = 1; }],
    ]);
    host.querySelector('dl').after(fill);
  }

  function drawControlTrend(canvas, points, reference, duration) {
    const bounds = canvas.getBoundingClientRect();
    const width = Math.max(240, Math.round(bounds.width));
    const height = Math.max(180, Math.round(bounds.height));
    const ratio = window.devicePixelRatio || 1;
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const left = 37, right = width - 20, top = 18, bottom = height - 29;
    const windowSeconds = duration || 30;
    const end = duration || Math.max(windowSeconds, points.at(-1).seconds);
    const start = end - windowSeconds;
    const x = time => left + (time - start) / (end - start) * (right - left);
    const y = percent => bottom - percent / 100 * (bottom - top);
    ctx.clearRect(0, 0, width, height);
    ctx.font = '12px system-ui';
    ctx.fillStyle = '#c2d5df';
    ctx.strokeStyle = '#334c5c';
    ctx.lineWidth = 1;
    for (const tick of [0, 25, 50, 75, 100]) {
      ctx.fillText(tick + ' %', 3, y(tick) + 4);
      ctx.beginPath();
      ctx.moveTo(left, y(tick));
      ctx.lineTo(right, y(tick));
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    const tickInterval = windowSeconds / 3;
    for (let tick = Math.ceil(start / tickInterval) * tickInterval; tick <= end; tick += tickInterval) {
      ctx.fillText(AutoLabUI.formatNumber(tick) + ' s', x(tick), height - 8);
      ctx.beginPath();
      ctx.moveTo(x(tick), top);
      ctx.lineTo(x(tick), bottom);
      ctx.stroke();
    }
    ctx.textAlign = 'left';
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top - 5, right - left + 4, bottom - top + 10);
    ctx.clip();
    for (const [series, key, color, dash] of [
      [reference, 'pv', '#bdb1f2', [3, 5]],
      [points, 'setpoint', '#81c5ff', [8, 5]],
      [points, 'output', '#ffc27b', [3, 4]],
      [points, 'pv', '#6de3ba', []],
    ]) {
      if (!series?.length) continue;
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 2.5;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(x(series[0].seconds), y(series[0][key]));
      for (const point of series.slice(1)) ctx.lineTo(x(point.seconds), y(point[key]));
      ctx.stroke();
      const last = series.at(-1);
      ctx.beginPath();
      ctx.arc(x(last.seconds), y(last[key]), 3, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.restore();
  }

  function control(host, { signal, config }) {
    const modes = config?.openClosed
      ? [['manual', 'Åpen · manuelt pådrag'], ['p', 'Lukket · automatisk P']]
      : [['manual', 'Manuell'], ['p', 'P'], ['pi', 'PI'], ['pid', 'PID']];
    const tuning = !config?.openClosed;
    const mode = pick('Reguleringsmodus', modes, 'manual');
    const setpoint = range('Børverdi', 0, 100, 60, '%');
    const manual = range('Manuelt pådrag', 0, 100, 40, '%');
    const gain = range('Proporsjonalforsterkning', 0, 5, 2, '');
    const rate = range('Integralleddets forsterkning', 0, 1, 0, 'per s');
    gain.input.step = rate.input.step = '.1';
    rate.input.value = '.2';
    const derivativeGain = range('Derivatforsterkning', 0, 5, 1, 's');
    derivativeGain.input.step = '.1';
    const noise = pick('Målestøy', onOff, 'off');
    const experiment = pick('Forsøkstype', [
      ['steady', 'Fast last · børverdiprøve'],
      ['step', 'Lastsprang etter 10 s'],
      ['varying', 'Varierende last'],
    ], 'steady');
    const duration = pick('Forsøkslengde', [['0', 'Fri kjøring'], ['30', '30 s'], ['60', '60 s']], '0');
    const speed = pick('Avspillingsfart', [['1', '1× sanntid'], ['2', '2×'], ['5', '5×']], '1');
    const preset = pick('Regulatoroppsett', [['custom', 'Egne innstillinger'], ['p', 'P · grunnforsøk'],
      ['pi', 'PI · rolig'], ['pid', 'PID · med D-ledd']], 'custom');
    const demand = range('Forstyrrelse', 0, 40, 10, '%');
    const load = metric('Aktuell last', 'controlLoad');
    const measured = metric('Prosessverdi', 'controlMeasured');
    const error = metric('Avvik', 'controlError');
    const effort = metric('Pådrag i siste steg', 'controlEffort');
    const elapsed = metric('Tid', 'controlTime');
    const derivative = metric('D-bidrag i siste steg', 'controlDerivative');
    const physical = metric('Faktisk prosessverdi', 'controlPhysical');
    const trend = node('ol', '', 'lab-log');
    const history = node('details');
    history.append(node('summary', 'Trend · fire siste steg'), trend);
    let y = 40, output = 40, integral = 0, seconds = 0, d = 0, previousPV = null;
    const pv = (level = y) => clamp(level + (noise.input.value === 'on' ? (seconds % 2 ? 2 : -2) : 0), 0, 100);
    const deviation = () => Number(setpoint.input.value) - pv();
    function currentLoad() {
      const base = Number(demand.input.value);
      if (!tuning) return base;
      const scenario = experiment.input.value;
      const change = scenario === 'varying' ? 8 * Math.sin(2 * Math.PI * seconds / 20)
        : scenario === 'step' && seconds >= 10 ? 10 : 0;
      return clamp(base + change, 0, 40);
    }
    const populate = () => {
      const selected = mode.input.value;
      manual.field.hidden = selected !== 'manual';
      gain.field.hidden = selected === 'manual';
      rate.field.hidden = selected !== 'pi' && selected !== 'pid';
      derivativeGain.field.hidden = selected !== 'pid';
      noise.field.hidden = !!config?.openClosed;
      derivative.cell.hidden = selected !== 'pid';
      physical.cell.hidden = noise.input.value !== 'on';
      setReadings([[measured, pv(), '%'], [error, deviation(), 'prosentpoeng'], [effort, output, '%'],
        [elapsed, seconds, 's'], [derivative, d, 'prosentpoeng'], [physical, y, '%'], [load, currentLoad(), '%']]);
      if (seconds && (output === 0 || output === 100)) return 'Pådraget er ved en fysisk grense. Et vedvarende avvik kan skyldes for stort prosessbehov.';
      if (selected === 'pid') return 'D-bidraget motvirker rask endring i målingen. Målestøy kan derfor gi store pådragsendringer.';
      if (selected === 'pi') return 'PI bruker avviket nå og avviket som har samlet seg over tid. Gå ett steg frem for å følge virkningen.';
      if (selected === 'p') return 'P gir korreksjon i forhold til avviket nå. En lastendring kan gi et stabilt restavvik.';
      return 'Ved manuell styring følger pådraget operatørens innstilling. Regulatoren korrigerer ikke for avvik.';
    };
    mode.input.addEventListener('input', () => {
      integral = 0;
      d = 0;
      previousPV = null;
      if (tuning && seconds) trial.changed = true;
    }, { signal });
    noise.input.addEventListener('input', () => {
      previousPV = null;
      if (tuning && seconds) trial.changed = true;
    }, { signal });
    const canvas = node('canvas', '', 'lab-chart');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Trend i prosent. Børverdi er stiplet blå, målt prosessverdi er heltrukken grønn, pådrag er prikket oransje og lagret prosessverdi er prikket lilla. Siste målinger finnes i trendloggen.');
    const comparison = node('p', '', 'model-note');
    const referenceSummary = node('p', '', 'model-note');
    const sample = () => ({ seconds, pv: pv(), setpoint: Number(setpoint.input.value), output });
    let points = [sample()];
    const emptyTrial = () => ({ sumError: 0, above: 0, saturated: 0, conditions: null, settings: null, changed: false });
    let trial = emptyTrial(), reference = null, timer = null;
    const status = node('span', 'Pauset', 'model-note');
    status.setAttribute('role', 'status');
    let runButton, saveButton;
    const framesPerStep = 40;
    let frame = 0;
    function draw() {
      let visiblePoints = points;
      if (frame) {
        const progress = frame / framesPerStep;
        const upcoming = nextControlStep();
        const level = y + progress * (upcoming.level - y);
        visiblePoints = [...points, { ...sample(), seconds: seconds + progress, pv: pv(level), output: upcoming.output }];
      }
      drawControlTrend(canvas, visiblePoints, reference?.points, Number(duration.input.value));
    }
    const comparisonHelp = node('p', '', 'pid-comparison-help');
    const referenceKey = node('span', 'Referansekurve', 'pid-reference-key');
    const describe = run => 'Snittavvik ' + value(run.sumError / run.seconds, 'prosentpoeng') +
      ' · største overskridelse ' + value(run.above, 'prosentpoeng') + ' · metning ' + value(run.saturated, 's');
    function updateTrial() {
      draw();
      referenceKey.hidden = !reference;
      const now = seconds ? describe({ ...trial, seconds }) : 'Kjør et forsøk for å få målinger.';
      referenceSummary.hidden = !reference;
      referenceSummary.textContent = reference ? 'Referanse (' + reference.seconds + ' s): ' + describe(reference) + '.' : '';
      const equal = reference && seconds === reference.seconds && trial.conditions === reference.conditions &&
        !trial.changed && !reference.changed;
      const guidance = equal ? ' Forsøkene har samme startverdi, børverdi, lastforløp, støy og varighet. Sammenlign snittavvik, overskridelse og metning.'
        : reference ? ' Bruk samme børverdi, last, støy og antall sekunder. Hold regulatorinnstillingene faste innenfor hvert forsøk.' : '';
      const summary = 'Dette forsøket (' + seconds + ' s): ' + now;
      comparisonHelp.textContent = guidance.trim();
      if (comparison.textContent !== summary) comparison.textContent = summary;
      saveButton.disabled = !seconds || trial.changed || timer !== null;
      const atEnd = Number(duration.input.value) > 0 && seconds >= Number(duration.input.value);
      runButton.disabled = atEnd;
      stepButton.disabled = atEnd || timer !== null;
    }

    function nextControlStep() {
      return AutoLabPID.step({mode:mode.input.value, kp:Number(gain.input.value), ki:Number(rate.input.value),
        kd:Number(derivativeGain.input.value), manual:Number(manual.input.value), measurement:pv(), target:Number(setpoint.input.value),
        previous:previousPV, integral, y, load:currentLoad()});
    }

    function advance() {
      if (tuning && !seconds) points[0] = sample();
      const step = nextControlStep();
      ({ derivative: d, measurement: previousPV, integral, output, level: y } = step);
      seconds++;
      const point = sample();
      trend.append(node('li', value(seconds, 's') + ' · SP ' + value(point.setpoint, '%') + ' · PV ' + value(point.pv, '%') +
        ' · avvik ' + value(deviation(), 'prosentpoeng') + ' · pådrag ' + value(output, '%')));
      if (trend.children.length > 4) trend.firstElementChild.remove();
      if (!tuning) return;
      const conditions = [point.setpoint, demand.input.value, noise.input.value, experiment.input.value].join('/');
      const parameters = { manual: [manual], p: [gain], pi: [gain, rate], pid: [gain, rate, derivativeGain] }[step.selected];
      const settings = [step.selected, ...parameters.map(parameter => parameter.input.value)].join('/');
      trial.conditions ??= conditions;
      trial.settings ??= settings;
      trial.changed ||= trial.conditions !== conditions || trial.settings !== settings;
      trial.sumError += Math.abs(point.setpoint - point.pv);
      trial.above = Math.max(trial.above, point.pv - point.setpoint);
      trial.saturated += Number(output === 0 || output === 100);
      points.push(point);
      if (points.length > 61) points.shift();
    }

    function resetTrial() {
      y = output = 40;
      integral = seconds = d = frame = 0;
      previousPV = null;
      trend.replaceChildren();
      trial = emptyTrial();
      points = [sample()];
    }

    const ui = mount(host, signal, [mode, setpoint, manual, gain, rate, derivativeGain, demand, noise],
      [measured, error, effort, elapsed, derivative, physical], populate, [
      ['Gå 1 s frem', () => { frame = 0; advance(); if (tuning) updateTrial(); }],
      ['Nullstill reguleringen', () => {
        if (tuning) pause();
        mode.input.value = 'manual'; setpoint.input.value = 60; manual.input.value = 40;
        gain.input.value = 2; rate.input.value = '.2'; derivativeGain.input.value = 1;
        demand.input.value = 10; noise.input.value = 'off';
        experiment.input.value = 'steady'; duration.input.value = '0'; speed.input.value = '1'; preset.input.value = 'custom';
        reference = null;
        resetTrial();
        if (tuning) updateTrial();
      }],
    ]);
    host.append(history);
    if (!tuning) return;
    const stepButton = ui.buttons.firstElementChild;

    function pause() {
      clearInterval(timer);
      timer = null;
      runButton.textContent = 'Start sanntid';
      status.textContent = 'Pauset';
      stepButton.disabled = false;
      updateTrial();
    }

    const liveControls = node('div', '', 'lab-row');
    function action(label, run) {
      const button = node('button', label, 'secondary');
      button.type = 'button';
      button.addEventListener('click', run, { signal });
      liveControls.append(button);
      return button;
    }
    function schedule() {
      clearInterval(timer);
      timer = setInterval(() => {
        frame += Number(speed.input.value);
        if (frame < framesPerStep) { draw(); return; }
        frame -= framesPerStep;
        advance();
        ui.render();
        if (seconds === Number(duration.input.value)) { frame = 0; pause(); }
        else updateTrial();
      }, 1000 / framesPerStep);
      status.textContent = speed.input.value === '1' ? 'Kjører · sanntid' : 'Kjører · ' + speed.input.value + '× fart';
    }
    runButton = action('Start sanntid', () => {
      if (timer !== null) { pause(); return; }
      schedule();
      runButton.textContent = 'Pause sanntid';
      stepButton.disabled = true;
      saveButton.disabled = true;
    });
    runButton.className = 'pid-run';
    const newTrial = () => { pause(); resetTrial(); ui.render(); updateTrial(); };
    action('Start nytt forsøk', newTrial);
    saveButton = action('Lagre som referanse', () => {
      reference = { ...trial, seconds, points: [...points] };
      updateTrial();
    });
    const transport = node('div', '', 'lab-row pid-transport');
    transport.append(runButton, status);
    liveControls.append(...ui.buttons.children);

    const presets = { p: [2, .2, 0], pi: [1.2, .3, 0], pid: [2, .2, 1] };
    preset.input.addEventListener('input', () => {
      const selected = preset.input.value;
      if (selected === 'custom') return;
      const [kp, ki, kd] = presets[selected];
      mode.input.value = selected;
      gain.input.value = kp;
      rate.input.value = ki;
      derivativeGain.input.value = kd;
      newTrial();
    }, { signal });
    for (const parameter of [mode, gain, rate, derivativeGain, manual]) {
      parameter.input.addEventListener('input', () => { preset.input.value = 'custom'; }, { signal });
    }
    for (const setting of [experiment, duration]) setting.input.addEventListener('input', newTrial, { signal });
    speed.input.addEventListener('input', () => { if (timer !== null) schedule(); }, { signal });
    for (const setting of [setpoint, noise, demand]) setting.input.addEventListener('input', () => {
      if (!seconds) { points[0] = sample(); updateTrial(); }
    }, { signal });

    const lab = node('div', '', 'pid-lab');
    const scope = node('div', '', 'pid-scope');
    const plot = node('div', '', 'pid-plot');
    const legend = node('div', '', 'pid-legend');
    for (const [label, className] of [['Børverdi', 'pid-sp-key'], ['Prosessverdi', 'pid-pv-key'], ['Pådrag', 'pid-output-key']]) {
      legend.append(node('span', label, className));
    }
    legend.append(referenceKey);
    const loadDisplay = node('dl', '', 'pid-current-load');
    loadDisplay.append(load.cell);
    plot.append(legend, canvas, loadDisplay);
    scope.append(plot, transport);
    const readouts = node('div', '', 'pid-scope pid-readouts');
    readouts.append(ui.results, liveControls, comparison, referenceSummary, comparisonHelp, history);
    const tuningPanel = node('div', '', 'pid-panel pid-tuning');
    const tuningControls = node('div', '', 'pid-gains');
    const panel = node('div', '', 'pid-panel');
    const trialControls = node('div', '', 'model-controls');
    for (const [key, control, description] of [
      ['experiment', experiment, 'Ved fast last velger du lastnivået selv. Lastspranget øker lasten etter 10 s. Varierende last svinger opptil 8 prosentpoeng på hver side av grunnlasten, med en periode på 20 s. Et nytt valg starter forsøket på nytt.'],
      ['duration', duration, 'Velg fri kjøring eller automatisk stopp ved 30 eller 60 simulerte sekunder. Et nytt valg starter forsøket på nytt.'],
      ['speed', speed, 'Velg hvor fort forsøket spilles av. Modellen beregner fortsatt ett regulatorsteg per simulert sekund.'],
      ['preset', preset, 'Fyller inn startverdier for P, PI eller PID og starter et nytt forsøk. Juster videre under Egne innstillinger.'],
      ['mode', mode, 'Velg fast manuelt pådrag eller hvilke ledd som styrer automatisk. P bruker avviket nå, PI legger til I, og PID legger til D.'],
      ['setpoint', setpoint, 'Målet regulatoren forsøker å nå. Avviket er børverdi minus målt prosessverdi.'],
      ['manual', manual, 'Bestemmer pådraget direkte i manuell modus. Pådraget følger den verdien du velger.'],
      ['gain', gain, 'Kp avgjør hvor kraftig regulatoren reagerer på avviket akkurat nå. En høy verdi kan gi oversving.'],
      ['rate', rate, 'Ki avgjør hvor fort korreksjonen bygges opp mens avviket varer. 0 per sekund kobler ut I-leddet i et nytt forsøk.'],
      ['derivative', derivativeGain, 'Kd avgjør hvor sterkt raske måleendringer påvirker pådraget. Høy verdi kan gi mer urolig pådrag ved støy.'],
      ['disturbance', demand, 'Grunnlast for forsøket. Se aktuell last ved grafen. En høyere last kan representere mer kaldt produkt inn i varmeveksleren.'],
      ['noise', noise, 'Legger vekselvis ±2 prosentpoeng på målingen. Sammenlign målt og faktisk prosessverdi over grafen.'],
    ]) {
      const help = node('small', description, 'pid-parameter-help');
      help.id = 'pid-help-' + key;
      control.input.setAttribute('aria-describedby', help.id);
      control.field.append(help);
    }
    const modeHelp = node('details', '', 'pid-field-help');
    modeHelp.append(node('summary', 'Hjelp til modus'), mode.field.querySelector('small'));
    for (const [name, control] of [['Børverdi', setpoint], ['P', gain], ['I', rate], ['D', derivativeGain]]) {
      const label = control.field;
      const help = node('details', '', 'pid-field-help');
      help.append(node('summary', 'Hjelp'), label.querySelector('small'));
      help.querySelector('summary').setAttribute('aria-label', control === setpoint ? 'Hjelp til børverdi' : 'Hjelp til ' + name + '-leddet');
      label.firstElementChild.textContent = name;
      const steps = node('div', '', 'pid-step-buttons');
      for (const [caption, direction] of [['−', 'Senk'], ['+', 'Øk']]) {
        const button = node('button', caption, 'secondary');
        button.type = 'button';
        button.setAttribute('aria-label', direction + ' ' + name);
        button.addEventListener('click', () => {
          const previous = control.input.value;
          if (direction === 'Øk') control.input.stepUp();
          else control.input.stepDown();
          if (control.input.value !== previous) control.input.dispatchEvent(new Event('input', { bubbles: true }));
        }, { signal });
        steps.append(button);
      }
      const group = node('div', '', 'pid-gain');
      group.hidden = label.hidden;
      label.hidden = false;
      group.append(label, steps, help);
      control.field = group;
      tuningControls.append(group);
    }
    tuningPanel.append(node('h4', 'Regulatorjustering'), mode.field, modeHelp, tuningControls);
    trialControls.append(experiment.field, duration.field, speed.field, preset.field);
    panel.append(node('h4', 'Forsøksinnstillinger'), trialControls,
      node('h4', 'Prosessinnstillinger'), ui.controls, ui.explanation);
    lab.append(scope, tuningPanel, readouts, panel);
    host.replaceChildren(lab);
    if (new URLSearchParams(location.search).get('oppdrag') === 'pid') {
      void mountOrder();
    }

    async function mountOrder() {
      const owner = AutoLabOppdrag.key();
      const config = await AutoLabOppdrag.settings();
      if (signal.aborted || !config.game || owner !== AutoLabOppdrag.key()) return;
      const order = node('section', '', 'pid-order');
      order.dataset.pidOrder = '';
      const title = node('h4', 'Arbeidsordre · stabiliser prosessen');
      const message = node('p', 'Varmeveksleren taper temperatur når belastningen øker. Forutsi hvordan et lastsprang vil påvirke kurven.');
      message.setAttribute('aria-live', 'polite');
      const criteria = node('p', 'Krav i begge 30 s-prøver: snittavvik høyst 8 prosentpoeng, overskridelse høyst 5 prosentpoeng og metning i høyst 3 s.');
      const button = node('button', 'Kjør grunnforsøk', 'primary');
      button.type = 'button';
      const reason = pick('Faglig begrunnelse', [
        ['', 'Velg forklaring'], ['derivative', 'D-leddet summerer restavviket.'],
        ['integral', 'I-leddet summerer avvik slik at et vedvarende lastbehov blir kompensert.'],
        ['noise', 'Stabil prosess skyldes at målingen alltid er støyfri.']
      ], '');
      reason.field.hidden = true;
      const back = node('a', 'Til fabrikken');
      back.href = './index.html';
      order.append(title, message, criteria, button, reason.field, back);
      const previousProof = AutoLabOppdrag.lastProof();
      function evidence(proof) {
        const details = node('details');
        details.append(node('summary', 'Arbeidsprøve · sammenlign resultatene'));
        for (const stage of ['practice', 'transfer']) {
          const ref = AutoLabPID.measure({mode:'p', kp:2, ki:0, kd:0}, stage);
          const result = AutoLabPID.measure(proof[stage], stage);
          const prefix = stage === 'practice' ? 'Lastsprang' : 'Varierende last';
          details.append(node('p', prefix + ' · snittavvik med P-referansen ' + value(ref.mean, 'prosentpoeng') +
            ', med eget oppsett ' + value(result.mean, 'prosentpoeng') + '. Overskridelse ' +
            value(result.above, 'prosentpoeng') + ', metning ' + value(result.saturated, 's') + '.'));
        }
        order.append(details);
      }
      if (previousProof) evidence(previousProof);
      lab.prepend(order);
      let phase = 'start';
      const proof = {};
      function prepare(stage) {
        setpoint.input.value = 60;
        demand.input.value = stage === 'practice' ? 10 : 20;
        experiment.input.value = stage === 'practice' ? 'step' : 'varying';
        noise.input.value = 'off';
        duration.input.value = 30;
        newTrial();
      }
      button.addEventListener('click', async () => {
        if (owner !== AutoLabOppdrag.key()) {
          message.textContent = 'Elevprofilen er endret. Åpne oppdraget på nytt.';
          button.disabled = true;
          return;
        }
        if (phase === 'start') {
          mode.input.value = 'p';
          gain.input.value = 2;
          prepare('practice');
          for (let t = 0; t < 30; t++) advance();
          reference = {...trial, seconds, points:[...points]};
          prepare('practice');
          phase = 'practice';
          message.textContent = 'Grunnforsøket med P er lagret. Finn en innstilling som reduserer restavviket etter lastspranget. Kjør 30 s og sammenlign kurvene.';
          button.textContent = 'Kontroller forsøket';
          return;
        }
        if (phase === 'reason') {
          proof.reason = reason.input.value;
          if (!AutoLabPID.check(proof)) {
            message.textContent = 'Undersøk hvilket regulatorledd som bygger opp en korreksjon når avviket varer over tid.';
            return;
          }
          button.disabled = true;
          try {
            const stored = await AutoLabOppdrag.finish(proof, config.ticket, owner);
            message.textContent = 'Prosessanlegget er i drift. ' + (stored ? 'Kompetansemerket er lagret.' : 'Arbeidsprøven er godkjent. Nettleseren kunne ikke lagre lokal progresjon.');
            order.querySelector('details')?.remove();
            evidence(proof);
            button.hidden = reason.field.hidden = true;
          } catch (error) {
            message.textContent = error.message || 'Kunne ikke lagre. Prøv igjen når nettet er tilbake.';
            button.disabled = false;
          }
          return;
        }
        const expected = phase === 'practice' ? '60/10/off/step' : '60/20/off/varying';
        const [trialMode, kp, ki, kd] = (trial.settings || '').split('/');
        const settings = {mode:trialMode, kp:Number(kp), ki:Number(ki || 0), kd:Number(kd || 0)};
        if (seconds !== 30 || trial.changed || trial.conditions !== expected || !AutoLabPID.qualifies(settings, phase)) {
          message.textContent = 'Prøven må oppfylle de tre kravene ved faste innstillinger gjennom 30 s. Sammenlign kurvene. Et nytt forsøk kan kjøres med andre regulatorverdier.';
          prepare(phase);
          return;
        }
        proof[phase] = settings;
        if (phase === 'practice') {
          reference = null;
          phase = 'transfer';
          prepare(phase);
          message.textContent = 'Ny driftsprøve: grunnlasten er nå 20 % og varierer. Velg et regulatoroppsett og prøv det selvstendig i 30 s.';
        } else {
          phase = 'reason';
          reason.field.hidden = false;
          button.textContent = 'Overlever stasjonen';
          message.textContent = 'Begge prøvene er godkjent. Begrunn hvorfor regulatoren kan kompensere for en vedvarende lastendring.';
        }
      }, {signal});
    }

    const resize = new ResizeObserver(draw);
    resize.observe(canvas);
    updateTrial();

    const article = host.closest('#learn');
    const visibility = new MutationObserver(() => { if (article.hidden && timer !== null) pause(); });
    if (article) visibility.observe(article, { attributes: true, attributeFilter: ['hidden'] });
    document.addEventListener('visibilitychange', () => { if (document.hidden && timer !== null) pause(); }, { signal });
    return () => { clearInterval(timer); visibility.disconnect(); resize.disconnect(); };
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

  function temperature(host, { signal }) {
    const process = range('Produksjonstemperatur', 20, 120, 80, '°C');
    const placement = pick('Montering', [['immersed', 'I produktstrømmen'], ['wall', 'Ved tankveggen']], 'immersed');
    const temperature = metric('Følertemperatur', 'sensorTemperature');
    const resistance = metric('Pt100-motstand (tilnærmet)', 'sensorResistance');
    const elapsed = metric('Tid', 'temperatureTime');
    let reading = 20;
    let seconds = 0;
    mount(host, signal, [process, placement], [temperature, resistance, elapsed], () => {
      setReadings([[temperature, reading, '°C'], [resistance, 100 + .385 * reading, 'Ω'], [elapsed, seconds, 's']]);
      return placement.input.value === 'wall'
        ? 'Veggmonteringen reagerer langsommere og trekkes mot romtemperaturen på 20 °C.'
        : 'Føleren tar gradvis igjen produktets temperatur. Motstanden stiger når føleren varmes opp.';
    }, [
      ['Gå 5 s frem', () => {
        const atWall = placement.input.value === 'wall';
        const target = atWall ? 20 + .8 * (Number(process.input.value) - 20) : Number(process.input.value);
        reading += (target - reading) * -Math.expm1(-5 / (atWall ? 15 : 5));
        seconds += 5;
      }],
      ['Nullstill føleren', () => { reading = 20; seconds = 0; }],
    ]);
    host.prepend(referenceTable('Pt100 · lineær øvingsmodell', ['Temperatur (°C)', 'Motstand (Ω)'],
      [['0', '100,00'], ['50', '119,25'], ['100', '138,50']]));
  }

  function pressure(host, { signal }) {
    const high = range('Trykk ved prosessuttak A', 60, 500, 250, 'kPa abs');
    const low = range('Trykk ved prosessuttak B', 60, 500, 200, 'kPa abs');
    const reference = pick('Trykkreferanse', [['abs', 'Vakuum (absolutt)'],
      ['gauge', 'Atmosfære (overtrykk)'], ['dp', 'Uttak B (differanse)']], 'gauge');
    const reading = metric('Instrumentavlesning', 'pressureReading');
    mount(host, signal, [reference, high, low], [reading], () => {
      const select = reference.input.value;
      low.field.hidden = select !== 'dp';
      const result = Number(high.input.value);
      if (select === 'dp') {
        reading.output.textContent = value(result - Number(low.input.value), 'kPa Δp');
        return 'Differansetrykk er A minus B. Hvis B har høyest trykk, er differansen negativ.';
      }
      if (select === 'gauge') {
        reading.output.textContent = value(result - atmosphere, 'kPa(g)');
        return 'Overtrykk er trykket relativt til atmosfæren. I øvingen er atmosfæretrykket 101,3 kPa absolutt.';
      }
      reading.output.textContent = value(result, 'kPa abs');
      return 'Absolutt trykk har vakuum som nullpunkt.';
    });
  }

  function level(host, { signal }) {
    const height = range('Væskenivå', 0, 4, 2, 'm');
    height.input.step = '.25';
    const density = pick('Væske', [['1000', 'Vann · 1 000 kg/m³'], ['800', 'Olje · 800 kg/m³']], '1000');
    const tankType = pick('Tank', [['open', 'Åpen · 0 kPa(g)'], ['closed', 'Lukket · 30 kPa(g)']], 'open');
    const bottom = metric('Bunntrykk relativt til luft', 'levelBottom');
    const dp = metric('Trykkforskjell bunn–topp', 'levelDP');
    const decoded = metric('Nivå ved vannskalering', 'levelDecoded');
    mount(host, signal, [height, density, tankType], [bottom, dp, decoded], () => {
      const head = pressureHead(Number(density.input.value), Number(height.input.value));
      const gas = tankType.input.value === 'closed' ? 30 : 0;
      setReadings([[bottom, head + gas, 'kPa(g)'], [dp, head, 'kPa Δp'], [decoded, head / gravity, 'm']]);
      return 'Differansen fjerner gasstrykket som er felles for begge uttak. Ved vannskalering gir en lettere væske for lavt vist nivå.';
    });
  }

  function flow(host, { signal }) {
    const dp = range('Differansetrykk over måleblende', 0, 100, 25, 'kPa');
    dp.input.step = '.25';
    const method = pick('Skalering i beregningen', [['root', 'Kvadratrot'], ['linear', 'Lineær']], 'root');
    const flowReading = metric('Beregnet volumstrøm', 'flowReading');
    mount(host, signal, [dp, method], [flowReading], () => {
      const share = Number(dp.input.value) / 100;
      flowReading.output.textContent = value(40 * (method.input.value === 'root' ? Math.sqrt(share) : share), 'm³/h');
      return method.input.value === 'root'
        ? 'Ved konstant tetthet følger volumstrømmen kvadratroten av differansetrykket.'
        : 'Lineær skalering gir riktig endepunkt, men undervurderer volumstrømmen mellom endepunktene.';
    });
  }

  function calibration(host, { signal }) {
    const reference = range('Temperaturreferanse', -20, 80, 30, '°C');
    reference.input.step = 25;
    const zero = range('Nulljustering', -.8, .8, 0, 'mA');
    const span = range('Spennjustering', -.8, .8, 0, 'mA');
    zero.input.step = span.input.step = '.08';
    zero.input.value = span.input.value = '0';
    const expected = metric('Forventet strøm', 'calExpected');
    const actual = metric('Målt strøm', 'calActual');
    const error = metric('Målt minus forventet', 'calError');
    const tolerance = metric('Vurdering mot ±0,16 mA', 'calTolerance');
    mount(host, signal, [reference, zero, span], [expected, actual, error, tolerance], () => {
      const share = fraction(Number(reference.input.value), -20, 80);
      const nominal = currentFor(share);
      const deviation = .32 + Number(zero.input.value) + (.32 + Number(span.input.value)) * share;
      setReadings([[expected, nominal, 'mA'], [actual, nominal + deviation, 'mA'], [error, deviation, 'mA']]);
      tolerance.output.textContent = Math.abs(deviation) <= .16 + 1e-9 ? 'Innenfor' : 'Utenfor';
      return 'Nulljusteringen flytter hele måleområdet. Spennjusteringen endrer stigningen og har størst utslag ved øvre endepunkt.';
    }, [['Tilbakestill benken', () => {
      reference.input.value = 30;
      zero.input.value = span.input.value = 0;
    }]]);
    host.prepend(referenceTable('Temperaturtransmitter · nominelt signal', ['Referanse (°C)', 'Forventet strøm (mA)'],
      [['−20', '4'], ['5', '8'], ['30', '12'], ['55', '16'], ['80', '20']]));
  }

  function diagram(host, { signal }) {
    const tags = {
      'V-101': ['Tank', 'V-101 mottar vann gjennom innløpsventilen. Vannet går videre fra tanken til forbrukerne.'],
      'LT-101': ['Nivåtransmitter', 'L står for nivå. T står for transmitter. LT-101 måler tanknivået og sender målesignal til LIC-101.'],
      'LIC-101': ['Nivåregulator med visning', 'L står for nivå, I for indikasjon og C for regulering. LIC-101 sammenligner måling og børverdi.'],
      'LV-101': ['Reguleringsventil', 'LV-101 endrer vanntilførselen når den mottar pådrag fra LIC-101. Se tegningens tegnforklaring for bokstaven V.'],
    };
    const selector = pick('Utforsk instrument eller utstyr',
      Object.entries(tags).map(([tag, [label]]) => [tag, tag + ' · ' + label]), 'LT-101');
    const figure = node('figure', '', 'process-diagram');
    const symbols = new Map();
    const connect = (caption, sequence, type) => {
      const row = node('ol', '', 'process-path ' + type);
      row.setAttribute('aria-label', caption);
      for (const label of sequence) {
        const item = node('li', label);
        if (label === 'LV-101') {
          const symbol = node('span', '▷◁', 'valve-symbol');
          symbol.setAttribute('aria-hidden', 'true');
          item.prepend(symbol);
        }
        if (Object.hasOwn(tags, label)) {
          item.dataset.tag = label;
          const parts = symbols.get(label) ?? [];
          parts.push(item);
          symbols.set(label, parts);
        }
        row.append(item);
      }
      figure.append(node('p', caption), row);
    };
    connect('Prosessrør · heltrukken linje', ['Tilførsel', 'LV-101', 'V-101', 'Forbrukere'], 'pipe');
    connect('Målesignal og pådrag · stiplet linje', ['LT-101', 'LIC-101', 'LV-101'], 'signal-path');
    figure.append(node('figcaption', 'LT-101 er koblet til nivået i V-101. Pilene viser retningen for vann eller signal.'));
    mount(host, signal, [selector], [], () => {
      for (const [tag, items] of symbols) {
        for (const item of items) item.classList.toggle('selected', tag === selector.input.value);
      }
      return tags[selector.input.value][1];
    });
    host.querySelector('.model-controls').before(figure);
  }

  function valve(host, { signal }) {
    const command = range('Kommando fra regulator', 0, 100, 50, '%');
    const difference = range('Trykkfall over ventilen', 0, 100, 100, 'kPa');
    const curve = pick('Ventilkarakteristikk', [['linear', 'Lineær'], ['equal', 'Modell av likeprosentlig']], 'linear');
    const air = pick('Instrumentluft', [['normal', 'Tilgjengelig'], ['lost', 'Bortfall']], 'normal');
    const fail = pick('Feilstilling ved luftbortfall', [['0', 'Fjærstengt'], ['100', 'Fjæråpen']], '0');
    const position = metric('Faktisk ventilstilling', 'valvePosition');
    const delivery = metric('Volumstrøm i øvingen', 'valveFlow');
    mount(host, signal, [command, difference, curve, air, fail], [position, delivery], () => {
      const stroke = Number(air.input.value === 'lost' ? fail.input.value : command.input.value);
      const share = stroke / 100;
      const capacity = curve.input.value === 'linear' ? share : (25 ** share - 1) / 24;
      const actualFlow = 60 * capacity * Math.sqrt(Number(difference.input.value) / 100);
      setReadings([[position, stroke, '%'], [delivery, actualFlow, 'm³/h']]);
      return air.input.value === 'lost'
        ? 'Ved luftbortfall flytter fjæren ventilen til valgt feilstilling i øvingen.'
        : 'Posisjonereren følger kommandoen i øvingen. Strømningen avhenger av ventilstilling, karakteristikk og trykkfall.';
    });
  }

  function industry(host, { signal }) {
    const reference = pick('Referansenivå ved I/O-prøve', [['0', '0 m'], ['2', '2 m'], ['4', '4 m']], '2');
    const span = pick('PLS-område for LT-101', [['8', '0–8 m'], ['4', '0–4 m']], '8');
    const mode = pick('Nivåregulering', [['manual', 'Manuell · 40 %'], ['pi', 'Automatisk PI']], 'manual');
    const demand = pick('Utløp til forbrukere', [['4', '4 L/s · normal last'], ['6', '6 L/s · økt last']], '4');
    const height = metric('Uavhengig nivå', 'industryLevel');
    const current = metric('Strømsignal fra LT-101', 'industryCurrent');
    const screen = metric('Vist nivå på HMI', 'industryHmi');
    const opening = metric('Stilling LV-101', 'industryValve');
    const time = metric('Tid ved valgt last', 'industryTime');
    const ioList = node('ul', '', 'lab-log');
    const ioLog = node('details');
    ioLog.open = true;
    ioLog.append(node('summary', 'I/O-prøver · siste seks kontroller'), ioList);
    const results = node('p', '', 'model-note');
    const checked = new Set();
    const passed = new Set();
    const band = level => level >= 1.8 && level <= 2.2;
    let level = 2, output = 40, integral = 0, seconds = 0, consecutive = 0;
    let ioMode = true;
    const actual = () => ioMode ? Number(reference.input.value) : level;
    const signalValue = () => currentFor(fraction(actual(), 0, 4));
    const displayed = () => scaled(signalValue(), 0, Number(span.input.value));
    const resetTrial = () => { seconds = consecutive = 0; };
    for (const { input } of [span, mode]) {
      input.addEventListener('input', () => { integral = 0; resetTrial(); }, { signal });
    }
    demand.input.addEventListener('input', resetTrial, { signal });
    reference.input.addEventListener('input', () => { ioMode = true; resetTrial(); }, { signal });
    mount(host, signal, [reference, span, mode, demand], [height, current, screen, opening, time], () => {
      setReadings([[height, actual(), 'm'], [current, signalValue(), 'mA'], [screen, displayed(), 'm'],
        [opening, output, '%'], [time, seconds, 's']]);
      opening.cell.hidden = time.cell.hidden = ioMode;
      results.textContent = 'Godkjente I/O-punkter: ' + checked.size + ' av 3 · Beståtte lastprøver: ' + passed.size + ' av 2.';
      if (checked.size === 3 && passed.size === 2 && span.input.value === '4' && mode.input.value === 'pi') {
        return 'Akseptkriteriene er oppfylt. Sammenstill målinger og begrunn tiltaket i skiftrapporten.';
      }
      if (ioMode) return 'I/O-prøve med simulert referanse. Sammenlign referanse, strømsignal og HMI før du går til drift.';
      if (mode.input.value === 'pi' && band(level)) return 'Nivået er i akseptområdet. Hold samme last og innstilling mens du samler flere målepunkter.';
      return 'Driftsprøve. Se om nivået stabiliserer seg innenfor 1,8–2,2 m ved denne lasten.';
    }, [
      ['Loggfør I/O-punkt', () => {
        ioMode = true;
        resetTrial();
        const ok = Math.abs(actual() - displayed()) <= .05;
        if (ok) checked.add(actual());
        const line = [value(actual(), 'm (referanse)'), value(signalValue(), 'mA'), value(displayed(), 'm (HMI)'),
          ok ? 'Innenfor ±0,05 m' : 'Avvik'].join(' · ');
        ioList.prepend(node('li', line));
        if (ioList.children.length > 6) ioList.lastElementChild.remove();
      }],
      ['Kjør 5 s drift', () => {
        ioMode = false;
        const e = 2 - displayed();
        const basis = 40 + 60 * e;
        if (mode.input.value === 'pi') integral = integrate(integral, 10 * e, basis, e);
        output = mode.input.value === 'pi' ? clamp(basis + integral, 0, 100) : 40;
        level = tankLevel(level, output / 10 - Number(demand.input.value), 5, .1, 4);
        seconds += 5;
        consecutive = band(level) ? consecutive + 1 : 0;
        if (mode.input.value === 'pi' && span.input.value === '4' && seconds >= 20 && consecutive >= 3) {
          passed.add(demand.input.value);
        }
      }],
      ['Nullstill arbeidsordren', () => {
        reference.input.value = 2;
        span.input.value = 8;
        mode.input.value = 'manual';
        demand.input.value = 4;
        level = 2;
        output = 40;
        integral = 0;
        ioMode = true;
        resetTrial();
        checked.clear();
        passed.clear();
        ioList.replaceChildren();
      }],
    ]);
    host.append(results, ioLog);
  }

  return { measurement, tank, control, diagnosis, temperature, pressure, level, flow, calibration, diagram, valve, industry };
})();
