'use strict';

// Felles øvingsmodell fra frekvenskapittel 8. Rampetiden gjelder hele området 0–50 Hz.
const AutoLabRamp = {
  share(mA) { return (mA - 4) / 16; },
  frequency(from, target, seconds, elapsed) {
    const diff = target - from;
    return from + Math.sign(diff) * Math.min(Math.abs(diff), elapsed * 50 / seconds);
  },
};
