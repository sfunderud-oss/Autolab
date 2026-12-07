'use strict';

const AutoLabStore = (() => {
  function readProgress(key, defaults) {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    if (!Array.isArray(saved) || saved.length !== defaults.length) return defaults;
    return saved.map((chapter, index) => ({ ...defaults[index], ...chapter }));
  }

  function writeProgress(key, activeKey, student, progress) {
    localStorage.setItem(key, JSON.stringify(progress));
    if (activeKey) localStorage.setItem(activeKey, student);
  }

  const scopedKey = (base, profile) => profile ? [base.replace(/\.$/, ''), 'profil', profile.id].join('.') : base;

  function readProfileProgress(base, profile, defaults) {
    const key = scopedKey(base, profile);
    if (localStorage.getItem(key) !== null) return readProgress(key, defaults);
    return AutoLabProfile.ownsLegacy(profile) ? readProgress(base + profile.initials, defaults) : defaults;
  }

  return { readProgress, writeProgress, scopedKey, readProfileProgress };
})();
