'use strict';

(() => {
  const factory = document.querySelector('#fabrikk');
  const toggle = document.querySelector('#fabrikk-visning');
  let enabled = false;
  let academic = false;
  let request = 0;
  let official = null;
  let ticket;
  function paint() {
    toggle.hidden = !enabled;
    factory.hidden = !enabled || academic;
    toggle.textContent = academic ? 'Åpne min fabrikk' : 'Velg vanlig fagvisning';
    if (factory.hidden) return AutoLabTapping.close();
    const state = window.AutoLabOppdrag.state();
    if (official) {
      const modules = { maal: 'maaleteknikk', motor: 'motorvern', driv: 'frekvens', prosess: 'prosess', system: 'systemer' };
      state.stations = Object.fromEntries(Object.entries(modules).map(([id, name]) =>
        [id, official[name] ? 'running' : 'ready']));
      state.xp = Object.values(official).reduce((sum, proof) => sum + proof.xp, 0);
      state.level = 1 + state.xp;
    }
    window.AutoLabFabrikk.render(state, ticket);
  }
  async function refresh() {
    const current = ++request;
    enabled = false;
    official = null;
    paint();
    if (!AutoLabDataConfig.api) return;
    try {
      const options = { cache: 'no-store', credentials: 'same-origin' };
      const response = await fetch(AutoLabDataConfig.api + 'game/settings', options);
      if (!response.ok) return;
      const settings = await response.json();
      let awards = null;
      if (settings.game && AutoLabProfile.classAccount()) {
        const session = await fetch(AutoLabDataConfig.api + 'student/session', options);
        if (!session.ok) return;
        awards = (await session.json()).progress?.factory || {};
      }
      if (current !== request) return;
      enabled = settings.game === true;
      official = awards;
      ticket = settings.ticket;
      try { academic = localStorage.getItem('autolab-fagvisning') === '1'; } catch {}
      paint();
    } catch { /* Fagmodulene kan alltid åpnes. */ }
  }
  toggle.addEventListener('click', () => {
    academic = !academic;
    try { localStorage.setItem('autolab-fagvisning', academic ? '1' : '0'); } catch {}
    paint();
  });
  document.addEventListener('autolab:central-session', refresh);
  document.addEventListener('autolab:factory-progress', refresh);
  window.addEventListener('pageshow', refresh);
})();
