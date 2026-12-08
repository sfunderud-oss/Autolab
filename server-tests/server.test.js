'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { fixture, listening, event, teacherKey } = require('./fixture');
const { sheetsReport } = require('../server/report');
const { SCHEMA, day } = require('../server/schema');
const { verifyCloud } = require('./cloud');

async function accounts(service) {
  const { token } = await service.teacherLogin({ key: teacherKey });
  await service.createClass(token, { klasse: 'TEST-2AUTB' });
  await service.createClass(token, { klasse: 'TEST-2AUTA' });
  return token;
}

const signIn = (service, code, klasse = 'TEST-2AUTB', initialer = 'QX') => service.studentLogin({ initialer, klasse, code });
const isStatus = status => ({ status });

test('engangskode, klasse, egen innlogging, sperring og reaktivering', async () => {
  const { service, advance } = fixture();
  await assert.rejects(service.teacherLogin({ key: 'wrong' }), isStatus(401));
  const teacher = await accounts(service);
  const issued = await service.issueCode(teacher, 'TEST-2AUTB');
  await assert.rejects(signIn(service, issued.code, 'TEST-2AUTA'), isStatus(401));
  const attempts = await Promise.allSettled([signIn(service, issued.code), signIn(service, issued.code)]);
  assert.equal(attempts.filter(attempt => attempt.status === 'fulfilled').length, 1);
  const { auth, profile } = attempts.find(attempt => attempt.status === 'fulfilled').value;
  assert.equal(profile.id, issued.id);
  assert.equal((await service.studentSession(auth.token)).className, 'TEST-2AUTB');
  await assert.rejects(service.classes(auth.token), isStatus(401));
  await service.changeStudent(teacher, profile.id, 'block');
  await assert.rejects(service.studentSession(auth.token), isStatus(401));
  const replacement = await service.issueCode(teacher, 'TEST-2AUTB', profile.id);
  await assert.rejects(signIn(service, replacement.code, 'TEST-2AUTB', 'ZX'), isStatus(401));
  const renewed = await signIn(service, replacement.code);
  assert.equal(renewed.profile.id, profile.id);
  await assert.rejects(service.studentSession(auth.token), isStatus(401));
  advance(31 * day);
  await assert.rejects(service.studentSession(renewed.auth.token), isStatus(401));
  await assert.rejects(service.teacherSession(teacher), isStatus(401));
});

test('én elev kan ikke sende en annens kø, overskrive en hendelse eller manipulere profilfelt', async () => {
  const { service, now } = fixture();
  const teacher = await accounts(service);
  const [alice, bob] = await Promise.all(['TEST-2AUTB', 'TEST-2AUTA'].map(async group =>
    signIn(service, (await service.issueCode(teacher, group)).code, group)));
  assert.notEqual(alice.profile.id, bob.profile.id);
  const item = event(now());
  const aliceBatch = { profile: alice.profile.id, events: [item] };
  await assert.rejects(service.receive(bob.auth.token, aliceBatch), isStatus(403));
  const [first, second] = await Promise.all([service.receive(alice.auth.token, aliceBatch), service.receive(alice.auth.token, aliceBatch)]);
  assert.equal(first.accepted.length + second.accepted.length, 1);
  assert.equal(first.duplicates.length + second.duplicates.length, 1);
  const conflict = await service.receive(alice.auth.token, { profile: alice.profile.id,
    events: [{ ...item, data: { ...item.data, riktige: 3 } }] });
  assert.equal(conflict.rejected.length, 1);
  const collision = await service.receive(bob.auth.token, { profile: bob.profile.id, events: [item] });
  assert.equal(collision.rejected.length, 1);
  const invalid = await service.receive(alice.auth.token, { profile: alice.profile.id,
    events: [event(now(), { klasse: 'TEST-2AUTA' }), event(now(), { datamiljo: 'PROD' }), event(now(), { andel: 1 })] });
  assert.equal(invalid.rejected.length, 3);
  const [result] = await service.students(teacher, 'TEST-2AUTB');
  assert.equal(result.progress.tests, 1);
  assert.equal(result.progress.last.score, 2 / 3);
});

test('arkeksport bruker samme rad etter tapt kvittering og sletting fjerner ventejournal og rad', async () => {
  const { service, exporter, report, store, now, advance } = fixture();
  const teacher = await accounts(service);
  const a = await signIn(service, (await service.issueCode(teacher, 'TEST-2AUTB')).code);
  const b = await signIn(service, (await service.issueCode(teacher, 'TEST-2AUTA')).code, 'TEST-2AUTA');
  async function receive(student, overrides) {
    return service.receive(student.auth.token, { profile: student.profile.id, events: [event(now(), overrides)] });
  }
  await receive(a);
  await receive(b);
  report.loseNextReply();
  await assert.rejects(exporter.run(), /Ambiguous/);
  assert.equal(report.rows.size, 2);
  assert.deepEqual(await exporter.run(), { busy: true });
  advance(5 * 60000 + 1000);
  assert.equal((await exporter.run()).written, 2);
  assert.equal(report.rows.size, 2);
  assert.equal([...report.rows.values()][0].at(-1), 'TEST');
  const pending = await receive(a, { riktige: 1 });
  assert.equal(pending.accepted.length, 1);
  await service.changeStudent(teacher, a.profile.id, 'delete');
  await assert.rejects(receive(a), isStatus(401));
  await exporter.run();
  await exporter.run();
  await exporter.run();
  assert.equal(report.rows.size, 1);
  assert.equal([...report.rows.values()][0][2], b.profile.id);
  assert.equal(store.list('events', { field: 'studentId', value: a.profile.id }).length, 0);
  assert.equal(store.get('students', a.profile.id), null);
});

test('Sheets-adapter bruker RAW, sjekker overskrifter og nekter å overskrive andres rad', async () => {
  const requests = [];
  let occupied = 'en annen hendelse';
  const headers = Object.values(SCHEMA);
  const client = { async request(options) {
    requests.push(options);
    if (options.url.includes('?fields=')) return { data: { sheets: Object.keys(SCHEMA).map((title, sheetId) =>
      ({ properties: { title, sheetId, gridProperties: { rowCount: 1000, columnCount: 15 } } })) } };
    if (options.url.includes('values:batchGet')) {
      const ranges = new URL(options.url).searchParams.getAll('ranges');
      return { data: { valueRanges: ranges.map((range, i) => ({ values: range.includes('!A1:') ? [headers[i]] : occupied ? [[occupied]] : [] })) } };
    }
    return { data: {} };
  } };
  const report = sheetsReport({ client, spreadsheetId: 'fiktiv' });
  const tables = await report.inspect(true);
  const row = { id: randomUUID(), table: 'Aktivitet', target: 2, row: ['verdi'] };
  await assert.rejects(report.write([row], tables), /annen hendelse/);
  occupied = '';
  await report.write([row], tables);
  assert.equal(requests.at(-1).data.valueInputOption, 'RAW');
  assert.equal(requests.at(-1).data.data[0].range, "'Aktivitet'!A2:L2");
  occupied = row.id;
  await report.clear([row], tables);
  assert.deepEqual(requests.at(-1).data.ranges, ["'Aktivitet'!A2:L2"]);
  headers[1] = ['feil overskrift'];
  await assert.rejects(report.inspect(false), /overskrifter/);
});

test('HTTP beskytter klassesider, lærer-API, POST-opphav og eksport', async () => {
  const backend = await listening();
  const base = backend.origin + '/Autolab/';
  const request = (path, options = {}) => fetch(base + path, { redirect: 'manual', ...options });
  try {
    assert.equal((await request('frekvens.html')).status, 302);
    assert.equal((await request('api/teacher/classes')).status, 401);
    const body = JSON.stringify({ key: teacherKey });
    const headers = { Origin: backend.origin, 'Content-Type': 'application/json' };
    assert.equal((await request('api/teacher/login', { method: 'POST', headers: { ...headers, Origin: 'https://elsewhere.example' }, body })).status, 403);
    const auth = await request('api/teacher/login', { method: 'POST', headers, body });
    assert.equal(auth.status, 200);
    assert.match(auth.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/);
    assert.match(auth.headers.get('set-cookie'), /Path=\/Autolab\/api\/teacher/);
    assert.equal((await request('api/events')).status, 404);
    assert.equal((await request('api/export', { method: 'POST' })).status, 403);
    assert.equal((await request('api/export', { method: 'POST', headers: { Authorization: 'Bearer syntetisk-eksport' } })).status, 200);
    assert.equal((await request('../server/start.js')).status, 404);
  } finally { await backend.close(); }
});

test('HTTPS-bruk setter separate Secure- og HttpOnly-kapsler uten Domain', async () => {
  const origin = 'https://syntetisk.example';
  const backend = await listening(fixture(), origin);
  try {
    const response = await fetch(backend.origin + '/Autolab/api/teacher/login', {
      method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify({ key: teacherKey }),
    });
    assert.equal(response.status, 200);
    const cookie = response.headers.get('set-cookie');
    assert.match(cookie, /^__Host-autolab-teacher=/);
    assert.match(cookie, /Path=\/; Max-Age=28800; HttpOnly; SameSite=Strict; Secure$/);
    assert.doesNotMatch(cookie, /Domain=/i);
    assert.equal(response.headers.get('Strict-Transport-Security'), 'max-age=31536000');
  } finally { await backend.close(); }
});

test('Kontrollkommandoen avviser PROD før den sender lærerkoden', async () => {
  let calls = 0;
  const fetchImpl = async (url, options) => {
    calls++;
    assert.equal(url, 'https://syntetisk.example/Autolab/data-config.js');
    assert.equal(options.body, undefined);
    return new Response('const AutoLabDataConfig = Object.freeze({"mode":"central","api":"/Autolab/api/","appVersion":"0.11.0","environment":"PROD"});');
  };
  await assert.rejects(verifyCloud({ origin: 'https://syntetisk.example', sheetId: 'A'.repeat(30), key: teacherKey, fetchImpl }),
    /før innlogging/);
  assert.equal(calls, 1);
});

test('Kontrollkommandoen krever riktig TEST-ark og leverer alle tre hendelsestypene én gang', async () => {
  const origin = 'https://syntetisk.example', sheetId = 'A'.repeat(30);
  const backend = await listening(fixture(), origin, 'https://docs.google.com/spreadsheets/d/' + sheetId + '/edit');
  const fetchImpl = (address, options) => fetch(backend.origin + new URL(address).pathname, options);
  const args = { origin, key: teacherKey, fetchImpl, pollMs: 10, waitMs: 3000 };
  try {
    await assert.rejects(verifyCloud({ ...args, sheetId: 'B'.repeat(30) }), /annet ark/);
    assert.equal(backend.store.list('classes').length, 0);
    const result = await verifyCloud({ ...args, sheetId, sent: () => backend.exporter.run() });
    assert.equal(backend.report.rows.size, 3);
    const rows = [...backend.report.rows.values()];
    for (const event of result.events) {
      assert.equal(rows.filter(row => row[0] === event.id).length, 1);
      assert.equal(rows.find(row => row[0] === event.id).at(-1), 'TEST');
    }
    assert.equal(backend.store.list('students')[0].state, 'blocked');
  } finally { await backend.close(); }
});
