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

  return { readProgress, writeProgress };
})();
