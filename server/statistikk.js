'use strict';

const { MODULES, UUID, day } = require('./schema');
const osloDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Oslo', year: 'numeric', month: '2-digit', day: '2-digit' });

function reportFilter(params, now) {
  if ([...params.keys()].some(key => !['student', 'module', 'from', 'to'].includes(key) || params.getAll(key).length !== 1)) return null;
  const date = time => new Date(time).toISOString().slice(0, 10);
  const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(Date.parse(value)) && date(Date.parse(value)) === value;
  const from = params.get('from') ?? osloDate.format(now - 29 * day);
  const to = params.get('to') ?? osloDate.format(now);
  const student = params.get('student') || null;
  const module = params.get('module') || null;
  if (!validDate(from) || !validDate(to) || from > to || (student && !UUID.test(student))
    || (module && !Object.hasOwn(MODULES, module))) return null;
  return { from, to, student, module };
}

function summary() {
  return { tests: 0, activities: 0, attempts: 0, incorrect: 0, activeSeconds: 0 };
}

function mean(list) {
  return list.length ? list.reduce((sum, entry) => sum + entry, 0) / list.length : null;
}

function newest(entries, limit) {
  return entries.sort((a, b) => b.time.localeCompare(a.time) || a.id.localeCompare(b.id)).slice(0, limit);
}

async function buildStatistics(store, members, filter) {
  const totals = summary(), history = [], chapters = new Map(), errors = new Map(), lastByStudent = new Map();
  const completed = new Map();
  let inspected = 0;
  for (const member of members) {
    for await (const { id, table, row } of store.scan('events', { field: 'studentId', value: member.id })) {
      if (++inspected > 12000) return null;
      const [, time, , , , module, chapter] = row;
      const date = osloDate.format(new Date(time));
      if (date < filter.from || date > filter.to || (filter.module && module !== filter.module)) continue;
      if (table === 'Testresultater') {
        const test = { id, time, module, chapter, level: row[7], score: row[10], student: member.initials, studentId: member.id };
        totals.tests++;
        history.push(test);
        const key = JSON.stringify([module, chapter, test.level]);
        const group = chapters.get(key) ?? { module, chapter, level: test.level, tests: 0, recent: new Map() };
        group.tests++;
        for (const map of [group.recent, lastByStudent]) {
          const previous = map.get(member.id);
          if (!previous || previous.time < time || (previous.time === time && previous.id < id)) map.set(member.id, test);
        }
        chapters.set(key, group);
      } else if (table === 'Feilanalyse') {
        const concept = row[8];
        const key = JSON.stringify([module, chapter, concept]);
        const rowSummary = errors.get(key) ?? { module, chapter, concept, attempts: 0, incorrect: 0 };
        totals.attempts++;
        rowSummary.attempts++;
        if (row[9] === 0) {
          totals.incorrect++;
          rowSummary.incorrect++;
        }
        errors.set(key, rowSummary);
      } else if (row[8] === 'fullfort') {
        totals.activities++;
        const activity = row[7];
        const key = JSON.stringify([module, chapter, activity]);
        const group = completed.get(key) ?? { module, chapter, activity, count: 0 };
        group.count++;
        completed.set(key, group);
      } else {
        totals.activeSeconds += row[9];
      }
    }
  }
  const recent = [...lastByStudent.values()];
  return {
    ...totals, average: mean(recent.map(entry => entry.score)), studentsWithTests: recent.length,
    chapters: [...chapters.values()].map(({ recent, ...group }) =>
      ({ ...group, average: mean([...recent.values()].map(entry => entry.score)), students: recent.size }))
      .sort((a, b) => a.module.localeCompare(b.module) || a.chapter.localeCompare(b.chapter, 'nb', { numeric: true })
        || a.level.localeCompare(b.level)),
    history: newest(history, 100),
    completed: [...completed.values()].sort((a, b) => b.count - a.count || a.activity.localeCompare(b.activity)).slice(0, 100),
    errors: [...errors.values()].filter(entry => entry.incorrect)
      .sort((a, b) => b.incorrect - a.incorrect || a.concept.localeCompare(b.concept)).slice(0, 50),
  };
}

module.exports = { reportFilter, buildStatistics };
