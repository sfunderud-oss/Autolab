'use strict';

const DriveModels = (() => {
  const { formatNumber, textRenderer } = AutoLabUI;
  const write = textRenderer({ n_s: ['n', 's'], U_DC: ['U', 'DC'] });
  const value = (number, unit) => formatNumber(number) + ' ' + unit;
  const tau = 2 * Math.PI;

  function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text) write(element, text);
    if (className) element.className = className;
    return element;
  }

  function range(text, min, max, start, unit) {
    const field = node('label', '', 'model-control');
    const label = node('span', text);
    const output = node('span', '', 'control-value');
    const input = node('input');
    input.type = 'range';
    input.min = min;
    input.max = max;
    input.value = start;
    input.setAttribute('aria-label', text);
    field.append(label, output, input);
    const update = () => {
      output.textContent = value(Number(input.value), unit);
      input.setAttribute('aria-valuetext', output.textContent);
    };
    return { field, input, update };
  }

  function pick(text, values, start) {
    const field = node('label', '', 'model-control');
    const input = node('select');
    input.setAttribute('aria-label', text);
    for (const [key, label] of values) {
      const option = node('option', label);
      option.value = key;
      input.append(option);
    }
    input.value = start;
    field.append(node('span', text), input);
    return { field, input };
  }

  function metric(label, id) {
    const cell = node('div', '', 'model-metric');
    const output = node('dd');
    output.id = id;
    cell.append(node('dt', label), output);
    return { cell, output };
  }

  function motor(host, { signal }) {
    const frequency = range('Frekvens', 0, 60, 50, 'Hz');
    const poles = pick('Poltall', [2, 4, 6, 8].map(n => [n, String(n)]), 4);
    const slip = range('Sakking', 0, 12, 4, '%');
    const inputs = node('div', '', 'model-controls');
    inputs.append(frequency.field, poles.field, slip.field);

    const visual = node('div', '', 'motor-visual');
    visual.setAttribute('aria-hidden', 'true');
    const ring = node('div', '', 'motor-ring');
    const rotor = node('div', '', 'motor-rotor');
    const field = node('div', '', 'motor-field');
    rotor.append(node('i'), node('i'));
    ring.append(field, rotor);
    visual.append(ring);
    const legend = node('p', 'Ytre markører viser magnetfeltet. Indre markører viser rotoren. Bevegelsen er bremset ned.');
    legend.className = 'model-note';

    const speed = metric('Synkront turtall n_s', 'motorSync');
    const shaft = metric('Beregnet rotorturtall n', 'motorSpeed');
    const difference = metric('Differanse', 'motorGap');
    const metrics = node('dl', '', 'model-metrics');
    metrics.append(speed.cell, shaft.cell, difference.cell);
    const details = node('p', '', 'model-explanation');
    const summary = node('span', '', 'pilot-sr');
    summary.setAttribute('role', 'status');
    host.append(inputs, visual, legend, metrics, details, summary);

    function update() {
      frequency.update();
      slip.update();
      const f = Number(frequency.input.value);
      const p = Number(poles.input.value);
      const percent = Number(slip.input.value);
      const s = percent / 100;
      const synchronous = 120 * f / p;
      const actual = synchronous * (1 - s);
      speed.output.textContent = value(synchronous, 'o/min');
      shaft.output.textContent = value(actual, 'o/min');
      difference.output.textContent = value(synchronous - actual, 'o/min');
      visual.dataset.stopped = String(f === 0);
      field.style.animationDuration = (3000 / (synchronous || 1)) + 's';
      rotor.style.animationDuration = (3000 / (actual || 1)) + 's';
      field.replaceChildren(...Array.from({ length: p }, (_, i) => {
        const pole = node('i');
        pole.style.setProperty('--angle', (i * 360 / p) + 'deg');
        return pole;
      }));
      if (f === 0) {
        write(details, 'Ved 0 Hz roterer ikke feltet i modellen. Begge turtallene er 0 o/min, og differansen er også 0.');
      } else {
        write(details, 'n_s = 120 × ' + formatNumber(f) + ' / ' + p + ' = ' + speed.output.textContent +
          '. Ved ' + value(percent, '%') + ' sakking går rotoren med n = n_s × (1 − ' +
          formatNumber(s) + '), altså ' + shaft.output.textContent +
          '. Flere poler gir lavere feltturtall ved samme frekvens. Sakking senker rotorturtallet uten å endre feltturtallet.');
      }
    }

    function announce() {
      summary.textContent = 'Synkront ' + speed.output.textContent + ', rotor ' + shaft.output.textContent;
    }

    for (const control of [frequency, poles, slip]) {
      control.input.addEventListener('input', update, { signal });
      control.input.addEventListener('change', announce, { signal });
    }
    update();
  }

  const steps = [
    { name: 'Inngang AC', detail: 'Nettet tilfører trefaset vekselspenning med fast nettfrekvens. Kurven viser én av de tre fasespenningene.' },
    { name: 'Likeretter', detail: 'En diodebro leder fra fasen med høyest spenning til pluss og fra minus til fasen med lavest spenning. Differansen gir seks pulser per nettperiode med samme polaritet.' },
    { name: 'DC-mellomkrets', detail: 'Kondensatoren lades mot toppene og leverer energi mellom dem. Dermed blir spenningen jevnere, med litt rippel. Energien er lagret også en tid etter at strømforsyningen er koblet fra.' },
    { name: 'Vekselretter og PWM', detail: 'Effektbryterne kobler utgangsfasene til pluss eller minus på mellomkretsen. I det viste fasespenningparet gir differansen tre nivåer. Bredden på pulsene følger en langsom referanse, slik at motoren får en styrbar grunnkomponent.' },
  ];

  function graph(host, name) {
    const card = node('figure', '', 'wave-card');
    const title = node('figcaption', name);
    const canvas = node('canvas');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', name + ', normalisert mot tid');
    card.append(title, canvas);
    host.append(card);
    const context = canvas.getContext('2d');
    const draw = (curves, label) => {
      const width = Math.max(260, canvas.clientWidth);
      const height = 146;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * pixelRatio;
      canvas.height = height * pixelRatio;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      const left = 20, right = width - 20, middle = 63;
      context.font = '12px system-ui';
      for (let mark = 0; mark <= 4; mark++) {
        const x = left + (right - left) * mark / 4;
        context.strokeStyle = '#d5e2ec';
        context.beginPath();
        context.moveTo(x, 8);
        context.lineTo(x, 113);
        context.stroke();
        context.fillStyle = '#29475b';
        context.textAlign = mark === 0 ? 'left' : mark === 4 ? 'right' : 'center';
        context.fillText(mark * 20 + (mark === 4 ? ' ms' : ''), x, 136);
      }
      context.strokeStyle = '#547184';
      context.beginPath();
      context.moveTo(left, middle);
      context.lineTo(right, middle);
      context.stroke();
      for (const { color, points } of curves) {
        context.strokeStyle = color;
        context.lineWidth = 2;
        context.beginPath();
        points.forEach((y, i) => {
          const x = left + (right - left) * i / (points.length - 1);
          if (i) context.lineTo(x, middle - y * 46);
          else context.moveTo(x, middle - y * 46);
        });
        context.stroke();
      }
      canvas.setAttribute('aria-label', label);
    };
    return { card, draw };
  }

  function phaseDifference(t) {
    const phase = tau * 50 * t;
    const phases = [Math.sin(phase), Math.sin(phase - tau / 3), Math.sin(phase + tau / 3)];
    return (Math.max(...phases) - Math.min(...phases)) / Math.sqrt(3);
  }

  function drive(host, { signal }) {
    let selected = 0;
    const frequency = range('Utgangsfrekvens', 10, 60, 25, 'Hz');
    const voltage = pick('Inngang, linjespenning', [[230, '230 V'], [400, '400 V']], 400);
    const controls = node('div', '', 'model-controls');
    controls.append(voltage.field, frequency.field);

    const chain = node('div', '', 'drive-chain');
    chain.setAttribute('role', 'group');
    chain.setAttribute('aria-label', 'Trinn i energiflyten');
    const buttons = steps.map((step, i) => {
      const button = node('button', step.name, 'secondary');
      button.type = 'button';
      button.addEventListener('click', () => {
        selected = i;
        update();
        status.textContent = 'Viser ' + step.name;
      }, { signal });
      chain.append(button);
      return button;
    });

    const readings = node('dl', '', 'model-metrics');
    const grid = metric('Nettfrekvens', 'gridFrequency');
    const dc = metric('Ideell DC-topp, tomgang', 'busVoltage');
    const output = metric('Grunnfrekvens til motor', 'driveFrequency');
    readings.append(grid.cell, dc.cell, output.cell);
    const detail = node('p', '', 'model-explanation');
    const curves = node('div', '', 'wave-grid');
    const primary = graph(curves, 'Valgt signal');
    const base = graph(curves, 'Spenningsgrunnkomponent');
    const current = graph(curves, 'Motorstrøm');
    const note = node('p', 'Kurvene viser separate normaliserte størrelser over samme tidsvindu. Modellen gir verken målte spenningsverdier eller en beregnet strøm i ampere.', 'model-note');
    const status = node('span', '', 'pilot-sr');
    status.setAttribute('role', 'status');
    host.append(controls, chain, readings, detail, curves, note, status);

    function update() {
      const f = Number(frequency.input.value);
      const u = Number(voltage.input.value);
      frequency.update();
      grid.output.textContent = '50 Hz';
      dc.output.textContent = 'ca. ' + value(Math.round(Math.SQRT2 * u), 'V');
      output.output.textContent = value(f, 'Hz');
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === selected)));
      write(detail, steps[selected].detail + (selected === 3 ?
        ' Motorviklingenes induktans motvirker raske strømendringer. Derfor er motorstrømmen glattere enn pulsspenningen.' : ''));
      base.card.hidden = current.card.hidden = selected !== 3;

      const samples = 1600;
      const wave = fn => Array.from({ length: samples }, (_, index) => fn(.08 * index / (samples - 1)));
      const a = t => .8 * Math.sin(tau * f * t);
      const b = t => .8 * Math.sin(tau * f * t - tau / 3);
      const carrier = t => 4 * Math.abs((t * 600 % 1) - .5) - 1;
      const pwm = t => Number(a(t) > carrier(t)) - Number(b(t) > carrier(t));
      const forms = [t => Math.sin(tau * 50 * t), phaseDifference, t => .96 + .04 * Math.cos(tau * 300 * t), pwm];
      const labels = ['Vekselspenning, 50 Hz', 'Sekspulset likerettet spenning', 'Jevnere DC-spenning med rippel', 'PWM-utgang, pulsformet linjespenning'];
      primary.card.firstChild.textContent = labels[selected];
      primary.draw([{ color: '#007e77', points: wave(forms[selected]) }], labels[selected] + ', normalisert over 80 ms');
      if (selected === 3) {
        base.draw([{ color: '#124f96', points: wave(t => (a(t) - b(t)) / 2) }], 'Glatt spenningsgrunnkomponent, ' + value(f, 'Hz'));
        current.draw([{ color: '#a84d17', points: wave(t => .7 * Math.sin(tau * f * t - .45) + .035 * Math.sin(tau * 600 * t)) }], 'Illustrativ motorstrøm med liten svitsjerippel, ' + value(f, 'Hz'));
      }
    }

    frequency.input.addEventListener('input', update, { signal });
    voltage.input.addEventListener('input', update, { signal });
    const announce = () => { status.textContent = 'Grunnfrekvens ' + output.output.textContent + ', mellomkrets ' + dc.output.textContent; };
    frequency.input.addEventListener('change', announce, { signal });
    voltage.input.addEventListener('change', announce, { signal });
    window.addEventListener('resize', update, { signal });
    update();
  }

  return { motor, drive, controls: { node, range, pick, metric, value } };
})();
