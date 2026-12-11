'use strict';

window.AutoLabOppdrag = (() => {
  const stations = ['maal', 'motor', 'driv', 'prosess', 'system'];
  const key = () => 'autolab.fabrikk.v1.' + (AutoLabProfile.current()?.id ?? 'gjest');
  const api = new URL('./api/game/', location.href);
  function read() {
    try { return JSON.parse(localStorage.getItem(key()) || '{}') || {}; }
    catch { return {}; }
  }
  function state() {
    const earned = read();
    const status = Object.fromEntries(stations.map(station => [station, earned[station] === true ? 'running' : 'ready']));
    const xp = stations.filter(station => status[station] === 'running').length;
    return { stations: status, xp, level: 1 + xp };
  }
  function award(station) {
    const saved = read();
    try {
      localStorage.setItem(key(), JSON.stringify({...saved, [station]:true}));
      document.dispatchEvent(new Event('autolab:factory-progress'));
      return true;
    } catch { return false; }
  }
  async function settings() {
    try {
      const response = await fetch(new URL('settings', api), {cache:'no-store'});
      if (response.ok) return await response.json();
    } catch { /* Ordinær øving fungerer uten nett. */ }
    return {game:false};
  }
  async function test(station, chapter, score) {
    if (chapter !== 1 || score < 80 || !Number.isFinite(score) || !stations.includes(station)) return;
    const owner = key();
    const config = await settings();
    if (config.game && owner === key()) award(station);
  }
  function lastProof() {
    const proof = read().pidProof;
    return typeof AutoLabPID !== 'undefined' && AutoLabPID.check(proof) ? proof : null;
  }
  async function finish(proof, ticket, owner) {
    const config = await settings();
    if (key() !== owner || !config.game) throw new Error('Spillmodus eller elevprofilen er endret. Åpne arbeidsordren på nytt.');
    if (config.ticket || ticket || AutoLabProfile.current()?.centralId) {
      if (!ticket) throw new Error('Elevøkten er endret. Åpne arbeidsordren på nytt.');
      const response = await fetch(new URL('pid', api), {method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({ticket, proof, version:AutoLabDataConfig.appVersion})});
      if (!response.ok) throw new Error(response.status === 409 ? 'Arbeidsordren er utløpt. Åpne den på nytt.' : 'Kunne ikke lagre arbeidsprøven. Prøv igjen.');
    }
    if (key() !== owner) throw new Error('Elevprofilen er endret.');
    try {
      localStorage.setItem(key(), JSON.stringify({...read(), prosess:true, pidProof:proof}));
      document.dispatchEvent(new Event('autolab:factory-progress'));
      return true;
    } catch { return false; }
  }
  return {state, settings, test, finish, key, lastProof};
})();
