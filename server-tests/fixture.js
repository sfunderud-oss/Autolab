'use strict';

const { createServer } = require('node:http');
const { randomUUID } = require('node:crypto');
const { createService } = require('../server/service');
const { createApp } = require('../server/app');
const { createExporter } = require('../server/export');
const { createUsage } = require('../server/usage');
const { teacherHash } = require('../server/credentials');
const { SCHEMA } = require('../server/schema');

const teacherKey = Buffer.from('syntetisk-noekkel-utenfor-produksjon').toString('base64url').slice(0, 43);
const hash = teacherHash(teacherKey);
const feedbackKey = Buffer.from('syntetisk-kode-for-kollegaer').toString('base64url');
const feedbackHash = teacherHash(feedbackKey);
const copy = value => value == null ? value : structuredClone(value);

function memoryStore() {
  const values = new Map();
  let tail = Promise.resolve();
  const get = (group, id) => copy(values.get(group + '/' + id) ?? null);
  function list(group, { field, value, order, limit = 50 } = {}) {
    const entries = [...values].filter(([key, record]) => key.startsWith(group + '/') && (!field || record[field] === value));
    if (order) entries.sort(([, a], [, b]) => b[order].localeCompare(a[order]));
    return entries.slice(0, limit).map(([key, record]) => ({ id: key.slice(group.length + 1), ...copy(record) }));
  }
  return {
    get,
    list,
    increment(group, id, fields, counter) {
      return this.run(async tx => {
        const saved = await tx.get(group, id);
        tx.put(group, id, { ...saved, ...fields, [counter]: (saved?.[counter] ?? 0) + 1 });
      });
    },
    async *scan(group, scope) { yield* list(group, { ...scope, limit: Infinity }); },
    run(fn) {
      const next = tail.then(async () => {
        const changes = new Map();
        const result = await fn({
          get,
          put(group, id, value) { changes.set(group + '/' + id, copy(value)); },
          delete(group, id) { changes.set(group + '/' + id, null); },
        });
        for (const [key, data] of changes) {
          if (data === null) values.delete(key); else values.set(key, data);
        }
        return result;
      });
      tail = next.catch(() => {});
      return next;
    },
  };
}

function fakeReport() {
  const rows = new Map();
  let lose = false;
  return {
    rows,
    loseNextReply() { lose = true; },
    async inspect(scan) {
      return Object.fromEntries(Object.keys(SCHEMA).map((name, sheetId) => [name, { sheetId, capacity: 1000,
        next: scan ? Math.max(2, ...[...rows.keys()].filter(key => key.startsWith(name + '/'))
          .map(key => Number(key.split('/')[1]) + 1)) : 2 }]));
    },
    async write(events) {
      for (const { target, table, row } of events) rows.set(table + '/' + target, copy(row));
      if (lose) { lose = false; throw new Error('Ambiguous response'); }
    },
    async publishedRows(events) {
      return events.map(({ table, target }) => copy(rows.get(table + '/' + target) ?? []));
    },
    async clear(events) {
      for (const { table, target } of events) rows.delete(table + '/' + target);
    },
  };
}

function fixture({ personalLogin = false, usageEnabled = false } = {}) {
  const store = memoryStore(), report = fakeReport();
  let time = Date.now();
  const now = () => time;
  const service = createService({ store, environment: 'TEST', teacherHash: feedbackHash, adminHash: hash, now, personalLogin });
  const exporter = createExporter({ store, report, spreadsheetId: 'syntetisk-bok', now });
  const usage = usageEnabled ? createUsage(store, now) : undefined;
  return { store, report, service, usage, exporter, personalLogin, now, advance: ms => { time += ms; } };
}

function event(now, overrides = {}) {
  return { table: 'Testresultater', data: { hendelse_id: randomUUID(), tid_utc: new Date(now).toISOString(),
    modul_id: 'prosess', kapittel_id: 'k1', appversjon: '0.11.0', nivaa: 'grunnniva', riktige: 2, antall: 3, ...overrides } };
}

async function listening(context = fixture(), configuredOrigin, sheetUrl, publication) {
  let app;
  const server = createServer((req, res) => app(req, res));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const setPublication = config => {
    app = createApp({ service: context.service, usage: context.usage, exporter: context.exporter,
      authorizeExport: value => value === 'Bearer syntetisk-eksport', origin: configuredOrigin ?? origin,
      environment: 'TEST', sheetUrl, publication: config, personalLogin: context.personalLogin });
  };
  setPublication(publication);
  return { ...context, origin, setPublication, close: () => new Promise(resolve => {
    server.close(resolve);
    server.closeAllConnections();
  }) };
}

module.exports = { fixture, fakeReport, memoryStore, listening, event, teacherKey, feedbackKey };
