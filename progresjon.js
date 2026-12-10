'use strict';

(() => {
  const profileKey = 'autolab.profile.v1';
  const uuid = '[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}';
  const profileId = new RegExp('^' + uuid + '$');
  const initials = /^[A-ZÆØÅ]{2,4}$/u;
  const className = /^[A-ZÆØÅ0-9][A-ZÆØÅ0-9-]{1,15}$/u;
  const legacyCourse = new RegExp('^autolab\\.(?:measure\\.v02|motor\\.v01|motor\\.basic\\.v03)\\.(?:[A-ZÆØÅ]{2,4}|profil\\.' + uuid + ')$', 'u');
  const newCourse = new RegExp('^autolab\\.(?:frekvens\\.v01|frekvens\\.v02|prosess\\.v02|systemer\\.v01)(?:\\.profil\\.' + uuid + ')?$');
  const panel = new RegExp('^autolab\\.frekvens\\.mx2\\.v01(?:\\.profil\\.' + uuid + ')?$');
  const allowed = key => key === profileKey || legacyCourse.test(key) || newCourse.test(key) || panel.test(key);
  const bad = () => { throw new Error('Kopien har et ukjent AutoLab-format eller ugyldige data.'); };
  const maxBytes = 2_000_000;
  const status = document.getElementById('status');

  function profiles(value) {
    const parsed = JSON.parse(value);
    if (!parsed || !Array.isArray(parsed.profiles) || parsed.profiles.length > 400) bad();
    const entries = parsed.profiles.map(profile => {
      if (!profile || !profileId.test(profile.id) || !initials.test(profile.initials) || !className.test(profile.className)) bad();
      const { id, initials: shortName, className: group } = profile;
      return { id, initials: shortName, className: group };
    });
    const ids = new Set(entries.map(profile => profile.id));
    if (ids.size !== entries.length) bad();
    return { profiles: entries, active: ids.has(parsed.active) ? parsed.active : null };
  }

  function valueFor(key, value) {
    if (typeof value !== 'string') bad();
    if (key === profileKey) return JSON.stringify(profiles(value));
    const parsed = JSON.parse(value);
    if (panel.test(key) ? !parsed || typeof parsed !== 'object' || Array.isArray(parsed)
      : !(Array.isArray(parsed) || (newCourse.test(key) && parsed && typeof parsed === 'object'))) bad();
    if (Object.keys(parsed).some(property => ['__proto__', 'constructor', 'prototype'].includes(property))) bad();
    return JSON.stringify(parsed);
  }

  function mergeProfiles(existing, imported) {
    const original = profiles(existing);
    const incoming = profiles(imported);
    const combined = new Map(original.profiles.map(profile => [profile.id, profile]));
    for (const profile of incoming.profiles) {
      const prior = combined.get(profile.id);
      if (prior && (prior.initials !== profile.initials || prior.className !== profile.className)) return null;
      if (!prior) combined.set(profile.id, profile);
    }
    if (combined.size > 400) return null;
    const current = JSON.parse(existing);
    const records = new Map(current.profiles.map(profile => [profile.id, profile]));
    return JSON.stringify({ profiles: [...combined].map(([id, profile]) => records.get(id) ?? profile),
      active: original.active ?? incoming.active });
  }

  function importCopy(archive) {
    if (archive?.format !== 'autolab-progresjon' || archive.version !== 1 || !Array.isArray(archive.entries)
      || archive.entries.length > 3000) bad();
    const updates = new Map();
    for (const entry of archive.entries) {
      if (!Array.isArray(entry) || entry.length !== 2) bad();
      const [key, value] = entry;
      if (typeof key !== 'string' || !allowed(key) || updates.has(key)) bad();
      updates.set(key, { value: valueFor(key, value), original: localStorage.getItem(key) });
    }
    for (const [key, entry] of updates) {
      if (entry.original === null) continue;
      if (valueFor(key, entry.original) === entry.value) updates.delete(key);
      else {
        const merged = key === profileKey && mergeProfiles(entry.original, entry.value);
        if (!merged) throw new Error('Kopien overlapper med annen progresjon her. Ingen data ble endret. Behold begge kopiene.');
        if (merged === entry.original) updates.delete(key);
        else entry.value = merged;
      }
    }
    const saved = [];
    try {
      for (const [key, { value, original }] of updates) {
        if (localStorage.getItem(key) !== original) throw new Error('Lagringen ble endret i en annen fane.');
        localStorage.setItem(key, value);
        saved.push(key);
      }
    } catch (error) {
      for (const key of saved) {
        const { value, original } = updates.get(key);
        if (localStorage.getItem(key) !== value) continue;
        if (original === null) localStorage.removeItem(key);
        else localStorage.setItem(key, original);
      }
      if (error.name === 'QuotaExceededError' || error.name === 'SecurityError') {
        throw new Error('Nettleseren har ikke plass til kopien eller sperrer lokal lagring.');
      }
      throw error;
    }
    return saved.length;
  }

  document.getElementById('last-ned').addEventListener('click', () => {
    try {
      const entries = Object.keys(localStorage).filter(allowed).sort()
        .map(key => [key, valueFor(key, localStorage.getItem(key))]);
      if (!entries.length) throw new Error('Det finnes ingen lokal progresjon på denne nettadressen.');
      const file = new Blob([JSON.stringify({ format: 'autolab-progresjon', version: 1, entries })], { type: 'application/json' });
      if (file.size > maxBytes) throw new Error('Kopien er for stor til å overføres i denne nettleseren.');
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'autolab-progresjon.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = 'Lokal kopi klar til nedlasting.';
    } catch (error) {
      status.textContent = error instanceof SyntaxError ? 'Et lokalt resultat kunne ikke leses.' : error.message;
    }
  });

  document.getElementById('import').addEventListener('submit', async event => {
    event.preventDefault();
    const file = document.getElementById('kopi').files[0];
    if (!file || file.size > maxBytes) {
      status.textContent = 'Velg en lokal AutoLab-kopi på inntil 2 MB.';
      return;
    }
    try {
      const count = importCopy(JSON.parse(await file.text()));
      status.textContent = count ? 'Kopien er importert. Åpne AutoLab på nytt for å fortsette.' : 'Denne progresjonen ligger allerede i nettleseren.';
    } catch (error) {
      status.textContent = error instanceof SyntaxError ? 'Filen kunne ikke leses som en AutoLab-kopi.' : error.message;
    }
  });
})();
