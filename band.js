'use strict';

// CV-301. Fiktive prøvegrenser. Øvingsbåndet går med 1 m/s ved 50 Hz.
// Velt er en illustrasjon av overskredet lastgrense, ikke en beregning av stabilitet.
const AutoLabBand = (() => {
  const loads = [
    {name:'Brevann', max:.25, hz:30, deadline:3},
    {name:'Høy flaske', max:.17, hz:40, deadline:5.6},
  ];
  const fmt = n => n.toLocaleString('nb-NO',{maximumFractionDigits:2});
  const repeat = (n, draw) => Array.from({length:n}, (_,i) => draw(i)).join('');
  function scene() {
    return `<svg class="cv-scene" viewBox="0 0 800 400" aria-hidden="true">
      <defs>
        <linearGradient id="cv-base" x2="0" y2="1"><stop stop-color="#102b40"/><stop offset="1" stop-color="#06131f"/></linearGradient>
        <linearGradient id="cv-case" x2="0" y2="1"><stop stop-color="#87b3c8"/><stop offset=".16" stop-color="#304f67"/><stop offset=".83" stop-color="#172739"/><stop offset="1" stop-color="#537989"/></linearGradient>
        <linearGradient id="cv-blue"><stop stop-color="#063262"/><stop offset=".25" stop-color="#1a89ab"/><stop offset=".8" stop-color="#105471"/><stop offset="1" stop-color="#09344d"/></linearGradient>
        <pattern id="cv-mesh" width="14" height="14" patternUnits="userSpaceOnUse">
        <path d="M0 14L14 0M0 0L14 14" stroke="#35566f" fill="none" stroke-width="1.2"/>
      </pattern>
      <pattern id="cv-hazard" width="30" height="30" patternUnits="userSpaceOnUse" patternTransform="skewX(-35)">
        <rect width="30" height="30" fill="#152332"/><rect width="14" height="30" fill="#ffb446"/>
      </pattern>
      <linearGradient id="cv-juice" x2="0" y2="1"><stop stop-color="#78ffff"/><stop offset="1" stop-color="#047ac7"/></linearGradient>
      <linearGradient id="cv-yellow"><stop stop-color="#b96519"/><stop offset=".4" stop-color="#ffda72"/><stop offset="1" stop-color="#f19b2c"/></linearGradient>
      <linearGradient id="cv-dark"><stop stop-color="#071825"/><stop offset=".35" stop-color="#3c6079"/><stop offset="1" stop-color="#162c41"/></linearGradient>
      <g id="cv-bottle">
          <path d="M0 0V-86Q0-98 17-105V-121H41V-105Q58-98 58-86V0Z" fill="url(#cv-blue)" stroke="#bdfbff" stroke-width="3"/>
          <rect x="4" y="-74" width="50" height="70" rx="5" fill="url(#cv-juice)"/>
          <path d="M8-17V-88L21-101" stroke="white" stroke-width="5" opacity=".56" fill="none"/>
          <g transform="translate(2 -63) scale(.56)">${tappeLabel(0,false)}</g>
          <rect x="13" y="-126" width="32" height="12" rx="3" fill="url(#cv-yellow)"/>
        </g>
        <g id="cv-wheel"><circle r="22" fill="#05111c"/><circle r="17" fill="url(#cv-case)"/>
          <circle r="10" fill="#1a334a"/><circle r="4" fill="#83a8be"/><path d="M0 -9V-16" stroke="#dafaff" stroke-width="4"/></g>
      </defs>
      <rect width="800" height="400" fill="url(#cv-base)"/>
      <rect y="15" width="800" height="286" fill="url(#cv-mesh)" opacity=".36"/>
      ${[30,378,724].map(x=>`<g transform="translate(${x} 0)">
        <rect width="44" height="291" fill="url(#cv-dark)" stroke="#345570"/>
        <rect x="7" width="3" height="280" fill="#6693ad"/>
        <path d="M14 0V280" stroke="#09202e" stroke-width="4"/>
        <rect y="215" width="44" height="52" fill="url(#cv-hazard)"/></g>`).join('')}
      <path d="M-10 22H520Q544 22 544 45V88H810" stroke="#142031" stroke-width="25" fill="none"/>
      <path d="M-10 18H520Q544 18 544 41V84H810" stroke="#4a7187" stroke-width="9" fill="none"/>
      <rect x="420" y="42" width="165" height="72" fill="url(#cv-dark)" stroke="#68869d" stroke-width="3" rx="8"/>
      <rect x="432" y="53" width="142" height="50" fill="#0a1725" rx="4"/>
      ${repeat(10,i=>`<rect class="cv-bar" x="${441+13*i}" y="63" width="8" height="30" rx="2" fill="#68f9e5"/>`)}
      <rect x="58" y="40" width="220" height="67" rx="9" fill="#061520" stroke="#517287" stroke-width="3"/>
      <circle cx="85" cy="74" r="10" class="cv-led"/>
      <text x="111" y="84" fill="#d2fafa" font-family="monospace" font-size="31" letter-spacing="4">CV-301</text>
      <path d="M667 124V113Q667 100 684 100H771" fill="none" stroke="#050f19" stroke-width="8"/>
      <path d="M620 127H685V240H620Z" fill="url(#cv-dark)" stroke="#57839f" stroke-width="3"/>
      <rect x="632" y="138" width="41" height="90" rx="5" fill="#081727"/>
      ${repeat(3,i=>`<rect x="643" y="${150+i*26}" width="19" height="12" fill="#65adc1"/>`)}
      <rect y="265" width="800" height="32" fill="url(#cv-case)"/>
      <g class="cv-track">${repeat(22,i=>`<path d="M${40*i-49} 271l-16 23" stroke="#081527" stroke-width="7"/>`)}</g>
      <rect y="297" width="800" height="62" fill="url(#cv-case)" stroke="#93bbc4" stroke-width="3"/>
      <g>${repeat(14,i=>`<g transform="translate(${29+57*i} 328)"><use class="cv-roller" href="#cv-wheel"/></g>`)}</g>
      <path d="M0 366H800" stroke="#49748c" stroke-width="6"/>
      <g transform="translate(586 325)">
        <rect width="144" height="49" rx="4" fill="url(#cv-case)" stroke="#82a8ba" stroke-width="3"/>
        <path d="M135 4H155Q164 4 164 15V35Q164 45 155 45H135Z" fill="url(#cv-yellow)"/>
        ${repeat(10,i=>`<path d="M${39+i*9} 5v39" stroke="#102d43" stroke-width="5"/>`)}
        <circle cx="9" cy="23" r="38" fill="url(#cv-case)" stroke="#9fc1da" stroke-width="2"/>
        <g transform="translate(9 23) scale(1.45)"><use class="cv-roller" href="#cv-wheel"/></g>
      </g>
      <rect y="380" width="130" height="20" fill="url(#cv-hazard)"/>
      <rect x="670" y="380" width="130" height="20" fill="url(#cv-hazard)"/>
      <g class="cv-cargo">${[173,351].map(x=>`<g transform="translate(${x} 271)">
        <ellipse cx="30" rx="45" ry="6" fill="#07111c" opacity=".7"/>
        <g class="cv-tilt"><use class="cv-glass" href="#cv-bottle"/></g></g>`).join('')}</g>
    </svg>`;
  }

  function mount(host, {key, active, ticket, signal, exit}) {
    let level = 0, frame, running = false, passed = false;
    function read() {
      try {
        const count = Number(localStorage.getItem(key));
        return count === 1 || count === 2 ? count : 0;
      } catch { return 0; }
    }
    let done = read();
    if (done === 1) level = 1;
    host.innerHTML = `<div class="cv-art">
      <div class="tp-ribbon"><span class="tp-live">Transportbånd</span><span class="cv-stage"></span></div>
      ${scene()}
      <div class="tp-info"><span class="cv-time"></span><span class="cv-hz"></span><span class="cv-speed"></span></div>
      <div class="cv-trend" hidden>
        <svg viewBox="0 0 320 86" aria-hidden="true">
          <path d="M8 5V79H312M8 42H312M84 5V79M160 5V79M236 5V79" stroke="#436577" fill="none"/>
          <path class="cv-ref" stroke="#ffbf70" stroke-width="2" stroke-dasharray="6 4"/>
          <path class="cv-line" fill="none" stroke="#72f1ef" stroke-width="3"/>
        </svg>
        <div><span class="cv-reflabel"></span><b class="cv-out"></b><small>Fra start til fristen</small></div>
      </div>
    </div>
    <div class="tp-panel">
      <h3 class="tp-name" tabindex="-1"></h3>
      <div class="tp-log"></div>
      <label class="cv-setting">Rampe 0–50 Hz <output></output>
        <input aria-label="Rampetid i sekunder" type="range" min="1" max="10" step="1" value="2"></label>
      <label class="cv-setting">PLS-signal <output></output>
        <input aria-label="PLS-signal i milliampere" type="range" min="4" max="20" step="0.8" value="13.6"></label>
      <button type="button" class="tp-fill">Prøv oppstart</button>
      <div class="tp-command" role="status"></div>
      <details class="cv-hint"><summary>Hvordan virker rampen?</summary>
        <p>4–20 mA tilsvarer 0–50 Hz. Del 50 Hz på rampetiden for å finne stigningen i Hz/s. Tiden til referansen avhenger av hvor langt du skal opp.</p>
        <p>Ved 50 Hz går båndet med 1 m/s. Akselerasjon = 1 m/s delt på rampetiden. I denne øvingen velter flaskene over lastgrensen. Verdiene er fiktive.</p>
        <a href="frekvens.html#kapittel-8">Utforsk frekvensomformeren →</a>
      </details>
      <button type="button" class="tp-back">Tilbake til fylling</button>
    </div>`;
    const find = name => host.querySelector('.' + name);
    const [ramp, current] = host.querySelectorAll('input');
    const [rampOut, currentOut] = host.querySelectorAll('output');
    const run = find('tp-fill'), message = find('tp-command');
    const rollers = host.querySelectorAll('.cv-roller'), bottles = host.querySelectorAll('.cv-tilt');
    const bars = host.querySelectorAll('.cv-bar');
    const ref = () => AutoLabRamp.share(Number(current.value)) * 50;
    const acceleration = () => ref() === 0 ? 0 : 1 / Number(ramp.value);
    const hzAt = t => AutoLabRamp.frequency(0, ref(), Number(ramp.value), t);

    function draw(t, tipped = false) {
      const hz = hzAt(t);
      const rampTime = Math.min(t, ref() / 50 * Number(ramp.value));
      const metres = hz / 50 * (t - rampTime / 2);
      const x = metres * 85;
      bars.forEach((bar,i) => bar.setAttribute('opacity', hz >= (i+1)*5 ? 1 : .14));
      find('cv-cargo').setAttribute('transform', 'translate(' + x + ' 0)');
      for (const bottle of bottles) bottle.setAttribute('transform', 'rotate(' +
        (tipped ? -90 * Math.min(1, t / .7) ** 2 : 0) + ')');
      find('cv-track').setAttribute('transform', 'translate(' + x % 40 + ' 0)');
      for (const roller of rollers) roller.setAttribute('transform','rotate(' + x / 22 * 180 / Math.PI + ')');
      find('cv-time').textContent = fmt(t) + ' s';
      find('cv-hz').textContent = fmt(hz) + ' Hz';
      find('cv-speed').textContent = fmt(hz / 50) + ' m/s';
      const px = time => 8 + 304 * time / loads[level].deadline;
      const py = frequency => 79 - frequency * 1.44;
      find('cv-ref').setAttribute('d','M8 ' + py(ref()) + 'H312');
      find('cv-line').setAttribute('d','M8 79L' + px(rampTime) + ' ' + py(hz) + 'H' + px(t));
      find('cv-reflabel').textContent = 'Referanse ' + fmt(ref()) + ' Hz';
      find('cv-out').textContent = 'Utgang ' + fmt(hz) + ' Hz';
    }

    function reset() {
      passed = false;
      host.dataset.state = 'ready';
      const load = loads[level];
      find('cv-stage').textContent = 'Last ' + (level + 1) + ' / 2';
      find('tp-name').textContent = level ? 'Ny last, høyere takt' : 'Flaskene velter';
      find('tp-log').textContent = load.name + ' · Nå ' + load.hz + ' Hz innen ' + fmt(load.deadline) +
        ' s. Maks ' + fmt(load.max) + ' m/s².';
      for (const glass of host.querySelectorAll('.cv-glass')) glass.setAttribute('transform', level ? 'scale(.82 1.26)' : 'scale(1)');
      find('cv-trend').hidden = !done;
      run.textContent = 'Prøv oppstart';
      rampOut.textContent = ramp.value + ' s';
      currentOut.textContent = fmt(Number(current.value)) + ' mA';
      message.textContent = 'Start fra ro. Akselerasjon ' + fmt(acceleration()) + ' m/s². ' +
        (level ? 'Sjekk både rampen og signalet.' : 'Få begge flaskene trygt videre.');
      draw(0);
    }
    function lock(value) {
      running = value;
      run.disabled = ramp.disabled = current.disabled = value;
    }
    async function finish(tipped) {
      const load = loads[level];
      host.dataset.state = 'fail';
      if (ref() === 0) message.textContent = 'Båndet står stille. Ved 4 mA er referansen 0 Hz. Øk PLS-signalet.';
      else if (tipped) message.textContent = 'Flaskene veltet. Øk rampetiden for å få lavere akselerasjon.';
      else if (Math.abs(ref() - load.hz) > .001) message.textContent =
        'Flaskene står, men referansen er ' + fmt(ref()) + ' Hz. Endre PLS-signalet for å bestille ' + load.hz + ' Hz.';
      else if (hzAt(load.deadline) < load.hz - .001) message.textContent =
        'Stabil last, men for sen oppstart. Kort ned rampen uten å overskride lastgrensen.';
      else {
        message.textContent = 'Kontrollerer prøve …';
        const config = await AutoLabOppdrag.settings();
        if (!active() || !host.isConnected || host.hidden) return;
        if (config.ticket !== ticket || !config.game || !!config.ticket !== !!AutoLabProfile.classAccount()) {
          message.textContent = 'Prøven ble ikke lagret. Sjekk nett, elevøkt og spillmodus før nytt forsøk.';
          lock(false);
          return;
        }
        passed = true;
        done = Math.max(done, level + 1, read());
        host.dataset.state = 'pass';
        find('cv-trend').hidden = false;
        message.textContent = 'Stabil ved ' + load.hz + ' Hz etter ' + fmt(ref() / 50 * ramp.value) +
          ' s. ' + (level ? 'Begge lastene er godkjent. Båndet er klart for drift.' : 'Målekurven er åpnet. Prøv neste last.');
        try { localStorage.setItem(key, String(done)); }
        catch { message.textContent += ' Lagring er sperret i nettleseren.'; }
        run.textContent = level ? 'Kjør begge på nytt' : 'Prøv høy flaske →';
      }
      lock(false);
    }

    ramp.oninput = current.oninput = reset;
    run.onclick = () => {
      if (running || !active()) return;
      if (passed) {
        level = 1 - level;
        reset();
        ramp.focus({preventScroll:true});
        return;
      }
      lock(true);
      const tipped = acceleration() > loads[level].max;
      const end = tipped ? .7 : loads[level].deadline;
      const start = performance.now();
      host.dataset.state = 'run';
      message.textContent = 'Prøvekjøring fra stillstand …';
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      function advance(now) {
        if (!active() || host.hidden) return;
        const t = reduced ? end : Math.min(end, Math.max(0, (now - start) / 1000));
        draw(t, tipped);
        if (t >= end) return void finish(tipped);
        frame = requestAnimationFrame(advance);
      }
      advance(start);
    };
    signal.addEventListener('abort', () => cancelAnimationFrame(frame), {once:true});
    find('tp-back').onclick = () => { cancelAnimationFrame(frame); exit(); };
    reset();
    find('tp-name').focus({preventScroll:true});
  }
  return {mount};
})();
