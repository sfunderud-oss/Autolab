'use strict';

// Samme diskrete regulator og prosess for simulatorvisning og kontroll av arbeidsordren.
const AutoLabPID = (() => {
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  function step({mode, kp, ki, kd, manual, measurement, target, integral, previous, y, load}) {
    const error = target - measurement;
    const derivative = mode === 'pid' && previous !== null ? -kd * (measurement - previous) : 0;
    const basis = 40 + kp * error + derivative;
    if (mode === 'pi' || mode === 'pid') {
      const candidate = integral + ki * error;
      if (!(basis + candidate > 100 && error > 0 || basis + candidate < 0 && error < 0)) integral = candidate;
    }
    const output = mode === 'manual' ? manual : clamp(basis + integral, 0, 100);
    return { selected: mode, measurement, derivative, integral, output, level: clamp(y + (output - load - y) / 5, 0, 100) };
  }
  function load(stage, seconds) {
    return stage === 'practice' ? 10 + (seconds >= 10 ? 10 : 0) : 20 + 8 * Math.sin(2 * Math.PI * seconds / 20);
  }
  function measure(settings, stage) {
    let y = 40, previous = null, integral = 0, sum = 0, above = 0, saturated = 0;
    for (let t = 0; t < 30; t++) {
      const result = step({...settings, manual:40, measurement:y, target:60, previous, integral, y, load:load(stage,t)});
      previous = y;
      y = result.level;
      integral = result.integral;
      sum += Math.abs(60 - y);
      above = Math.max(above, y - 60);
      saturated += Number(result.output === 0 || result.output === 100);
    }
    return {mean:sum / 30, above, saturated};
  }
  function qualifies(settings, stage) {
    if (!settings || !['pi','pid'].includes(settings.mode)) return false;
    for (const [key, max] of [['kp',5],['ki',1],['kd',5]]) {
      const n = settings[key];
      if (!Number.isFinite(n) || n < 0 || n > max || Math.abs(n * 10 - Math.round(n * 10)) > 1e-7) return false;
    }
    if (settings.ki === 0) return false;
    const result = measure(settings, stage);
    return result.mean <= 8 && result.above <= 5 && result.saturated <= 3;
  }
  function check(proof) {
    return proof?.reason === 'integral' && qualifies(proof.practice, 'practice') && qualifies(proof.transfer, 'transfer');
  }
  return {step, measure, qualifies, check};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = AutoLabPID;
