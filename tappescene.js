'use strict';

// Frontsnitt av fyllecellen. Den rette målesonen går fra y=344 til y=158.
function tappeScene() {
  const repeat = (count, draw) => Array.from({length: count}, (_, i) => draw(i)).join('');
  const finish = (name, colors, vertical = false) =>
    `<linearGradient id="tp-${name}" ${vertical ? 'x2="0" y2="1"' : ''}>${colors.map((color, i) =>
      `<stop offset="${i / (colors.length - 1)}" stop-color="${color}"/>`).join('')}</linearGradient>`;
  const bolt = '<circle r="5" fill="#061320"/><circle cy="1" r="3.5" fill="#7195a9"/><path d="M-2 2L2 0" stroke="#0e2833"/>';
  const glass = 'M391 108H449V123Q449 128 470 136Q500 146 500 165V332Q500 356 478 356H362Q340 356 340 332V165Q340 146 370 136Q391 128 391 123Z';
  const pipes = ['M86 0V92Q86 117 111 117H246V335', 'M28 0V180H190V330',
    'M743 0V78Q743 107 715 107H616V290','M805 0V274H685V322'];
  return `<svg viewBox="0 0 840 460" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
    <defs>
      ${finish('steel',['#203a50','#7195af','#d2eef1','#648599','#344d65','#162c44','#6a97af'])}
      ${finish('dark',['#0a1c2c','#345671','#203c56','#0b2033','#122d40'])}
      ${finish('rail',['#a1c3cf','#3a546a','#101e32','#203849'],true)}
      ${finish('yellow',['#9c4a20','#ffae37','#ffd270','#f89a31','#bc5725'])}
      ${finish('wall',['#0d182a','#142c40','#082231','#090f1e'],true)}
      ${finish('glass',['#6098be88','#ddffff48','#719aad0a','#c5e7ff08','#99ccec12','#8cb7ce44','#cfffff66'])}
      ${finish('juice',['var(--tp-light)','var(--tp-tone)','var(--tp-deep)'],true)}
      <radialGradient id="tp-aura"><stop stop-color="var(--tp-tone)" stop-opacity=".29"/><stop offset="1" stop-color="var(--tp-tone)" stop-opacity="0"/></radialGradient>
      <pattern id="tp-hazard" width="30" height="30" patternUnits="userSpaceOnUse" patternTransform="skewX(-35)">
        <rect width="30" height="30" fill="#152332"/><rect width="14" height="30" fill="#ffb446"/>
      </pattern>
      <pattern id="tp-mesh" width="12" height="12" patternUnits="userSpaceOnUse">
        <path d="M0 12L12 0M0 0L12 12" stroke="#38586e" fill="none" stroke-width="1.4"/>
      </pattern>
      <clipPath id="tp-clip"><path d="${glass}"/></clipPath>
      <g id="tp-shell">
        <path d="${glass}" fill="url(#tp-glass)" stroke="#b1e3f5" stroke-width="3"/>
        <path d="M350 323V169Q350 151 378 144" fill="none" stroke="#f2ffff" stroke-width="6" opacity=".65" stroke-linecap="round"/>
        <path d="M488 184V307" stroke="white" stroke-width="4" opacity=".35" stroke-linecap="round"/>
        <path d="M361 346H479" stroke="#defcff" stroke-width="6" opacity=".55" stroke-linecap="round"/>
        <rect x="386" y="104" width="68" height="11" rx="4" fill="url(#tp-steel)" stroke="#bce7f2" stroke-width="2"/>
        ${repeat(13,i=>`<path d="M478 ${344-15.5*i}h-${i%2 ? 9 : 19}" stroke="#f1feff" stroke-width="2" opacity=".7"/>`)}
      </g>
      <g id="tp-roll"><circle r="17" fill="#0b1626" stroke="#547084" stroke-width="2"/><circle r="12" fill="url(#tp-steel)"/><circle r="7" fill="#21354a"/><circle r="4" fill="#91b4c5"/></g>
      <g id="tp-column">
        <path d="M0 0H40V358H0Z" fill="url(#tp-dark)" stroke="#315369" stroke-width="2"/>
        <rect x="8" width="6" height="347" fill="#6887a3"/>
        <rect x="18" width="5" height="347" fill="#091725"/>
        ${repeat(8,i=>`<g transform="translate(30,${23+42*i})">${bolt}</g>`)}
        <path d="M-4 285H44V354H-4Z" fill="url(#tp-yellow)"/>
        <rect x="-4" y="300" width="48" height="30" fill="url(#tp-hazard)"/>
      </g>
    </defs>
    <rect width="840" height="460" fill="url(#tp-wall)"/>
    <rect x="85" y="62" width="670" height="275" fill="url(#tp-mesh)" opacity=".48"/>
    ${pipes.map(d=>`<g fill="none" stroke-linejoin="round">
      <path d="${d}" stroke="#081320" stroke-width="32"/><path d="${d}" stroke="#32536a" stroke-width="24"/>
      <path d="${d}" stroke="#516d82" stroke-width="9" transform="translate(-4 -4)"/>
      <path d="${d}" stroke="#8ea9b6" stroke-width="2" transform="translate(-8 -8)"/></g>`).join('')}
    ${[28,86,743,805].map(x=>`<rect x="${x-20}" y="42" width="40" height="23" rx="3" fill="url(#tp-steel)"/>`).join('')}
    <rect x="285" width="270" height="350" fill="#081728"/>
    <ellipse cx="420" cy="230" rx="310" ry="300" fill="url(#tp-aura)"/>
    ${[271,529].map(x=>`<use href="#tp-column" x="${x}"/>`).join('')}
    <path d="M156 0Q170 65 239 38T328 58M168 0Q182 53 236 27T342 54M635 0Q632 70 575 50T514 53" stroke="#060f1e" stroke-width="8" fill="none"/>
    <path d="M317 12H524L502 71H338Z" fill="url(#tp-dark)" stroke="#608197" stroke-width="2"/>
    <path d="M360 0H480V45L459 64H381L360 45Z" fill="url(#tp-yellow)" stroke="#ffd782" stroke-width="2"/>
    <path d="M370 16H470V32H370Z" fill="url(#tp-hazard)"/>
    <path d="M387 62H453V79H387Z" fill="url(#tp-steel)"/>
    <rect x="398" y="78" width="44" height="17" rx="4" fill="url(#tp-steel)"/>
    <rect class="tp-led" x="384" y="48" width="72" height="6" rx="3"/>
    ${[320,514].map(x=>`<rect x="${x}" y="104" width="6" height="180" rx="3" fill="var(--tp-light)" opacity=".6"/>`).join('')}
    <path d="M0 334H840V460H0Z" fill="#091320"/>
    <path d="M0 327H840V372H0Z" fill="url(#tp-rail)"/>
    <g class="tp-track">${repeat(24,i=>`<path d="M${i*40-68} 333l-24 35" stroke="#61778a" stroke-width="3"/>`)}</g>
    <path d="M0 369H840V424H0Z" fill="url(#tp-rail)" stroke="#829aab" stroke-width="2"/>
    ${repeat(20,i=>`<use href="#tp-roll" x="${21+42*i}" y="397"/>`)}
    <path d="M0 430H840" stroke="#334559" stroke-width="8"/>
    <path d="M0 448H840" stroke="#495d6c" stroke-width="2"/>
    ${[0,675].map(x=>`<g transform="translate(${x} 0)">
      <rect y="377" width="165" height="38" rx="4" fill="#e7912e"/>
      <rect y="386" width="165" height="20" fill="url(#tp-hazard)"/></g>`).join('')}
    <g class="tp-load">
      <use href="#tp-shell" x="-530" opacity=".65"/><use href="#tp-shell" x="-260" opacity=".43"/>
      <ellipse cx="420" cy="356" rx="95" ry="9" fill="#050e1a" opacity=".85"/>
      <g clip-path="url(#tp-clip)">
        <g class="tp-liquid" transform="translate(0 355)">
          <rect x="340" width="160" height="230" fill="url(#tp-juice)"/>
          <ellipse cx="420" rx="83" ry="6" fill="var(--tp-light)"/>
          <g class="tp-bubbles" fill="#fff" opacity=".54">${repeat(16,i=>`<circle cx="${360+(i*31)%115}" cy="${20+i*12}" r="${1+i%4}"/>`)}</g>
        </g>
      </g>
      <use href="#tp-shell"/>
      <g class="tp-label" transform="translate(360 248) scale(1.25)"></g>
      <g class="tp-cap"><rect x="382" y="93" width="76" height="21" rx="4" fill="url(#tp-yellow)"/>
      ${repeat(12,i=>`<path d="M${387+i*6} 95v16" stroke="#8e451f" opacity=".62" stroke-width="2"/>`)}</g>
    </g>
    <path class="tp-stream" d="M420 94V344" stroke="var(--tp-light)" stroke-width="12" opacity="0"/>
    <g class="tp-aim" font-family="monospace" font-weight="bold" fill="#ffd483">
      <rect class="tp-band" x="332" width="176" fill="#ffc550" opacity=".28"/>
      <path stroke="#ffc456" d="M319 0H510" stroke-width="3" stroke-dasharray="8 5"/>
      <path d="M319 0l-16 -9v18ZM508 0l16 -9v18Z"/>
      <path d="M524 0H583" stroke="#ffd483" stroke-width="2"/>
      <rect x="583" y="-19" width="144" height="38" rx="6" fill="#271e17" stroke="#ffc456"/>
      <text class="tp-target" x="655" y="8" text-anchor="middle" font-size="24"></text>
    </g>
    <g class="tp-forecast" fill="#fff">
      <path d="M340 0H492" stroke="#fff" stroke-width="2"/>
      <path d="M340 0l-16 -9v18Z"/>
    </g>
    <g transform="translate(56 61)">
      <rect width="171" height="75" rx="8" fill="#080f1c" stroke="#536979" stroke-width="3"/>
      <text x="86" y="23" text-anchor="middle" fill="#a6bdc9" font-family="monospace" font-size="15" letter-spacing="3">VOLUM</text>
      <text class="tp-display" x="86" y="59" text-anchor="middle" fill="var(--tp-light)" font-family="monospace" font-weight="bold" font-size="32">0 ml</text>
    </g>
    <g transform="translate(725 320)">
      <path d="M-23 3H23V28H-23Z" fill="url(#tp-steel)"/>
      <rect x="-28" y="-14" width="56" height="22" rx="4" fill="url(#tp-dark)"/>
      <path d="M-21 -14V-35Q-21 -50 0 -50Q21 -50 21 -35V-14Z" class="tp-led"/>
      <path d="M-12 -23V-35Q-12 -42 -5 -42" stroke="#fff" stroke-width="4" fill="none" opacity=".8"/>
    </g>
    <g transform="translate(551 211)"><g class="tp-pallet"></g></g>
    <g class="tp-ship" fill="var(--tp-light)">
      ${repeat(5,i=>`<path d="M${346+30*i} 376l13 20 -13 20h13l13 -20 -13 -20Z"/>`)}
    </g>
  </svg>`;
}

// Samme etikett følger flasken fra maskinen til elevens samling.
function tappeLabel(type, gold) {
  const marks = [
    '<path d="M12 42L37 11L51 28L62 16L84 42Z"/><path d="M28 29L37 18L44 28L36 25Z" fill="#10243e"/>',
    '<circle cx="48" cy="27" r="16"/><path d="M7 34H89M7 40H89" stroke="#10243e" stroke-width="3"/>',
    '<path d="M11 12L29 34L42 6L56 31L76 9L85 27L76 21L54 46L43 24L29 44Z"/>',
    '<path d="M56 8A20 20 0 1 0 67 36A22 22 0 0 1 56 8ZM66 10L68 16L74 18L68 20L66 26L64 20L58 18L64 16Z"/>',
  ];
  const ink = gold ? '#ffcf63' : 'var(--tp-light)';
  return `<rect x="1" y="1" width="94" height="52" rx="7" fill="#10243e" stroke="${ink}" stroke-width="3"/>
    <g fill="${ink}">${marks[type]}</g>`;
}

function tappeBottle(type, gold) {
  return `<svg width="36" height="55" viewBox="0 0 96 154" aria-hidden="true">
    <path d="M29 12H67V26Q91 35 91 53V140Q91 150 81 150H15Q5 150 5 140V53Q5 35 29 26Z"
      fill="var(--tp-deep)" stroke="var(--tp-light)" stroke-width="5"/>
    <path d="M17 55Q17 41 36 36M17 122V135H42" fill="none" stroke="white" opacity=".6" stroke-width="6"/>
    <rect x="25" y="1" width="46" height="17" rx="5" fill="${gold ? '#ffcf63' : 'var(--tp-light)'}"/>
    <g transform="translate(0 61)">${tappeLabel(type, gold)}</g>
  </svg>`;
}

// Tegn en ferdig pall i cellen. Etikett og væskefarge kommer fra samme ordre.
function tappePall(type, gold) {
  const bottle = x => `<g transform="translate(${x} 0)">
    <path d="M23 6H51V21Q70 29 70 43V107Q70 115 61 115H13Q4 115 4 107V43Q4 29 23 21Z"
      fill="url(#tp-juice)" stroke="#c4f4ff" stroke-width="2"/>
    <path d="M10 93V45Q10 34 23 29" stroke="white" stroke-width="4" opacity=".55" fill="none"/>
    <rect x="20" width="34" height="11" rx="2" fill="url(#tp-yellow)"/>
    <g transform="translate(5 51) scale(.67)">${tappeLabel(type, gold)}</g>
  </g>`;
  return `<path d="M-10 123L8 101H158L177 123Z" fill="#dfaf70"/>
    ${bottle(6)}${bottle(87)}
    <path d="M-10 119H177V130H-10ZM-10 138H177V144H-10Z" fill="#ca8e51"/>
    <path d="M-10 130H12V138H-10ZM72 130H94V138H72ZM155 130H177V138H155Z" fill="#815233"/>`;
}

// Lik skala for gammel og ny ventil. Arealet under linjen viser etterløpet.
function tappeKurve(flow, seconds, compare) {
  const width = Math.max(.6, seconds);
  const height = Math.max(120, flow);
  const x = t => 12 + 178 * t / width;
  const y = q => 84 - 72 * q / height;
  return `<svg viewBox="0 0 202 96" aria-hidden="true">
    <path stroke="#29495c" d="M12 30H190M12 48H190M12 66H190M56 12V84M101 12V84M145 12V84"/>
    <path stroke="#7192a4" d="M12 8V84H194" fill="none"/>
    <path fill="var(--tp-tone)" opacity=".24" d="M12 84V${y(flow)}L${x(seconds)} 84Z"/>
    <path d="M12 ${y(flow)}L${x(seconds)} 84" stroke="var(--tp-light)" stroke-width="3"/>
    ${compare ? `<path d="M12 ${y(120)}L${x(.3)} 84" stroke="#ffbe69" stroke-width="3" stroke-dasharray="6 4"/>` : ''}
    <circle class="tp-point" cx="12" cy="${y(flow)}" r="5" fill="white"/>
  </svg>`;
}
