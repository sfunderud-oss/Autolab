'use strict';

const { randomUUID } = require('node:crypto');
const { SCHEMA } = require('./schema');

function createExporter({ store, report, spreadsheetId, revision, now = Date.now }) {
  const leaseId = 'sheets', batch = 50;
  const leaseTime = 5 * 60000;

  async function bounded(tx, owner) {
    const lease = await tx.get('exporter', leaseId);
    if (!lease || lease.owner !== owner || lease.until <= now()) throw new Error('Eksportlåsen er utløpt.');
  }

  async function bindings(owner, tables) {
    return store.run(async tx => {
      await bounded(tx, owner);
      const current = await tx.get('exporter', 'binding');
      if (current) {
        if (current.spreadsheetId !== spreadsheetId
          || Object.keys(SCHEMA).some(table => current.sheetIds[table] !== tables[table].sheetId)) {
          throw new Error('Eksporten er bundet til et annet regneark eller andre arkfaner.');
        }
        return;
      }
      tx.put('exporter', 'binding', {
        spreadsheetId, sheetIds: Object.fromEntries(Object.entries(tables).map(([table, value]) => [table, value.sheetId])),
      });
      for (const [table, value] of Object.entries(tables)) tx.put('positions', table, { next: value.next });
    });
  }

  async function reserve(owner, pending) {
    return store.run(async tx => {
      await bounded(tx, owner);
      const positions = {};
      for (const table of Object.keys(SCHEMA)) positions[table] = (await tx.get('positions', table)).next;
      const picked = [];
      for (const { id } of pending) {
        const event = await tx.get('events', id);
        if (event?.state !== 'pending') continue;
        const account = await tx.get('students', event.studentId);
        if (!account || account.state === 'deleting') continue;
        const target = event.target ?? positions[event.table]++;
        if (event.target === null) tx.put('events', id, { ...event, target });
        picked.push({ id, ...event, target });
      }
      for (const [table, next] of Object.entries(positions)) tx.put('positions', table, { next });
      return picked;
    });
  }

  async function purge(owner, tables) {
    const [student] = await store.list('students', { field: 'state', value: 'deleting', limit: 1 });
    if (!student) return 0;
    const events = await store.list('events', { field: 'studentId', value: student.id, limit: batch });
    if (events.length) {
      await store.run(tx => bounded(tx, owner));
      await report.clear(events, tables);
      await store.run(async tx => {
        await bounded(tx, owner);
        for (const event of events) tx.delete('events', event.id);
      });
      return events.length;
    }
    const sessions = await store.list('sessions', { field: 'account', value: student.id, limit: batch });
    await store.run(async tx => {
      await bounded(tx, owner);
      for (const session of sessions) tx.delete('sessions', session.id);
      if (!sessions.length) tx.delete('students', student.id);
    });
    return sessions.length || 1;
  }

  async function run() {
    const owner = randomUUID();
    const acquired = await store.run(async tx => {
      const lease = await tx.get('exporter', leaseId);
      if (lease?.until > now()) return false;
      tx.put('exporter', leaseId, { owner, until: now() + leaseTime });
      return true;
    });
    if (!acquired) return { busy: true };
    // On an ambiguous Sheets failure let the lease expire so an old request cannot race a purge.
    const current = await store.get('exporter', 'binding');
    const tables = await report.inspect(!current);
    await bindings(owner, tables);
    const deleted = await purge(owner, tables);
    const pending = await store.list('events', { field: 'state', value: 'pending', limit: batch });
    const entries = pending.length ? await reserve(owner, pending) : [];
    if (entries.length) {
      await store.run(tx => bounded(tx, owner));
      await report.write(entries, tables);
    }
    await store.run(async tx => {
      await bounded(tx, owner);
      for (const { id, ...entry } of entries) tx.put('events', id, { ...entry, state: 'exported' });
      tx.delete('exporter', leaseId);
      tx.put('exporter', 'status', { lastSuccess: now(), written: entries.length, deleted, ...(revision && { revision }) });
    });
    return { written: entries.length, deleted };
  }

  return { run };
}

module.exports = { createExporter };
