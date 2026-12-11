'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { fixture, listening, memoryStore, event, teacherKey, feedbackKey } = require('./fixture');
const { createService } = require('../server/service');
const { teacherHash } = require('../server/credentials');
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

test('Skolens opprettede klasser kan samles inn, med avgrenset lærerrolle og effektiv pause', async () => {
  const store = memoryStore(), adminHash = teacherHash(teacherKey), hash = teacherHash(feedbackKey);
  const config = { store, environment: 'PROD', pilotClass: '2AUTB', schoolClasses: true, teacherHash: hash, adminHash };
  const active = createService(config);
  const { token: admin } = await active.teacherLogin({ key: teacherKey });
  await assert.rejects(active.issueCode(admin, '2AUTA'), isStatus(404));
  await active.createClass(admin, { klasse: '2AUTB' });
  await active.createClass(admin, { klasse: '2AUTA' });
  const grant = await active.addStaff(admin, { label: 'Pilotlærer', classes: ['2AUTB'] });
  const teacher = (await active.teacherLogin({ key: grant.code })).token;
  await assert.rejects(active.issueCode(teacher, '2AUTA'), isStatus(403));
  const { code } = await active.issueCode(admin, '2AUTA');
  await assert.rejects(signIn(active, code, '2AUTB'), isStatus(400));
  const { auth, profile } = await active.studentLogin({ invite: code, initialer: 'QX', pin: 'syntetisk-pilotkode' });
  assert.equal(profile.className, '2AUTA');
  const paused = createService({ ...config, enrollmentOpen: false });
  const body = { profile: profile.id, events: [event(Date.now())] };
  await assert.rejects(paused.receive(auth.token, body), isStatus(403));
  await assert.rejects(paused.issueCode(admin, '2AUTB'), isStatus(403));
  assert.equal((await active.receive(auth.token, body)).accepted.length, 1);
  assert.equal((await paused.statistics(admin, '2AUTA', new URLSearchParams())).average, 2 / 3);
});

test('Samlet bruk teller uten elevprofil og er bare tilgjengelig for administrator', async () => {
  const backend = await listening(fixture({ usageEnabled: true }));
  const api = backend.origin + '/Autolab/api/';
  const headers = { 'Content-Type': 'application/json', Origin: backend.origin };
  const post = (route, body) => fetch(api + route, { method: 'POST', headers, body: JSON.stringify(body) });
  try {
    assert.equal((await fetch(api + 'teacher/usage')).status, 401);
    assert.equal((await post('usage', { module: 'prosess', metric: 'tests', student: 'QX' })).status, 400);
    assert.equal((await post('usage', { module: 'home', metric: 'tests' })).status, 400);
    assert.equal((await post('usage', { module: 'prosess', metric: 'visits' })).status, 204);
    await Promise.all([post('usage', { module: 'prosess', metric: 'tests' }), post('usage', { module: 'prosess', metric: 'tests' })]);
    async function report(key) {
      const signIn = await post('teacher/login', { key });
      return fetch(api + 'teacher/usage', { headers: { Cookie: signIn.headers.get('set-cookie').split(';')[0] } });
    }
    assert.equal((await report(feedbackKey)).status, 403);
    const response = await report(teacherKey);
    assert.equal(response.status, 200);
    const [{ week, ...record }] = await response.json();
    assert.match(week, /^\d{4}-\d{2}-\d{2}$/);
    assert.deepEqual(record, { module: 'prosess', visits: 1, tests: 2, activities: 0 });
    assert.deepEqual(await backend.store.list('students'), []);
    assert.deepEqual(await backend.store.list('events'), []);
  } finally { await backend.close(); }
});

test('Personlig elevkode kan erstattes av klassens lærer uten tap av historikk', async () => {
  const { service, store, now } = fixture({ personalLogin: true });
  const admin = await accounts(service);
  const membership = await service.addStaff(admin, { label: 'Annen klasse', classes: ['TEST-2AUTA'] });
  const other = (await service.teacherLogin({ key: membership.code })).token;
  const { id, code } = await service.issueCode(admin, 'TEST-2AUTB');
  const body = { invite: code, initialer: 'QX', pin: 'første-syntetiske-kode' };
  const first = await service.studentLogin(body);
  await assert.rejects(service.studentLogin(body), isStatus(401));
  assert.notEqual((await store.get('students', id)).pinHash, body.pin);
  assert.equal((await service.studentLogin({ id, pin: body.pin })).profile.id, id);
  await service.receive(first.auth.token, { profile: id, events: [event(now())] });
  await assert.rejects(service.issueCode(other, 'TEST-2AUTB', id), isStatus(403));
  const reset = await service.issueCode(admin, 'TEST-2AUTB', id);
  await assert.rejects(service.studentSession(first.auth.token), isStatus(401));
  await assert.rejects(service.studentLogin({ id, pin: body.pin }), isStatus(401));
  const second = await service.studentLogin({ ...body, invite: reset.code, pin: 'andre-syntetiske-kode' });
  assert.equal(second.profile.id, id);
  assert.equal(second.profile.progress.tests, 1);
  assert.equal(Object.hasOwn(second.profile, 'pinHash'), false);
  assert.equal(Object.hasOwn((await service.students(admin, 'TEST-2AUTB'))[0], 'pinHash'), false);
});

test('Felles lærerøkt avgrenser klasser, statistikk, tilbakemeldinger og Sheets', async () => {
  const { service, now, exporter, report } = fixture();
  const admin = await accounts(service);
  const guest = (await service.teacherLogin({ key: feedbackKey })).token;
  const grant = await service.addStaff(admin, { label: 'Syntetisk lærer', classes: ['TEST-2AUTB'] });
  const teacher = (await service.teacherLogin({ key: grant.code })).token;
  const first = await signIn(service, (await service.issueCode(teacher, 'TEST-2AUTB')).code);
  const second = await signIn(service, (await service.issueCode(teacher, 'TEST-2AUTB')).code, 'TEST-2AUTB', 'ZX');
  const other = await signIn(service, (await service.issueCode(admin, 'TEST-2AUTA')).code, 'TEST-2AUTA');
  assert.equal((await service.teacherSession(guest)).role, 'feedback');
  assert.equal((await service.teacherSession(teacher)).role, 'teacher');
  assert.deepEqual(await service.classes(teacher), [{ name: 'TEST-2AUTB' }]);
  assert.deepEqual(await service.classes(guest), []);
  await assert.rejects(service.createClass(teacher, { klasse: 'TEST-C' }), isStatus(403));
  await assert.rejects(service.students(teacher, 'TEST-2AUTA'), isStatus(403));
  await assert.rejects(service.issueCode(teacher, 'TEST-2AUTA'), isStatus(403));
  await assert.rejects(service.changeStudent(teacher, other.profile.id, 'block'), isStatus(404));
  await assert.rejects(service.changeStudent(teacher, first.profile.id, 'delete'), isStatus(403));
  await assert.rejects(service.reportStatus(teacher), isStatus(403));
  await assert.rejects(service.staff(teacher), isStatus(403));
  await assert.rejects(service.statistics(guest, 'TEST-2AUTB', new URLSearchParams()), isStatus(403));
  await assert.rejects(service.statistics(teacher, 'TEST-2AUTA', new URLSearchParams()), isStatus(403));
  await assert.rejects(service.statistics(teacher, 'TEST-2AUTB', new URLSearchParams({ student: other.profile.id })), isStatus(404));
  await assert.rejects(service.statistics(teacher, 'TEST-2AUTB', new URLSearchParams('from=2026-02-30')), isStatus(400));

  const feedback = { id: randomUUID(), module: 'systemer', chapter: 'k9', task: '', version: '0.12.0', message: 'Syntetisk fagmerknad.' };
  await service.reportFeedback(teacher, feedback);
  await service.reportFeedback(guest, { ...feedback, id: randomUUID() });
  assert.equal((await service.feedbackItems(teacher)).length, 1);
  assert.equal((await service.feedbackItems(admin)).length, 2);
  await assert.rejects(service.feedbackItems(guest), isStatus(403));

  const test = (time, correct) => event(time, { modul_id: 'systemer', kapittel_id: 'k9', riktige: correct, antall: 4 });
  const error = { table: 'Feilanalyse', data: { ...event(now()).data } };
  delete error.data.nivaa;
  delete error.data.riktige;
  delete error.data.antall;
  Object.assign(error.data, { modul_id: 'systemer', kapittel_id: 'k9', oppgave_id: 'systemer:9:oving:1', begrep_id: 'topologi', riktig: 0 });
  const batch = [test(now() - day, 0), test(now(), 4), error];
  for (const [student, events] of [[first, batch], [second, [test(now(), 2)]], [other, [test(now(), 0)]]]) {
    const result = await service.receive(student.auth.token, { profile: student.profile.id, events });
    assert.equal(result.accepted.length, events.length);
  }
  const stats = await service.statistics(teacher, 'TEST-2AUTB', new URLSearchParams({ module: 'systemer' }));
  assert.equal(stats.tests, 3);
  assert.equal(stats.average, 0.75);
  assert.equal(stats.chapters[0].chapter, 'k9');
  assert.equal(stats.chapters[0].average, 0.75);
  assert.equal(stats.errors[0].incorrect, 1);
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Oslo',
    year: 'numeric', month: '2-digit', day: '2-digit' }).format(now());
  const pupil = await service.statistics(teacher, 'TEST-2AUTB',
    new URLSearchParams({ from: today, student: first.profile.id }));
  assert.deepEqual(pupil.history.map(row => row.score), [1]);
  await exporter.run();
  assert.equal(report.rows.size, 5);
  await service.revokeStaff(admin, grant.id);
  await assert.rejects(service.teacherSession(teacher), isStatus(401));
  await assert.rejects(service.teacherLogin({ key: grant.code }), isStatus(401));
});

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

test('HTTP åpner fagmodulene og beskytter lærer-API, POST-opphav og eksport', async () => {
  const backend = await listening();
  const base = backend.origin + '/Autolab/';
  const request = (path, options = {}) => fetch(base + path, { redirect: 'manual', ...options });
  try {
    assert.equal((await request('frekvens.html')).status, 200);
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

test('Fabrikkbrytere, klassetilgang, engangsbelønning og eksport henger sammen', async () => {
  const {service, store, exporter, report, now, advance} = fixture();
  const admin = await accounts(service);
  const cls = 'TEST-2AUTB';
  const grant = await service.addStaff(admin, {label:'Syntetisk klasselærer', classes:[cls]});
  const teacher = (await service.teacherLogin({key:grant.code})).token;
  const {auth, profile} = await signIn(service, (await service.issueCode(admin, cls)).code);
  const on = {game:true, competition:true};
  const off = {game:false, competition:false};
  assert.deepEqual(await service.gameSettings(), off);
  await assert.rejects(service.gameControl(teacher, null, on), isStatus(403));
  await assert.rejects(service.gameControl(teacher, 'TEST-2AUTA', on), isStatus(403));
  await service.gameControl(admin, null, on);
  assert.deepEqual(await service.gameSettings(), {game:true, competition:false});
  assert.deepEqual(await service.gameSettings(auth.token), off);
  const older = event(now(), {modul_id:'systemer', riktige:3});
  advance(100);
  await service.gameControl(teacher, cls, on);
  const proof = {reason:'integral', practice:{mode:'pi',kp:1,ki:0.4,kd:0}, transfer:{mode:'pi',kp:1,ki:0.4,kd:0}};
  const {ticket} = await service.gameSettings(auth.token);
  const request = {ticket, proof, version:'0.12.73'};
  await assert.rejects(service.pidMission(auth.token, {...request, proof:{}}), isStatus(400));
  const results = await Promise.all([service.pidMission(auth.token, request), service.pidMission(auth.token, request)]);
  assert.deepEqual(results[0].factory, results[1].factory);
  await service.receive(auth.token, {profile:profile.id,events:[older,event(now(), {modul_id:'motorvern',riktige:3})]});
  const saved = await store.get('students',profile.id);
  assert.deepEqual(Object.keys(saved.progress.factory).sort(), ['motorvern','prosess']);
  assert.equal(saved.progress.activities, 1);
  const stats = await service.statistics(teacher, cls, new URLSearchParams());
  assert.equal(stats.completed[0].activity, 'fabrikk-pid-v1');
  await exporter.run();
  assert.equal([...report.rows.values()].filter(row => row.includes('fabrikk-pid-v1')).length, 1);
  assert.deepEqual(await service.classChallenge(teacher, cls), {enabled:true, classes:[]});
  await service.gameControl(teacher, cls, off);
  await service.gameControl(teacher, cls, on);
  await assert.rejects(service.pidMission(auth.token, request), isStatus(409));
  await assert.rejects(service.classChallenge(teacher,'TEST-2AUTA'),isStatus(403));
});
