'use strict';

const AutoLabSkift = (() => {
  const orders = [
    { station: 'maal', name: 'Trykk', code: 'PT-101', module: 'maaleteknikk', chapter: 3,
      proof: 'PLS rettet til 0–6 bar. Ved 16 mA viste både instrumentet og skjermen 4,5 bar.' },
    { station: 'driv', name: 'Transport', code: 'CV-301', module: 'frekvens', chapter: 8,
      proof: '13,6 mA ga 30 Hz. Etter 6 s var rampen ferdig. Ny prøve ved 16,8 mA ga 40 Hz.' },
    { station: 'system', name: 'Kontrollrom', code: 'HMI-501', module: 'systemer', chapter: 4,
      proof: 'Målt frekvens lest med 04, offset 0. 370 teller ga 37 Hz under rampen. Ny avlesning bekreftet 30 Hz etterpå.' },
  ];
  const fmt = value => value.toLocaleString('nb-NO', { maximumFractionDigits: 3 });
  const steps = [
    {
      order: 0, title: 'Rett trykkvisningen',
      verified: ['Lokalt 3 bar', 'Sløyfe 12 mA', 'HMI 3 bar'],
      readings: ['Lokalt 3 bar', 'Sløyfe 12 mA', 'HMI 2 bar'],
      task: 'Tappelinjen venter på trykkontroll. Manometeret er kontrollert. PLS-en tolker 4–20 mA lineært fra 0 bar. Still inn øvre grense slik at skjermen viser samme trykk som manometeret.',
      label: 'Øvre grense i bar', answer: 6,
      hint: 'Hvor langt er 12 mA fra 4 mA i forhold til hele spennet på 16 mA? Den samme andelen av øvre grense skal gi 3 bar.',
      wrong: x => 'Med dette området viser HMI ' + fmt(x * 0.5) + ' bar ved 12 mA. Sammenlign med manometeret.',
      result: '12 mA er midt i området. Med 0–6 bar viser skjermen nå 3 bar.',
    },
    {
      order: 0, title: 'Kontroller et nytt driftspunkt',
      verified: ['Lokalt 4,5 bar', 'Sløyfe 16 mA', 'HMI 4,5 bar'],
      readings: ['4–20 mA', '0–6 bar', 'Nå 16 mA'],
      task: 'Trykket øker. Forutsi hva skjermen skal vise før du sammenligner med en uavhengig måling.',
      label: 'Forventet trykk i bar', answer: 4.5,
      hint: 'Trekk fra 4 mA før du deler på strømspennet. Gang andelen med trykkspennet.',
      wrong: x => 'Dette tilsvarer ' + fmt(4 + x / 6 * 16) + ' mA på den nye skalaen. Kontroller nullpunktet.',
      result: orders[0].proof,
    },
    {
      order: 1, title: 'Still inn båndet',
      verified: ['PLS 13,6 mA', 'Referanse 30 Hz', 'Felt 900 o/min'],
      readings: ['4–20 mA', '0–50 Hz', 'Mål 900 o/min'],
      task: 'Trykket er bekreftet. Båndets firepolede motor skal ha et synkront turtall på 900 o/min. Still inn PLS-utgangen for denne feltfarten. Omformeren har lineær skalering.',
      label: 'Referanse i mA', answer: 13.6,
      hint: 'Finn frekvensen fra nₛ = 120 × f / poltall. Bruk andelen av 50 Hz til å finne strømmen over 4 mA.',
      wrong: x => x < 4 || x > 20 ? 'Utenfor godkjent signalområde. Driften er sperret i modellen.'
        : 'Referansen gir ' + fmt((x - 4) / 16 * 50) + ' Hz og synkront ' + fmt((x - 4) / 16 * 1500) + ' o/min.',
      result: '13,6 mA gir 30 Hz og et felt som roterer med 900 o/min. Akselen kan gå saktere på grunn av sakking.',
    },
    {
      order: 1, title: 'Prøv oppstarten',
      verified: ['Tid 6 s', 'Utgang 30 Hz', 'Bånd klart'],
      readings: ['Start 0 Hz', 'Mål 30 Hz', '0–50 Hz på 10 s'],
      task: 'En flaske skal slippes inn først når båndet er oppe i fart. Omformeren følger en lineær rampe uten begrensning. Når skal utgangen nå 30 Hz?',
      label: 'Tid fra start i sekunder', answer: 6,
      hint: 'Beregn hvor mange Hz frekvensen øker per sekund ved full rampe.',
      wrong: x => x < 6 ? 'Etter denne tiden er utgangen bare ' + fmt(x * 5) + ' Hz.' : 'Da har utgangen allerede ligget på 30 Hz en stund. Finn første tidspunkt.',
      result: 'Frekvensen stiger med 5 Hz per sekund. Etter 6 s kan første flaske sendes inn.',
    },
    {
      order: 1, title: 'Bytt produksjonstakt',
      verified: ['PLS 16,8 mA', 'Utgang 40 Hz', 'Serie 2 klar'],
      readings: ['4–20 mA', '0–50 Hz', 'Ny ordre 40 Hz'],
      task: 'Neste serie krever høyere båndhastighet. Still om PLS-signalet og kontroller om utgangen når 40 Hz.',
      label: 'Ny referanse i mA', answer: 16.8,
      hint: 'Bruk hele den nye frekvensen som andel av maksimum. Nullpunktet er fortsatt 4 mA.',
      wrong: x => x < 4 || x > 20 ? 'Signalfeil. Velg en verdi innenfor 4–20 mA.' : 'Båndet stabiliserer seg ved ' + fmt((x - 4) / 16 * 50) + ' Hz.',
      result: '16,8 mA gir 40 Hz. Ved retur til 30 Hz viser skjermen straks 30, selv om båndet fortsatt bremser.',
    },
    {
      order: 2, title: 'Finn riktig register',
      verified: ['Funksjon 04', 'Input 0', '370 teller'],
      readings: ['Referanse 30 Hz', 'Utgang 37 Hz', 'HMI 30 Hz'],
      task: 'Skjermen skal vise faktisk utgangsfrekvens under nedbremsingen. I øvingskartet ligger settpunktet i holding-register 0 og målt frekvens i input-register 0. Hvilken Modbus-funksjon skal lese verdien?',
      label: 'Funksjonskode ved offset 0', answer: 1, choices: ['03 · Les holding', '04 · Les input', '06 · Skriv holding'],
      hint: 'Velg først mellom måling og kommando. En lesekontroll skal ikke endre settpunktet.',
      wrong: x => x === 0 ? 'Du leser ønsket frekvens. Den er allerede 30 Hz mens omformeren fortsatt bremser.' : 'Dette ville skrevet til et register. Simuleringen avviser skriving.',
      result: '04 leser målingen. Nå må råverdien skaleres til riktig enhet.',
    },
    {
      order: 2, title: 'Kontroller omregningen',
      verified: ['370 teller', 'Utgang 37 Hz', 'HMI 37 Hz'],
      readings: ['Input 0', '370 teller', '0,1 Hz/teller'],
      task: 'HMI viser nå 370 Hz. Regn om avlesningen fra rampen etter registerkartet og sammenlign med omformeren.',
      label: 'Korrigert visning i Hz', answer: 37,
      hint: 'Gang antall teller med verdien av én teller. Enheten teller skal forkortes bort.',
      wrong: x => 'Denne frekvensen krever ' + fmt(x * 10) + ' teller. Kontroller plasseringen av desimaltegnet.',
      result: '370 × 0,1 Hz gir 37 Hz. Det stemmer med omformeren på samme tidspunkt.',
    },
    {
      order: 2, title: 'Overlever tappelinjen',
      verified: ['Nytt svar', 'Utgang 30 Hz', 'HMI 30 Hz'],
      readings: ['Utgang 30 Hz', 'HMI 37 Hz', 'Siste svar 45 s gammelt'],
      task: 'Rampen er ferdig, men tidsstempelet står stille. Hva må du gjøre før du kan godkjenne visningen for neste skift?',
      label: 'Velg kontroll', answer: 1,
      choices: ['Endre skalaen slik at 370 gir 30 Hz', 'Kontroller forbindelsen og hent en ny måling', 'Vis settpunktet i stedet'],
      hint: 'Sammenlign tidspunktet for siste mottatte verdi med tidspunktet for omformerens avlesning.',
      wrong: x => x === 0 ? 'Skalaen stemte under rampen. En endret faktor vil gi feil ved neste oppdatering.' : 'Settpunktet kan skjule et avvik. Neste skift trenger en fersk måling.',
      result: 'Forbindelsen er tilbake. Nytt tidsstempel og 300 teller × 0,1 Hz bekrefter 30 Hz på både skjerm og omformer.',
    },
  ];

  function render(host, inspect) {
    const owner = AutoLabOppdrag.key();
    const key = owner + '.skift.v1';
    let step = 0;
    let saved = true;
    try {
      const previous = Number(localStorage.getItem(key));
      if (Number.isInteger(previous) && previous >= 0 && previous <= steps.length) step = previous;
    } catch { saved = false; }
    let completed = step;
    host.innerHTML = `<div class="shift-line"><div><span class="fab-kicker">Skiftoppdrag · Simulering</span>
      <h3>Tappelinje 1</h3></div><ol></ol></div>
      <div class="shift-work"></div><p class="shift-storage"></p>`;
    const work = host.querySelector('.shift-work');
    const progress = host.querySelector('ol');
    const note = host.querySelector('.shift-storage');
    function show(focus = false) {
      const current = steps[step];
      const order = orders[current?.order];
      note.textContent = !saved ? 'Lagring er sperret. Du kan fortsette til du lukker siden.'
        : step < completed ? 'Repetisjon · Tidligere fullføring beholdes.' : 'Skiftet lagres på denne enheten.';
      progress.innerHTML = orders.map((item, i) => {
        const done = !current || i < current.order;
        return `<li${order === item ? ' aria-current="step"' : ''}><span>${done ? '✓' : '0' + (i + 1)}</span> ${item.name}</li>`;
      }).join('');
      if (!current) {
        work.innerHTML = `<div><h4 tabindex="-1">Skiftet er overlevert</h4><p>${steps.at(-1).result}</p></div>
          <div><span class="fab-kicker">Skiftlogg</span>${orders.map(item => `<p><strong>${item.code}</strong> · ${item.proof}</p>`).join('')}
          <button type="button">Øv på nytt</button></div>`;
        work.querySelector('button').onclick = () => { step = 0; show(true); };
      } else {
        work.innerHTML = `<div><span class="fab-kicker">${order.code} · Kontroll ${step + 1} av ${steps.length}</span>
          <h4 tabindex="-1">${current.title}</h4><p>${current.task}</p>
          <div class="shift-readings">${current.readings.map(value => `<span>${value}</span>`).join('')}</div>
          <a href="${order.module}.html#kapittel-${order.chapter}">Åpne fagstoff og simulator →</a></div>
          <form><label>${current.label}${current.choices
            ? `<select required><option value="">Velg …</option>${current.choices.map((text, i) => `<option value="${i}">${text}</option>`).join('')}</select>`
            : '<input required inputmode="decimal" autocomplete="off" maxlength="10">'}</label>
          <button>Kontroller</button><details><summary>Vis hint</summary><p>${current.hint}</p></details>
          <p role="status"></p></form>`;
        const form = work.querySelector('form');
        const field = form.querySelector('input,select');
        const button = form.querySelector('button');
        const feedback = form.querySelector('[role=status]');
        let passed = false;
        form.onsubmit = async event => {
          event.preventDefault();
          if (button.disabled) return;
          if (passed) return show(true);
          const raw = field.value.trim().replace(',', '.');
          if (!/^\d+(\.\d+)?$/.test(raw)) {
            feedback.textContent = 'Skriv et positivt tall uten enhet. Bruk komma eller punktum som desimaltegn.';
            return;
          }
          const value = Number(raw);
          if (value !== current.answer) {
            feedback.textContent = current.wrong(value);
            return;
          }
          button.disabled = true;
          const config = await AutoLabOppdrag.settings();
          if (!host.contains(form)) return;
          button.disabled = false;
          if (!config.game || owner !== AutoLabOppdrag.key() || !!config.ticket !== !!AutoLabProfile.classAccount()) {
            feedback.textContent = 'Sjekk nett, elevprofil og spillmodus. Prøv igjen eller last siden på nytt.';
            return;
          }
          const end = steps[step + 1]?.order !== current.order;
          step++;
          // Repetisjon og eldre faner skal ikke overskrive et fullført skift.
          try {
            const other = Number(localStorage.getItem(key));
            if (Number.isInteger(other) && other <= steps.length) completed = Math.max(completed, other);
            if (step > completed) localStorage.setItem(key, String(step));
          } catch {
            saved = false;
            note.textContent = 'Lagring er sperret. Du kan fortsette til du lukker siden.';
          }
          if (end && step > completed) {
            AutoLabData.activity({ module: order.module, chapter: 'k' + order.chapter }, 'skift-' + order.station);
          }
          completed = Math.max(completed, step);
          passed = true;
          field.disabled = true;
          const readings = work.querySelector('.shift-readings');
          readings.classList.add('verified');
          readings.querySelectorAll('span').forEach((item, i) => { item.textContent = current.verified[i]; });
          form.prepend(feedback);
          form.querySelector('details').hidden = true;
          feedback.textContent = current.result;
          feedback.classList.add('verified');
          button.textContent = step === steps.length ? 'Vis skiftlogg' : end ? 'Neste arbeidsordre →' : 'Neste kontroll →';
          button.focus();
        };
      }
      if (focus) {
        if (order) inspect(order.station);
        work.querySelector('h4').focus();
      }
    }
    show();
  }
  return {render};
})();
