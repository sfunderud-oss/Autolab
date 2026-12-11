'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { Firestore } = require('@google-cloud/firestore');
const { documentStore } = require('../server/firestore');
const { createService } = require('../server/service');
const { event, fakeReport, teacherKey, feedbackKey } = require('./fixture');
const { teacherHash } = require('../server/credentials');
const { createExporter } = require('../server/export');
const { verifySynthetic } = require('../server/pilot-check');

test('Pilotsjekken bruker eget Firestore-navnerom og fjerner testjournalen', async () => {
  assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? '', /^127\.0\.0\.1:\d+$/);
  const database = new Firestore({ projectId: 'demo-autolab' });
  const report = fakeReport();
  try {
    await verifySynthetic({ db: database, report, spreadsheetId: 'emulator-kontroll', version: '0.12.0' });
    assert.equal(report.rows.size, 0);
    assert.equal((await database.collection('autolabPilotChecks').get()).size, 0);
    assert.equal((await database.collection('classes').where('name', '==', 'TEST-ANNEN').get()).size, 0);
  } finally { await database.terminate(); }
});

test('Firestore Emulator håndterer engangskode, idempotent eksport og fullført sletting', async () => {
  if (!/^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST ?? '')) {
    throw new Error('Testen krever en lokal FIRESTORE_EMULATOR_HOST på 127.0.0.1.');
  }
  const database = new Firestore({ projectId: 'demo-autolab' });
  try {
    const store = documentStore(database);
    let clock = Date.now();
    const now = () => clock;
    const service = createService({ store, environment: 'TEST', teacherHash: teacherHash(feedbackKey), adminHash: teacherHash(teacherKey), now });
    const report = fakeReport();
    const exporter = createExporter({ store, report, spreadsheetId: 'emulator-rapport', now });
    const { token } = await service.teacherLogin({ key: teacherKey });
    const klasse = 'TEST-' + randomBytes(3).toString('hex').toUpperCase();
    await service.createClass(token, { klasse });
    const entry = await service.issueCode(token, klasse);
    const attempts = await Promise.allSettled(Array.from({ length: 2 }, () =>
      service.studentLogin({ initialer: 'QX', klasse, code: entry.code })));
    assert.deepEqual(attempts.map(item => item.status).sort(), ['fulfilled', 'rejected']);
    const { auth, profile } = attempts.find(item => item.status === 'fulfilled').value;
    const item = event(now()), body = { profile: profile.id, events: [item] };
    const results = await Promise.all([service.receive(auth.token, body), service.receive(auth.token, body)]);
    assert.equal(results.flatMap(result => result.accepted).length, 1);
    assert.equal(results.flatMap(result => result.duplicates).length, 1);
    const [saved] = await store.list('events', { field: 'studentId', value: profile.id });
    assert.equal(saved.row[10], 2 / 3);
    const grant = await service.addStaff(token, { label: 'Syntetisk lærer', classes: [klasse] });
    const assignedTeacher = (await service.teacherLogin({ key: grant.code })).token;
    const statistics = await service.statistics(assignedTeacher, klasse, new URLSearchParams());
    assert.equal(statistics.average, 2 / 3);
    assert.equal(statistics.history.length, 1);
    await assert.rejects(service.statistics(assignedTeacher, 'TEST-ANNEN', new URLSearchParams()), { status: 403 });
    report.loseNextReply();
    await assert.rejects(exporter.run(), /Ambiguous response/);
    assert.equal(report.rows.size, 1);
    assert.deepEqual(await exporter.run(), { busy: true });
    clock += 5 * 60000 + 1000;
    assert.equal((await exporter.run()).written, 1);
    assert.equal(report.rows.size, 1);
    assert.equal((await store.get('events', item.data.hendelse_id)).state, 'exported');
    await service.changeStudent(token, profile.id, 'delete');
    await assert.rejects(service.receive(auth.token, body), { status: 401 });
    await exporter.run();
    await exporter.run();
    await exporter.run();
    assert.equal(await store.get('students', profile.id), null);
    assert.equal(await store.get('events', item.data.hendelse_id), null);
    assert.equal(report.rows.size, 0);
  } finally { await database.terminate(); }
});

test('To samtidige PID-leveranser i Firestore gir én verifisert arbeidsprøve og én rapportert aktivitet', async () => {
  assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? '', /^127\.0\.0\.1:\d+$/);
  const database = new Firestore({projectId:'demo-autolab'});
  const scope = database.collection('factoryTests').doc(randomBytes(12).toString('hex'));
  try {
    const store = documentStore(database, scope);
    const service = createService({store, environment:'TEST', teacherHash:teacherHash(feedbackKey), adminHash:teacherHash(teacherKey)});
    const admin = (await service.teacherLogin({key:teacherKey})).token;
    const klasse = 'TEST-FABRIKK';
    await service.createClass(admin,{klasse});
    for (const selection of [null,klasse]) await service.gameControl(admin,selection,{game:true,competition:false});
    const {code} = await service.issueCode(admin,klasse);
    const {auth,profile} = await service.studentLogin({klasse,initialer:'QX',code});
    const {ticket} = await service.gameSettings(auth.token);
    const settings = {mode:'pi',kp:1,ki:0.4,kd:0};
    const body = {ticket, version:'0.12.73', proof:{reason:'integral',practice:settings,transfer:settings}};
    await Promise.all([service.pidMission(auth.token,body),service.pidMission(auth.token,body)]);
    assert.equal((await store.get('students',profile.id)).progress.factory.prosess.xp,1);
    const stats = await service.statistics(admin,klasse,new URLSearchParams());
    assert.equal(stats.completed[0].count,1);
    const report = fakeReport();
    const exporter = createExporter({store,report,spreadsheetId:'syntetisk-fabrikk'});
    await exporter.run();
    assert.equal(report.rows.size,1);
    assert.equal([...report.rows.values()][0][7],'fabrikk-pid-v1');
  } finally {
    await database.recursiveDelete(scope);
    await database.terminate();
  }
});
