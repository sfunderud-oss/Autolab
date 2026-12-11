'use strict';

const assert = require('node:assert/strict');
const { createHash, randomBytes, randomUUID } = require('node:crypto');
const { Firestore } = require('@google-cloud/firestore');
const { freshToken, teacherHash } = require('./credentials');
const { createExporter } = require('./export');
const { documentStore } = require('./firestore');
const { reportClient, sheetsReport } = require('./report');
const { createService } = require('./service');
const { createUsage } = require('./usage');

let stage = 'konfigurasjon';
async function check(env) {
  const projectId = 'autolab-517021', databaseId = 'autolab';
  const reporter = 'autolab-pilot-sheets@' + projectId + '.iam.gserviceaccount.com';
  const { AUTOLAB_SHEET_ID: live, AUTOLAB_CHECK_SHEET_ID: synthetic, AUTOLAB_VERSION: version } = env;
  for (const id of [live, synthetic]) assert.match(id ?? '', /^[A-Za-z0-9_-]{25,100}$/);
  assert.notEqual(synthetic, live);
  assert.match(version ?? '', /^\d{1,4}\.\d{1,4}\.\d{1,4}$/);
  assert.ok(!env.FIRESTORE_EMULATOR_HOST && !env.GOOGLE_APPLICATION_CREDENTIALS);

  stage = 'tilgang og kolonneoverskrifter i regneark';
  const client = await reportClient(reporter);
  const report = sheetsReport({ client, spreadsheetId: synthetic });
  await Promise.all([report.inspect(false), sheetsReport({ client, spreadsheetId: live }).inspect(false)]);

  const db = new Firestore({ projectId, databaseId });
  try { await verifySynthetic({ db, report, spreadsheetId: synthetic, version }); }
  finally { await db.terminate(); }
}

async function verifySynthetic(config) {
  const { db, spreadsheetId } = config;
  const control = db.collection('autolabPilotLocks').doc(createHash('sha256').update(spreadsheetId).digest('hex'));
  const runId = randomUUID();
  stage = 'lås for det syntetiske kontrollarket';
  await db.runTransaction(async tx => {
    const lock = (await tx.get(control)).data();
    if (lock?.until > Date.now()) throw new Error('En annen kontroll bruker arket.');
    tx.set(control, { runId, until: Date.now() + 300000 });
  });
  try { await checkRecords(config, runId); }
  finally {
    await db.runTransaction(async tx => {
      if ((await tx.get(control)).data()?.runId === runId) tx.delete(control);
    });
  }
}

async function checkRecords({ db, report, spreadsheetId, version }, runId) {
  stage = 'Firestore, innlogging og klassetilgang';
  const scope = db.collection('autolabPilotChecks').doc(runId);
  await scope.create({ synthetic: true });
  const store = documentStore(db, scope);
  const adminKey = freshToken(), colleagueKey = freshToken();
  const service = createService({ store, environment: 'TEST', personalLogin: true, pilotClass: 'TEST-2AUTB', schoolClasses: true,
    adminHash: teacherHash(adminKey), teacherHash: teacherHash(colleagueKey) });
  const exporter = createExporter({ store, report, spreadsheetId });
  const admin = (await service.teacherLogin({ key: adminKey })).token;
  const colleague = (await service.teacherLogin({ key: colleagueKey })).token;
  const klasse = 'TEST-' + randomBytes(4).toString('hex').toUpperCase();
  const other = 'TEST-ANNEN';
  await service.createClass(admin, { klasse });
  await service.createClass(admin, { klasse: other });
  const teacher = await service.addStaff(admin, { label: 'Syntetisk lærer', classes: [klasse] });
  const assigned = (await service.teacherLogin({ key: teacher.code })).token;
  await assert.rejects(service.statistics(assigned, other, new URLSearchParams()), { status: 403 });
  await assert.rejects(service.statistics(colleague, klasse, new URLSearchParams()), { status: 403 });
  const { code } = await service.issueCode(assigned, klasse);
  const pin = freshToken();
  const enrollment = { initialer: 'QX', invite: code, pin };
  const { profile } = await service.studentLogin(enrollment);
  await assert.rejects(service.studentLogin(enrollment), { status: 401 });
  const { auth } = await service.studentLogin({ id: profile.id, pin });

  stage = 'progresjon, feilanalyse og duplikatvern';
  const base = { tid_utc: new Date().toISOString(), modul_id: 'systemer', kapittel_id: 'k9', appversjon: version };
  const items = [
    { table: 'Testresultater', data: { nivaa: 'grunnniva', riktige: 2, antall: 4 } },
    { table: 'Aktivitet', data: { aktivitet_id: 'arbeidstid', type: 'aktiv_tid', aktiv_sek: 12 } },
    { table: 'Feilanalyse', data: { oppgave_id: 'syntetisk', begrep_id: 'protokoll', riktig: 0 } },
  ].map(({ table, data }) => ({ table, data: { ...base, ...data, hendelse_id: randomUUID() } }));
  const ids = items.map(item => item.data.hendelse_id);
  const body = { profile: profile.id, events: items };
  assert.deepEqual((await service.receive(auth.token, body)).accepted, ids);
  assert.deepEqual((await service.receive(auth.token, body)).duplicates, ids);
  const stats = await service.statistics(assigned, klasse, new URLSearchParams({ student: profile.id, module: 'systemer' }));
  assert.equal(stats.average, 0.5);
  assert.equal(stats.history.length, 1);
  assert.equal(stats.activeSeconds, 12);
  assert.equal(stats.errors[0]?.concept, 'protokoll');

  stage = 'samlet bruk uten elevjournal';
  const usage = createUsage(store);
  await usage.record({ module: 'systemer', metric: 'visits' });
  await usage.record({ module: 'systemer', metric: 'tests' });
  const [{ week, ...counts }] = await usage.summary();
  assert.match(week, /^\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual(counts, { module: 'systemer', visits: 1, tests: 1, activities: 0 });

  stage = 'eksport og sletting i det syntetiske arket';
  assert.equal((await exporter.run()).written, 3);
  const entries = await Promise.all(ids.map(async id => ({ id, ...await store.get('events', id) })));
  assert.deepEqual(await report.publishedRows(entries), entries.map(entry => entry.row));
  assert.equal((await exporter.run()).written, 0);
  await service.changeStudent(admin, profile.id, 'delete');
  await assert.rejects(service.receive(auth.token, body), { status: 401 });
  for (let attempt = 0; attempt < 3; attempt++) await exporter.run();
  assert.equal(await store.get('students', profile.id), null);
  assert.deepEqual(await report.publishedRows(entries), [[], [], []]);
  assert.deepEqual(await Promise.all(ids.map(id => store.get('events', id))), [null, null, null]);
  await db.recursiveDelete(scope);
}

if (require.main === module) {
  check(process.env).then(() => console.log('Syntetisk kontroll bestått. Testprofiler og rapportlinjer er fjernet.')).catch(error => {
    console.error('Syntetisk kontroll feilet ved ' + stage + '. Feilkode: ' + (error.status ?? error.code ?? 'ukjent'));
    process.exitCode = 1;
  });
}
module.exports = { verifySynthetic };
