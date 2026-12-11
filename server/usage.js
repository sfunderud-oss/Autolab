'use strict';

const { MODULES, day, exact } = require('./schema');
const { HttpError } = require('./service');

const collection = 'usageWeeks';
const metrics = ['visits', 'tests', 'activities'];
const osloDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Oslo', year: 'numeric', month: '2-digit', day: '2-digit' });

function weekStart(time) {
  const date = new Date(osloDate.format(time) + 'T00:00:00Z');
  return date.getTime() - (date.getUTCDay() + 6) % 7 * day;
}
const dateKey = time => new Date(time).toISOString().slice(0, 10);

function createUsage(store, now = Date.now) {
  let minute = -1, today = '', minuteCount = 0, dayCount = 0;

  async function record(body) {
    if (!exact(body, ['module', 'metric']) || typeof body.module !== 'string' || !metrics.includes(body.metric)
      || (body.module === 'home' ? body.metric !== 'visits' : !Object.hasOwn(MODULES, body.module))) {
      throw new HttpError(400, 'Ugyldig brukstelling.');
    }
    const time = now(), clockMinute = Math.floor(time / 60000), date = osloDate.format(time);
    if (minute !== clockMinute) { minute = clockMinute; minuteCount = 0; }
    if (today !== date) { today = date; dayCount = 0; }
    if (minuteCount >= 120 || dayCount >= 6000) throw new HttpError(429, 'Brukstellingen har nådd kapasitetsgrensen.');
    minuteCount++;
    dayCount++;
    const week = dateKey(weekStart(time));
    await store.increment(collection, week + '-' + body.module, { week, module: body.module }, body.metric);
  }

  async function summary() {
    const oldest = dateKey(weekStart(now()) - 7 * 7 * day);
    const rows = await store.list(collection, { order: 'week', limit: 8 * (Object.keys(MODULES).length + 1) });
    return rows.filter(row => row.week >= oldest).map(row => ({ week: row.week, module: row.module,
      visits: row.visits ?? 0, tests: row.tests ?? 0, activities: row.activities ?? 0 }));
  }

  return { record, summary };
}

module.exports = { createUsage };
