'use strict';

const AutoLabTapping = (() => {
  // Øvingsdata: ønsket ml, tillatt avvik i ml, ml/s og lukketid i sekunder.
  const series = [
    [300, 25, 120, .3], [350, 18, 150, .4],
    [400, 14, 200, .4], [450, 12, 240, .5],
    [500, 8, 240, .6], [320, 6, 160, .8],
  ];
  const products = [
    ['Brevann', '#b7fff9', '#17dada', '#006bb5'],
    ['Solglød', '#fff099', '#ff9a30', '#d74331'],
    ['Nordlys', '#f0caff', '#ba80ff', '#6437c6'],
    ['Nattskift', '#c5ff96', '#6ae892', '#0b8873'],
  ];
  const rewards = ['Finventil', 'Nivålaser', 'Nattskift'];
  const names = ['Gjør strømmen halvparten så stor med finventilen.',
    'Den hvite laserlinjen viser hvor nivået vil ende hvis du slipper nå.',
    'Nye blandinger, nye krav. Se hvor presist du kan levere.'];
  const fmt = n => n.toLocaleString('nb-NO', { maximumFractionDigits: 2 });
  const level = volume => 344 - volume * .31;
  const full = 600;

  // Konstant strøm mens ventilen er åpen. Lineær lukking gir et trekantareal q × T / 2.
  function closure(q, seconds, elapsed) {
    const t = Math.min(seconds, elapsed);
    return q * t * (1 - t / (2 * seconds));
  }

  function recipe(index) {
    if (index < series.length) return series[index];
    // Samme oppdrag etter omlasting. Hvert nytt trinn varierer minst én innstilling.
    return [250 + index * 70 % 290, 5 + index % 5, 120 + index * 40 % 180, (3 + index % 6) / 10];
  }

  let dispose;
  function close() {
    dispose?.();
    dispose = null;
  }

  function render(host, ticket) {
    close();
    const owner = AutoLabOppdrag.key();
    const key = owner + '.tapping.v1';
    const abort = new AbortController();
    const listen = (element, type, fn) => element.addEventListener(type, fn, {signal: abort.signal});
    host.innerHTML = `<div class="tp-art">
      <div class="tp-ribbon"><span class="tp-live">Tappeverket</span><span class="tp-stage"></span>
        <button class="tp-sound" type="button" aria-pressed="false">Lyd av</button></div>
      ${tappeScene()}
      <div class="tp-info"><span class="tp-flow"></span><span class="tp-time"></span><span class="tp-tail"></span></div>
    </div>
    <div class="tp-panel">
      <div class="tp-head"><h3 class="tp-name"></h3><span class="tp-count"></span></div>
      <div class="tp-goal"></div><div class="tp-change" hidden></div>
      <div class="tp-gauge" aria-hidden="true"><div></div><i></i></div>
      <div class="tp-command" role="status"></div>
      <div class="tp-controls">
        <div class="tp-mode" role="group" aria-label="Ventilstyring">
          <button type="button" aria-pressed="true">Manuell</button>
          <button type="button" aria-pressed="false">Autostopp</button>
        </div>
        <label class="tp-setting" hidden>Stopp ved (ml)
          <input type="number" inputmode="decimal" min="1" max="600" step="0.5" required>
        </label>
        <button type="button" class="tp-fill">Hold inne for å fylle</button>
        <button type="button" class="tp-fine" aria-pressed="false" hidden>Finventil av</button>
      </div>
      <button type="button" class="tp-next" hidden></button>
      <div class="tp-tools">
        <details><summary>Hvordan treffe?</summary><p></p><a href="prosess.html#kapittel-8">Utforsk mengdemåling →</a></details>
        <button type="button" class="tp-empty">Tøm flaske</button>
      </div>
      <div class="tp-prize"></div>
      <button class="tp-back" type="button" hidden>Tilbake til aktiv ordre</button>
      <small class="tp-storage" hidden>Lagring er sperret. Fremdriften varer til du går ut av spillet.</small>
    </div>
    <div class="tp-shelf">
      <div><h4>Min samling</h4><p>Fullfør en ordre for å samle flasken. Treff innenfor 1 ml på begge for gull.</p></div>
      <div class="tp-bottles" role="group" aria-label="Spill en ordre på nytt"></div>
    </div>`;
    const elements = new Map();
    function el(name) {
      if (!elements.has(name)) elements.set(name, host.querySelector('.tp-' + name));
      return elements.get(name);
    }
    const command = el('command'), fill = el('fill'), next = el('next');
    const [manual, auto] = el('mode').children;
    const input = el('setting').querySelector('input');
    let index = 0, frame, timer, sound, replay = false;
    const record = {count:0, gold:[]};
    let target, margin, rate, seconds, volume, atStop, started, startVolume, limit;
    let phase, automatic = false, fine = false, misses = 0, pointer = null;
    const q = () => fine ? rate / 2 : rate;
    // På nattskiftet endrer pumpen driftspunkt ved halv målverdi.
    const changeAt = () => index >= series.length ? target / 2 : 0;
    const firstRate = () => q() * (index % 2 ? 1.5 : .5);
    const rateAt = ml => ml < changeAt() ? firstRate() : q();
    const tail = (flow = q()) => closure(flow, seconds, seconds);
    function fillVolume(elapsed) {
      const before = Math.max(0, changeAt() - startVolume);
      const t = before / firstRate();
      return startVolume + (elapsed < t ? elapsed * firstRate() : before + (elapsed - t) * q());
    }
    function fillDuration(stop) {
      const before = Math.max(0, Math.min(stop, changeAt()) - startVolume);
      return before / firstRate() + (stop - startVolume - before) / q();
    }
    function sync() {
      try {
        const data = JSON.parse(localStorage.getItem(key));
        if (Number.isSafeInteger(data?.count) && data.count > record.count && data.count < 1000000) {
          record.count = data.count;
        }
        if (Array.isArray(data?.gold)) {
          for (const i of data.gold) {
            if (Number.isInteger(i) && i >= 0 && i < Math.min(record.count, 8) && !record.gold.includes(i)) record.gold.push(i);
          }
        }
      } catch { el('storage').hidden = false; }
    }
    function collection() {
      const list = el('bottles');
      list.replaceChildren();
      products.forEach(([name,light,,deep], i) => {
        const earned = record.count >= 2 * (i + 1);
        const gold = record.gold.includes(i * 2) && record.gold.includes(i * 2 + 1);
        const button = document.createElement('button');
        button.type = 'button';
        button.disabled = !earned;
        button.classList.toggle('tp-locked', !earned);
        button.style.setProperty('--tp-light', light);
        button.style.setProperty('--tp-deep', deep);
        button.innerHTML = tappeBottle(i, gold) + '<span>' + name + '<small>' +
          (!earned ? 'Låst' : gold ? 'Gull · Spill igjen' : 'Jakt på gull') + '</small></span>';
        button.onclick = () => {
          replay = true;
          index = i * 2;
          fine = false;
          load();
          host.scrollIntoView({block:'start'});
          fill.focus({preventScroll:true});
        };
        list.append(button);
      });
    }
    const active = () => !abort.signal.aborted && !host.closest('[hidden]') && owner === AutoLabOppdrag.key();
    function beep(frequency, duration) {
      if (!sound || sound.state !== 'running') return;
      const tone = sound.createOscillator(), gain = sound.createGain();
      const now = sound.currentTime;
      tone.frequency.value = frequency;
      gain.gain.setValueAtTime(.045, now);
      gain.gain.exponentialRampToValueAtTime(.001, now + duration);
      tone.connect(gain).connect(sound.destination);
      tone.start(now);
      tone.stop(now + duration);
    }
    const soundButton = el('sound');
    soundButton.hidden = !window.AudioContext;
    soundButton.onclick = () => {
      if (sound) {
        sound.close();
        sound = null;
      } else {
        sound = new AudioContext();
        sound.resume().then(() => beep(610, .09));
      }
      soundButton.setAttribute('aria-pressed', String(!!sound));
      soundButton.textContent = sound ? 'Lyd på' : 'Lyd av';
    };

    function draw(flow = 0) {
      const y = level(volume);
      if (phase === 'filling') el('flow').textContent = fmt(flow) + ' ml/s';
      el('liquid').setAttribute('transform', 'translate(0 ' + (volume ? y : 358) + ')');
      el('display').textContent = fmt(Math.round(volume * 10) / 10) + ' ml';
      el('gauge').firstElementChild.style.width = volume / full * 100 + '%';
      const stream = el('stream');
      stream.setAttribute('d', 'M420 94V' + y);
      stream.setAttribute('stroke-width', String(4 + flow * .05));
      stream.setAttribute('opacity', flow > 0 ? '.9' : '0');
      el('forecast').style.display = record.count >= 4 && phase === 'filling' ? '' : 'none';
      el('forecast').setAttribute('transform', 'translate(0 ' + level(Math.min(full, volume + tail(flow))) + ')');
    }
    function setPhase(name) {
      phase = name;
      host.dataset.phase = name;
      const idle = name === 'ready';
      for (const control of [manual, auto, input, el('fine')]) control.disabled = !idle;
      // Hold-knappen må beholde pekerfangst og tastaturfokus frem til slipp.
      fill.setAttribute('aria-disabled', String(!idle && (automatic || name !== 'filling')));
      el('empty').disabled = !idle || !volume;
      next.hidden = !['passed', 'reject', 'retry'].includes(name);
      el('controls').hidden = !next.hidden || name === 'shipping';
      el('tools').hidden = ['passed', 'shipping'].includes(name);
      el('back').hidden = !replay || !['ready','passed','reject'].includes(name);
      for (const [i, button] of Array.from(el('bottles').children).entries()) {
        button.disabled = record.count < 2 * (i + 1) || !['ready','passed','reject'].includes(name);
      }
    }
    function settings() {
      manual.setAttribute('aria-pressed', String(!automatic));
      auto.setAttribute('aria-pressed', String(automatic));
      el('setting').hidden = !automatic;
      fill.textContent = automatic ? 'Start fylling' : volume ? 'Hold inne for å etterfylle' : 'Hold inne for å fylle';
      el('fine').hidden = record.count < 2;
      el('fine').setAttribute('aria-pressed', String(fine));
      el('fine').textContent = fine ? 'Finventil på' : 'Finventil av';
      el('flow').textContent = fmt(rateAt(volume)) + ' ml/s';
      el('change').hidden = !changeAt();
      el('change').textContent = 'Pumpen skifter fra ' + fmt(firstRate()) + ' til ' + fmt(q()) +
        ' ml/s ved ' + changeAt() + ' ml. Beregn etterløpet med den siste strømmen.';
      el('time').textContent = 'Lukketid ' + fmt(seconds) + ' s';
      el('tail').textContent = (changeAt() ? 'Ved mål +' : 'Etterløp ') + fmt(tail()) + ' ml';
      el('tools').querySelector('p').textContent =
        'Når du stenger, synker strømmen jevnt til null. Etterløp = ' + fmt(q()) + ' ml/s × ' + fmt(seconds) +
        ' s ÷ 2 = ' + fmt(tail()) + ' ml. Trekk etterløpet fra målet. Velg Autostopp for å stille inn stoppvolumet uten tidspress.' +
        (misses >= 2 ? ' Prøv å stenge ved ' + target + ' − ' + fmt(tail()) + ' = ' + fmt(target - tail()) + ' ml.' : '');
    }

    function ready() {
      volume = 0;
      pointer = null;
      setPhase('ready');
      settings();
      draw();
      command.textContent = automatic ? 'Angi volumet som skal utløse stenging. Husk etterløpet.'
        : 'Slipp før den gule streken. Det renner ' + fmt(tail()) + ' ml til etter at du slipper.';
    }
    function load() {
      [target, margin, rate, seconds] = recipe(index);
      const order = Math.floor(index / 2);
      const [name, light, tone, deep] = products[Math.min(order, 3)];
      host.style.setProperty('--tp-light', light);
      host.style.setProperty('--tp-tone', tone);
      host.style.setProperty('--tp-deep', deep);
      el('name').textContent = name;
      el('stage').textContent = (replay ? 'Omspill ' : 'Ordre ') + (order + 1);
      el('count').textContent = 'Flaske ' + (index % 2 + 1) + ' / 2';
      el('goal').textContent = 'Fyll ' + target + ' ml ± ' + margin + ' ml';
      el('aim').setAttribute('transform', 'translate(0 ' + level(target) + ')');
      el('target').textContent = target + ' ml';
      el('band').setAttribute('y', -margin * .31);
      el('band').setAttribute('height', margin * .62);
      const zone = el('gauge').lastElementChild;
      zone.style.left = (target - margin) / full * 100 + '%';
      zone.style.width = margin * 2 / full * 100 + '%';
      el('prize').textContent = replay ? (record.gold.includes(index) ? 'Gull allerede sikret på denne flasken.' : 'Gull krever et avvik på høyst 1 ml per flaske.') : order < 3 ? 'Lever begge for å låse opp ' + rewards[order].toLowerCase() + '.'
        : 'Nattskift · ' + index + ' flasker levert. Ny blanding for hver flaske.';
      collection();
      input.value = '';
      misses = 0;
      el('tools').querySelector('details').open = false;
      ready();
    }

    async function deliver() {
      setPhase('checking');
      command.textContent = 'Kontrollerer leveransen …';
      const config = await AutoLabOppdrag.settings();
      if (!active()) return;
      if (config.ticket !== ticket || !config.game || !!config.ticket !== !!AutoLabProfile.classAccount()) {
        setPhase('retry');
        command.textContent = 'Sjekk nettet og prøv igjen. Ved endret spillmodus eller elevøkt må du laste siden på nytt.';
        next.textContent = 'Prøv levering igjen';
        return;
      }
      sync();
      const prior = record.count;
      const count = index + 1;
      const gap = Math.abs(volume - target);
      const gilded = gap <= 1;
      if (index < 8 && gilded && !record.gold.includes(index)) record.gold.push(index);
      record.count = Math.max(prior, count);
      try { localStorage.setItem(key, JSON.stringify(record)); } catch { el('storage').hidden = false; }
      if (prior < count && count <= products.length * 2 && count % 2 === 0) {
        AutoLabData.activity({module: 'prosess', chapter: 'k8'}, 'tapping-ordre-' + count / 2);
      }
      setPhase('passed');
      beep(880, .18);
      el('label').innerHTML = tappeLabel(Math.min(3, Math.floor(index / 2)), gilded);
      collection();
      const result = (gap === 0 ? 'Blink!' : 'Godkjent!') + ' ' + fmt(Math.round(atStop * 10) / 10) + ' + ' + fmt(tail(rateAt(atStop))) + ' = ' + fmt(volume) + ' ml.';
      const prize = !replay && count % 2 === 0 && rewards[count / 2 - 1];
      command.textContent = result + (prize ? ' ' + names[count / 2 - 1] : ' Neste flaske får nye innstillinger.');
      const stamp = gilded ? 'Gulltreff' : 'Godkjent';
      el('prize').textContent = prize ? stamp + ' · Låst opp: ' + prize : stamp + ' · Avvik ' + fmt(gap) + ' ml';
      next.textContent = count % 2 ? 'Send videre →' : replay ? 'Fortsett produksjonen →' : count === 6 ? 'Start nattskiftet →' : 'Neste ordre →';
      next.focus({preventScroll:true});
    }

    function settle() {
      // Nivåsensoren og kvalitetskontrollen bruker samme oppløsning på 0,1 ml.
      volume = Math.min(full, Math.round((atStop + tail(rateAt(atStop))) * 10) / 10);
      draw();
      if (Math.abs(volume - target) <= margin) return void deliver();
      misses++;
      beep(165, .15);
      const high = volume > target;
      setPhase(high ? 'reject' : 'ready');
      settings();
      const difference = Math.abs(volume - target);
      const advice = high ? 'Prøv å stenge tidligere.' : difference + margin < tail(rateAt(volume))
        ? 'Etterløpet alene blir for stort. Tøm flasken og prøv på nytt.' : 'Du kan etterfylle.';
      command.textContent = fmt(difference) + ' ml ' + (high ? 'over' : 'under') + ' målet. ' +
        'Du stengte ved ' + fmt(atStop) + ' ml. ' + advice;
      if (misses >= 2) el('tools').querySelector('details').open = true;
      if (high) {
        next.textContent = 'Gjenvinn og prøv igjen';
        next.focus({preventScroll:true});
      }
    }

    function tick(now) {
      if (!active()) return;
      const elapsed = Math.max(0, (now - started) / 1000);
      if (phase === 'filling') {
        volume = Math.min(limit, fillVolume(elapsed));
        if (volume < limit) draw(rateAt(volume));
        else {
          // Bruk nøyaktig passeringstid også når en bilderamme er forsinket.
          atStop = limit;
          started += fillDuration(limit) * 1000;
          setPhase('closing');
          command.textContent = 'Ventilen lukker …';
        }
      }
      if (phase === 'closing') {
        const t = Math.max(0, (now - started) / 1000);
        if (t >= seconds) return settle();
        const closingRate = rateAt(atStop);
        volume = Math.min(full, atStop + closure(closingRate, seconds, t));
        draw(closingRate * (1 - t / seconds));
      }
      frame = requestAnimationFrame(tick);
    }

    function begin() {
      if (!active() || phase !== 'ready') return;
      limit = automatic ? input.valueAsNumber : full;
      if (automatic && (!input.checkValidity() || limit <= volume)) {
        command.textContent = 'Velg et stoppunkt over dagens volum, opptil 600 ml, i trinn på 0,5 ml.';
        input.focus();
        return;
      }
      startVolume = volume;
      started = performance.now();
      setPhase('filling');
      command.textContent = automatic ? 'Autostopp ved ' + fmt(limit) + ' ml.' : 'Slipp for å stenge ventilen.';
      beep(425, .06);
      tick(started);
    }

    function release() {
      if (automatic || phase !== 'filling') return;
      cancelAnimationFrame(frame);
      const now = performance.now();
      limit = Math.min(full, fillVolume((now - started) / 1000));
      tick(now);
    }

    fill.onpointerdown = event => {
      if (automatic || phase !== 'ready' || event.button !== 0 || !event.isPrimary) return;
      pointer = event.pointerId;
      fill.setPointerCapture(pointer);
      begin();
    };
    for (const type of ['pointerup','pointercancel','lostpointercapture']) listen(fill, type, event => {
      if (pointer !== event.pointerId) return;
      pointer = null;
      release();
    });
    fill.oncontextmenu = event => event.preventDefault();
    const trigger = event => [' ', 'Enter'].includes(event.key);
    next.onkeydown = event => {
      if (event.repeat && trigger(event)) event.preventDefault();
    };
    fill.onkeydown = event => {
      if (automatic || !trigger(event)) return;
      event.preventDefault();
      if (!event.repeat) begin();
    };
    fill.onkeyup = event => { if (trigger(event)) release(); };
    fill.onblur = release;
    fill.onclick = () => { if (automatic) begin(); };
    listen(window, 'blur', release);
    listen(document, 'visibilitychange', () => { if (document.hidden) release(); });
    for (const mode of [manual, auto]) mode.onclick = () => {
      automatic = mode === auto;
      settings();
      command.textContent = automatic ? 'Stoppunktet er volumet når ventilen begynner å lukke.'
        : 'Hold inne knappen eller mellomromstasten. Slipp før målet.';
    };
    el('fine').onclick = () => {
      fine = !fine;
      settings();
      command.textContent = 'Ny strøm gir ' + fmt(tail()) + ' ml etterløp ved målet. Sjekk stoppunktet.';
    };
    el('empty').onclick = () => {
      ready();
      (automatic ? input : fill).focus({preventScroll:true});
    };
    next.onclick = () => {
      if (phase === 'retry') return void deliver();
      if (phase === 'reject') {
        ready();
        fill.focus({preventScroll:true});
        return;
      }
      if (phase !== 'passed') return;
      setPhase('shipping');
      command.textContent = 'Flasken sendes til pakking …';
      timer = setTimeout(() => {
        sync();
        if (replay && index % 2 === 0) index++;
        else {
          replay = false;
          index = record.count;
        }
        load();
        (automatic ? input : fill).focus({preventScroll:true});
      }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 750);
    };
    dispose = () => {
      abort.abort();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      sound?.close();
      host.replaceChildren();
    };
    el('back').onclick = () => {
      replay = false;
      sync();
      index = record.count;
      load();
    };
    sync();
    index = record.count;
    load();
  }
  return {render, close};
})();
