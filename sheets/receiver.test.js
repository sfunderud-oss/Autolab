'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { createServer } = require('node:http');
const { createHmac, randomUUID } = require('node:crypto');
const { runInNewContext } = require('node:vm');
const { createGateway } = require('./test-gateway');

const source = readFileSync(require.resolve('./Code.gs'), 'utf8');
const { SCHEMA, eventRow, receiveBatch, doPost } = runInNewContext(source + '\n;({ SCHEMA, eventRow, receiveBatch, doPost });');
const plain = input => JSON.parse(JSON.stringify(input));
const event = (table = 'Testresultater', overrides = {}) => ({
  table,
  data: {
    hendelse_id: randomUUID(), tid_utc: new Date().toISOString(), profil_id: randomUUID(),
    initialer: 'QX', klasse: 'TEST-A', modul_id: 'prosess', kapittel_id: 'k1',
    appversjon: '0.10.0', datamiljo: 'TEST',
    ...({ Testresultater: { nivaa: 'grunnniva', riktige: 2, antall: 3 },
      Aktivitet: { aktivitet_id: 'diagnosis-1', type: 'fullfort', aktiv_sek: 0 },
      Feilanalyse: { oppgave_id: 'prosess:1:test:2', begrep_id: 'maalekjede', riktig: 0 } }[table]),
    ...overrides,
  },
});

function fixture() {
  const tables = Object.fromEntries(Object.entries(SCHEMA).map(([name, headers]) => [name, [[...headers]]]));
  let calls = 0, held = false, busy = false;
  const lock = {
    tryLock(timeout) { assert.equal(timeout, 8000); if (held || busy) return false; held = true; return true; },
    releaseLock() { assert.equal(held, true); held = false; },
  };
  const book = {
    getSheetByName(name) {
      const rows = tables[name];
      return {
        getLastRow: () => rows.length, getMaxRows: () => 1000,
        getRange(r, c, height, width) {
          assert.equal(held, true, 'Alle lese- og skrivekall skjer under låsen');
          return {
            getValues: () => rows.slice(r - 1, r + height - 1).map(row => row.slice(c - 1, c + width - 1)),
            setNumberFormat(format) { assert.equal(c, 2); assert.equal(format, '@'); },
            setValues(values) { assert.equal(r, rows.length + 1); rows.push(...plain(values)); calls++; },
          };
        },
      };
    },
  };
  return { book, lock, tables, calls: () => calls, setBusy: value => { busy = value; } };
}

test('Skjema, andel, klokkeslett og numerisk riktig for de tre fanene', () => {
  assert.equal(eventRow(event())[10], 2 / 3);
  assert.equal(eventRow(event('Feilanalyse'))[9], 0);
  assert.equal(eventRow(event('Aktivitet'))[9], 0);
  assert.ok(eventRow(event('Aktivitet', { aktivitet_id: 'arbeidstid', type: 'aktiv_tid', aktiv_sek: 16 })));
  for (const overrides of [
    { andel: 1 }, { riktige: 4 }, { antall: '3' }, { datamiljo: 'PROD' }, { fritekst: 'syntetisk' },
    { tid_utc: '2026-02-30T10:00:00.000Z' }, { initialer: '=SUM' }, { klasse: '+TEST-A' },
    { modul_id: '__proto__' }, { kapittel_id: 'k99' }, { nivaa: 'videregaende' },
  ]) assert.equal(eventRow(event('Testresultater', overrides)), null, JSON.stringify(overrides));
  assert.equal(eventRow(event('Feilanalyse', { oppgave_id: '=CMD()', riktig: true })), null);
  assert.equal(eventRow(event('Aktivitet', { aktivitet_id: 'arbeidstid', type: 'aktiv_tid', aktiv_sek: 61 })), null);
});

test('Duplikater, blandet batch, opptatt lås og fortsatt lagring ved retry', () => {
  const { book, lock, tables, calls, setBusy } = fixture();
  const valid = event(), bad = event('Aktivitet', { klasse: 'UNAUTH' }), answer = event('Feilanalyse');
  const ids = [valid.data.hendelse_id, answer.data.hendelse_id];
  const write = events => plain(receiveBatch({ events }, book, lock, () => {}));
  setBusy(true);
  assert.equal(write([valid]).status, 'retry');
  setBusy(false);
  assert.deepEqual(write([valid, bad, answer]), { status: 'ok', accepted: ids, duplicates: [], rejected: [bad.data.hendelse_id] });
  assert.deepEqual(write([valid, answer]), { status: 'ok', accepted: [], duplicates: ids, rejected: [] });
  assert.equal(write([valid, valid]).status, 'invalid');
  assert.equal(write([event('Aktivitet', { hendelse_id: ids[0] })]).duplicates[0], ids[0]);
  assert.equal(calls(), 2);
  assert.equal(tables.Testresultater[1][10], 2 / 3);
});

test('Apps Script verifiserer signatur og TEST før åpning av regnearket', () => {
  const { book, lock, calls } = fixture();
  const secret = 'synthetic-receiver-test-secret-not-for-use';
  let env = 'TEST', opened = 0;
  const ctx = {
    PropertiesService: { getScriptProperties: () => ({ getProperty: name => ({
      AUTOLAB_SIGNING_SECRET: secret, AUTOLAB_ENV: env, AUTOLAB_SPREADSHEET_ID: 'syntetisk',
    })[name] }) },
    SpreadsheetApp: { openById: () => { opened++; return book; }, flush: () => {} },
    LockService: { getScriptLock: () => lock },
    Utilities: { Charset: { UTF_8: 0 }, computeHmacSha256Signature: (body, key) => createHmac('sha256', key).update(body).digest(),
      base64EncodeWebSafe: buffer => buffer.toString('base64url') },
    ContentService: { MimeType: { JSON: 0 }, createTextOutput: text => ({ setMimeType: () => JSON.parse(text) }) },
  };
  const post = runInNewContext(source + '\n;doPost;', ctx);
  const body = JSON.stringify({ events: [event()] });
  const issued = Date.now();
  const signature = createHmac('sha256', secret).update(issued + '.' + body).digest('base64url');
  const call = envelope => post({ postData: { contents: JSON.stringify(envelope) } });
  assert.equal(call({ issued, body, signature: 'invalid' }).status, 'denied');
  assert.equal(call({ issued: issued - 200000, body, signature }).status, 'denied');
  assert.equal(opened, 0);
  assert.equal(call({ issued, body, signature }).status, 'ok');
  assert.equal(calls(), 1);
  env = 'PROD';
  assert.equal(call({ issued, body, signature }).status, 'denied');
  assert.equal(opened, 1);
});

test('TEST-mellomledd krever origin og øktkode og håndterer samtidige forsøk', async () => {
  const { book, lock, calls } = fixture();
  const origin = 'https://autolab.example';
  const token = 'synthetic-gateway-test-token-not-for-use';
  const secret = 'synthetic-gateway-test-secret-not-for-use';
  const server = createServer(createGateway({ origin, token, secret, maxPerMinute: 2, send: async envelope => {
    assert.equal(envelope.signature, createHmac('sha256', secret).update(envelope.issued + '.' + envelope.body).digest('base64url'));
    return receiveBatch(JSON.parse(envelope.body), book, lock, () => {});
  } }));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const url = 'http://127.0.0.1:' + server.address().port + '/api/autolab-test';
    const item = event();
    const headers = { Origin: origin, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
    const send = (overrides = {}) => fetch(url, { method: 'POST', headers: { ...headers, ...overrides }, body: JSON.stringify({ events: [item] }) });
    assert.equal((await fetch(url, { method: 'OPTIONS', headers: { Origin: origin } })).status, 204);
    assert.equal((await send({ Origin: 'https://elsewhere.example' })).status, 403);
    assert.equal((await send({ Authorization: 'Bearer wrong' })).status, 401);
    const answers = await Promise.all([send(), send()]).then(responses => Promise.all(responses.map(response => response.json())));
    assert.equal(answers.flatMap(answer => answer.accepted).length, 1);
    assert.equal(answers.flatMap(answer => answer.duplicates).length, 1);
    assert.equal(calls(), 1);
    assert.equal((await send()).status, 429);
  } finally { await new Promise(resolve => server.close(resolve)); }
});
