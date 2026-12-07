'use strict';

const mountMx2 = (() => {
  // Omron I570-E2-02F §§2-5, 3-3-2, 3-3-4, 3-4 and 3-5. The pilot uses a subset
  // of the menus and integer input steps chosen for the fictional scenarios.
  const parameters = {
    d001: { label: 'Utgangsfrekvens', unit: 'Hz' },
    d003: { label: 'Rotasjonsretning' },
    F001: { label: 'Frekvensreferanse', unit: 'Hz', min: 0, max: 50 },
    F002: { label: 'Akselerasjonstid', unit: 's', min: 1, max: 20 },
    F003: { label: 'Deselerasjonstid', unit: 's', min: 1, max: 20 },
    F004: { label: 'Retning ved lokal RUN', min: 0, max: 1 },
    A001: { label: 'Kilde til frekvensreferanse', min: 1, max: 2 },
    A002: { label: 'Kilde til startkommando', min: 1, max: 2 },
  };
  const groups = [
    ['d001', 'd003'], ['F001', 'F002', 'F003', 'F004'], ['A001', 'A002'],
    ['b001'], ['C001'], ['H001'], ['P001'], ['U001'],
  ];
  const referenceLimit = 50;
  const liveParameters = new Set(['F001', 'F002', 'F003']);
  const legacyFreeStorage = 'autolab.frekvens.mx2.v01';
  const scenarios = {
    guided: {
      name: 'Veiledet trening',
      defaults: { F001: 20, F002: 5, F003: 8, F004: 0, A001: 1, A002: 1 },
      target: { F001: 25, F002: 5, F003: 8, A001: 2, A002: 2 },
      text: 'Gå fra 0.00 til d001 med CYCLE. Trykk CYCLE to ganger til A001. Åpne med SET, endre 01 til 02 med ▲ og lagre med SET. Velg A002 med ▲, åpne verdien og gjør det samme. Når RUN-tast lyser, kan panelet sende startkommando.',
      follow: 'Bruk CYCLE til F001, åpne med SET, still inn 25 Hz og lagre. Gå til d001 med langt trykk på CYCLE. Start med RUN, se utgangen stige og stans med STOP/RESET. Forutsi tiden opp til 25 Hz når F002 = 5 s.',
    },
    free: {
      name: 'Fri utforsking',
      defaults: { F001: 20, F002: 4, F003: 4, F004: 0, A001: 2, A002: 2 },
      text: 'Endre én innstilling om gangen. Prøv to ulike rampetider ved samme referanse. Trykk SET for å lagre, eller forlat verdien med CYCLE. En simulert omstart viser hvilke verdier som er lagret.',
    },
    independent: {
      name: 'Selvstendig oppdrag',
      defaults: { F001: 15, F002: 5, F003: 5, F004: 0, A001: 1, A002: 1 },
      target: { F001: 30, F002: 6, F003: 4, A001: 2, A002: 2 },
      text: 'Klargjør transportbåndets øvingsomformer for lokal betjening. Arbeidsordren angir 30 Hz, akselerasjonstid 6 s og deselerasjonstid 4 s. Lagre innstillingene, start, vent til referansen er nådd og stans fra panelet. Kontroller at lagrede verdier overlever en simulert omstart.',
    },
  };
  const fmt = AutoLabUI.formatNumber;

  function readFree(defaults, profile, freeStorage) {
    try {
      const stored = JSON.parse(localStorage.getItem(freeStorage) ?? (AutoLabProfile.ownsLegacy(profile, true) ? localStorage.getItem(legacyFreeStorage) : null));
      return Object.fromEntries(Object.entries(defaults).map(([code, fallback]) => {
        const { min, max } = parameters[code];
        const value = stored?.[code];
        return [code, Number.isInteger(value) && value >= min && value <= max ? value : fallback];
      }));
    } catch {
      return { ...defaults };
    }
  }

  return function mount(host, { signal, mode = 'guided' }) {
    const profile = AutoLabProfile.current();
    const freeStorage = AutoLabStore.scopedKey(legacyFreeStorage, profile);
    const create = (tag, text, className) => {
      const element = document.createElement(tag);
      if (text) element.textContent = text;
      if (className) element.className = className;
      return element;
    };

    const lab = create('div', '', 'mx2-lab');
    const modeLabel = create('label', 'Øvingsmodus', 'mx2-mode');
    const modePick = create('select');
    for (const [key, scenario] of Object.entries(scenarios)) {
      const option = create('option', scenario.name);
      option.value = key;
      modePick.append(option);
    }
    modeLabel.append(modePick);
    const instructions = create('p');
    const follow = create('p');
    const panel = create('div', '', 'mx2-panel');
    panel.setAttribute('role', 'group');
    panel.setAttribute('aria-label', 'Virtuelt betjeningspanel');
    const plate = create('div', '3G3MX2 · treningspanel', 'mx2-plate');
    const lamps = create('ul', '', 'mx2-lamps');
    const lights = ['PWR', 'RUN', 'PRG', 'Hz', 'RUN-tast'].map(text => {
      const lamp = create('li', text);
      lamps.append(lamp);
      return lamp;
    });
    const display = create('output', '', 'mx2-display');
    display.id = 'mx2Display';
    display.setAttribute('aria-label', 'Paneldisplay');
    display.setAttribute('aria-live', 'off');
    const description = create('p', '', 'mx2-code');
    const keys = create('div', '', 'mx2-keys');

    function key(text, label, fn, style) {
      const button = create('button', text, style);
      button.type = 'button';
      button.setAttribute('aria-label', label);
      if (fn) button.addEventListener('click', fn, { signal });
      keys.append(button);
      return button;
    }

    key('RUN', 'RUN', start, 'mx2-run');
    key('▲', 'Øk', () => step(1));
    key('STOP/RESET', 'STOP/RESET', stop, 'mx2-stop');
    const cycleKey = key('CYCLE', 'CYCLE');
    key('▼', 'Reduser', () => step(-1));
    key('SET', 'SET', set);
    panel.append(plate, lamps, display, description, keys);

    const sidebar = create('div', '', 'mx2-side');
    const meter = create('progress');
    meter.max = referenceLimit;
    meter.setAttribute('aria-label', 'Simulert utgangsfrekvens');
    const actual = create('strong');
    actual.id = 'mx2Output';
    const settings = create('dl', '', 'mx2-settings');
    const readings = Object.fromEntries([
      ['reference', 'Aktiv referanse'], ['runMode', 'Motordrift'], ['storage', 'Sist lagret'],
    ].map(([id, label]) => {
      const output = create('dd');
      output.id = 'mx2-' + id;
      settings.append(create('dt', label), output);
      return [id, output];
    }));
    const monitorButton = create('button', 'Vis d001 (langt CYCLE)', 'secondary');
    const restartButton = create('button', 'Simulert omstart', 'secondary');
    const taskButton = create('button', 'Kontroller arbeidsoppdrag', 'secondary');
    for (const button of [monitorButton, restartButton, taskButton]) button.type = 'button';
    const message = create('p', '', 'mx2-message');
    message.setAttribute('role', 'status');
    sidebar.append(actual, meter, settings, monitorButton, restartButton, taskButton, message);
    const bench = create('div', '', 'mx2-bench');
    bench.append(panel, sidebar);
    lab.append(modeLabel, instructions, follow, bench);
    host.append(lab);

    let saved, active, group, position, data, draft, running, output, lastTime;
    let reachedReference, stoppedAfterRun, checkedRestart, lastSaved;
    let holdTimer = null;
    let longPress = false;
    let keyboardHeld = false;
    let interval = null;
    const code = () => groups[group][position];
    const uncertain = 'Kontrollert mot I570-E2-02F. Bruk skolens typeskilt og riktig manual før overføring til fysisk utstyr.';

    function notify(text) {
      message.textContent = text;
    }

    function render() {
      const currentCode = code();
      const parameter = parameters[currentCode];
      const virtualFrequency = active.A001 === 2 ? active.F001 : 0;
      actual.textContent = fmt(output) + ' Hz ut';
      meter.value = output;
      const driveMode = running
        ? (virtualFrequency === 0 ? 'Startkommando · 0 Hz' : output === virtualFrequency ? 'Kjører' : 'Regulerer')
        : (output > 0 ? 'Bremser ned' : 'Stoppet');
      readings.reference.textContent = active.A001 === 2 ? fmt(virtualFrequency) + ' Hz fra F001' : 'Terminal · ingen signalverdi i øvingen';
      readings.runMode.textContent = driveMode;
      readings.storage.textContent = lastSaved || 'Øvingsoppsett';
      const number = currentCode === 'd001' ? output :
        currentCode === 'F001' && active.A001 === 1 ? virtualFrequency : draft;
      let text = currentCode;
      if (data) {
        if (currentCode === 'd003') text = output <= 0 ? 'STOP' : active.F004 === 1 ? 'REV' : 'FWD';
        else text = parameter.unit ? number.toFixed(2) : String(number).padStart(2, '0');
      }
      if (display.textContent !== text) display.textContent = text;
      description.textContent = currentCode + ' · ' + (parameter?.label ?? 'Gruppe uten øvingsparametere') +
        (data && parameter?.unit ? ' · ' + parameter.unit : '');
      const states = [true, output > 0, Boolean(parameter && !currentCode.startsWith('d')), data && parameter?.unit === 'Hz', active.A002 === 2];
      lights.forEach((lamp, index) => {
        lamp.dataset.on = String(states[index]);
        lamp.setAttribute('aria-label', lamp.textContent + (states[index] ? ' på' : ' av'));
      });
    }

    function tick() {
      const now = performance.now();
      const elapsed = (now - lastTime) / 1000;
      lastTime = now;
      const target = running && active.A001 === 2 ? active.F001 : 0;
      const time = target > output ? active.F002 : active.F003;
      const change = elapsed * referenceLimit / time;
      const previous = output;
      output = target > output ? Math.min(target, output + change) : Math.max(target, output - change);

      const targetSettings = scenarios[mode].target;
      if (targetSettings && running && output === targetSettings.F001 && settingsMatch(targetSettings)) {
        reachedReference = true;
      }
      if (!running && output === 0 && reachedReference) stoppedAfterRun = true;
      if (previous !== output) render();
      if (output === target) pauseRamp();
    }

    function pauseRamp() {
      window.clearInterval(interval);
      interval = null;
    }

    function ramp() {
      if (interval === null) {
        lastTime = performance.now();
        interval = window.setInterval(tick, 60);
      }
    }

    function resetDisplay() {
      group = position = 0;
      data = true;
      draft = 0;
    }

    function loadScenario() {
      pauseRamp();
      const scenario = scenarios[mode];
      saved = mode === 'free' ? readFree(scenario.defaults, profile, freeStorage) : { ...scenario.defaults };
      active = { ...saved };
      running = false;
      output = 0;
      reachedReference = stoppedAfterRun = checkedRestart = false;
      lastSaved = '';
      instructions.textContent = scenario.text;
      follow.textContent = scenario.follow ?? '';
      follow.hidden = !scenario.follow;
      taskButton.hidden = !scenario.target;
      resetDisplay();
      render();
      notify(uncertain);
    }

    function settingsMatch(target) {
      return Object.entries(target).every(([key, value]) => saved[key] === value);
    }

    function leaveData() {
      data = false;
      draft = 0;
    }

    function goToMonitor() {
      resetDisplay();
      render();
      notify('d001 viser utgangsfrekvensen i Hz.');
    }

    function cycle() {
      if (data) {
        const current = code();
        leaveData();
        if (liveParameters.has(current) && active[current] !== saved[current]) {
          notify('Verdien er aktiv i modellen, men er ikke lagret. Simulert omstart henter den lagrede verdien.');
        } else {
          notify('Tilbake til funksjonskoden uten lagring.');
        }
      } else {
        group = (group + 1) % groups.length;
        position = 0;
        notify('Funksjonsgruppe ' + code()[0] + '.');
      }
      render();
    }

    function mayEdit(currentCode) {
      if (currentCode.startsWith('d')) return false;
      if (currentCode === 'F001' && active.A001 !== 2) {
        notify('F001 kan endres når A001 er satt til 02. Nå viser F001 ekstern frekvenskommando i modellen.');
        return false;
      }
      if ((currentCode.startsWith('A') || currentCode === 'F004') && (running || output > 0)) {
        notify('Stans omformeren før du endrer ' + (currentCode === 'F004' ? 'rotasjonsvalget.' : 'kommandokilden.'));
        return false;
      }
      return true;
    }

    function step(direction) {
      if (!data) {
        position = Math.max(0, Math.min(groups[group].length - 1, position + direction));
      } else if (mayEdit(code())) {
        const currentCode = code();
        const { min, max } = parameters[currentCode];
        draft = Math.min(max, Math.max(min, draft + direction));
        if (liveParameters.has(currentCode)) {
          active[currentCode] = draft;
          ramp();
          notify('Endringen er aktiv. SET lagrer verdien for neste økt.');
        } else {
          notify('Endringen trer i kraft når du lagrer med SET.');
        }
      } else if (code().startsWith('d')) {
        notify(code() + ' er en avlesning i dette øvingsoppsettet.');
      }
      render();
    }

    function set() {
      const currentCode = code();
      if (!parameters[currentCode]) {
        notify('Denne gruppen er med for menynavigasjon. Innholdet inngår ikke i pilotøvelsen.');
        return;
      }
      if (!data) {
        draft = active[currentCode] ?? 0;
        data = true;
        notify(currentCode.startsWith('d') ? 'Viser monitorverdien i modellen.' : 'Viser parameterverdien.');
      } else if (mayEdit(currentCode)) {
        active[currentCode] = saved[currentCode] = draft;
        lastSaved = currentCode + ' = ' + (parameters[currentCode].unit
          ? fmt(draft) + ' ' + parameters[currentCode].unit : String(draft).padStart(2, '0'));
        let persistent = true;
        if (mode === 'free') {
          try { localStorage.setItem(freeStorage, JSON.stringify(saved)); } catch { persistent = false; }
        }
        leaveData();
        notify('Lagret ' + lastSaved + (persistent ? '.' : ' i åpen økt. Nettleserlagring er utilgjengelig.'));
        ramp();
      }
      render();
    }

    function start() {
      if (active.A002 !== 2) {
        notify('RUN-tasten er av. A002 velger hvilken kilde som kan starte omformeren.');
        return;
      }
      running = true;
      notify(active.A001 === 2 ? 'Start på panelet. Følg utgangen i d001.' :
        'Startkommandoen er lokal. Utgangen er 0 Hz fordi øvingen ikke har eksternt referansesignal.');
      render();
      ramp();
    }

    function stop() {
      running = false;
      notify(output > 0 ? 'Stoppkommando mottatt. Utgangen følger deselerasjonsrampen.' : 'Omformeren står.');
      render();
      ramp();
    }

    modePick.value = mode;
    modePick.addEventListener('change', () => {
      mode = modePick.value;
      loadScenario();
    }, { signal });

    function beginHold() {
      longPress = false;
      holdTimer = window.setTimeout(() => {
        longPress = true;
        goToMonitor();
      }, 1000);
    }

    function clearHold() {
      window.clearTimeout(holdTimer);
      holdTimer = null;
    }

    cycleKey.addEventListener('pointerdown', beginHold, { signal });
    cycleKey.addEventListener('pointerup', clearHold, { signal });
    cycleKey.addEventListener('pointercancel', clearHold, { signal });
    cycleKey.addEventListener('pointerleave', clearHold, { signal });
    cycleKey.addEventListener('click', () => {
      if (!longPress) cycle();
      longPress = false;
    }, { signal });
    cycleKey.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      if (!keyboardHeld) {
        keyboardHeld = true;
        beginHold();
      }
    }, { signal });
    cycleKey.addEventListener('keyup', event => {
      if (!keyboardHeld || (event.key !== 'Enter' && event.key !== ' ')) return;
      event.preventDefault();
      keyboardHeld = false;
      clearHold();
      if (!longPress) cycle();
      longPress = false;
    }, { signal });
    cycleKey.addEventListener('blur', () => {
      keyboardHeld = false;
      clearHold();
    }, { signal });
    monitorButton.addEventListener('click', goToMonitor, { signal });
    restartButton.addEventListener('click', () => {
      const target = scenarios[mode].target;
      checkedRestart = Boolean(target && stoppedAfterRun && !running && output === 0 && settingsMatch(target));
      pauseRamp();
      active = { ...saved };
      running = false;
      output = 0;
      resetDisplay();
      render();
      notify('Simulert omstart. Lagrede innstillinger er hentet, og d001 viser 0 Hz.');
    }, { signal });
    taskButton.addEventListener('click', () => {
      const target = scenarios[mode].target;
      if (!settingsMatch(target)) notify('Kontroller at alle verdiene i oppdraget er valgt og lagret.');
      else if (!stoppedAfterRun || running || output > 0) notify('Start lokalt, vent til referansen er nådd og stans fra panelet.');
      else if (mode === 'independent' && !checkedRestart) notify('Utfør en simulert omstart og kontroller at de lagrede verdiene fortsatt gjelder.');
      else notify('Oppdraget er gjennomført. Forklar forskjellen mellom referanse, utgangsfrekvens og et sikkert stopp.');
    }, { signal });

    loadScenario();
    return () => {
      pauseRamp();
      clearHold();
    };
  };
})();
