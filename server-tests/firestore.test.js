'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { Firestore } = require('@google-cloud/firestore');
const { documentStore } = require('../server/firestore');
const { createService } = require('../server/service');
const { event, teacherKey } = require('./fixture');
const { teacherHash } = require('../server/credentials');

test('Firestore Emulator lagrer engangskode, økt og resultat idempotent i transaksjoner', async () => {
  if (!/^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST ?? '')) {
    throw new Error('Testen krever en lokal FIRESTORE_EMULATOR_HOST på 127.0.0.1.');
  }
  const database = new Firestore({ projectId: 'demo-autolab' });
  try {
    const store = documentStore(database);
    const service = createService({ store, environment: 'TEST', teacherHash: teacherHash(teacherKey) });
    const { token } = await service.teacherLogin({ key: teacherKey });
    const klasse = 'TEST-' + randomBytes(3).toString('hex').toUpperCase();
    await service.createClass(token, { klasse });
    const entry = await service.issueCode(token, klasse);
    const attempts = await Promise.allSettled(Array.from({ length: 2 }, () =>
      service.studentLogin({ initialer: 'QX', klasse, code: entry.code })));
    assert.deepEqual(attempts.map(item => item.status).sort(), ['fulfilled', 'rejected']);
    const { auth, profile } = attempts.find(item => item.status === 'fulfilled').value;
    const item = event(Date.now()), body = { profile: profile.id, events: [item] };
    const results = await Promise.all([service.receive(auth.token, body), service.receive(auth.token, body)]);
    assert.equal(results.flatMap(result => result.accepted).length, 1);
    assert.equal(results.flatMap(result => result.duplicates).length, 1);
    const [saved] = await store.list('events', { field: 'studentId', value: profile.id });
    assert.equal(saved.row[10], 2 / 3);
    await service.changeStudent(token, profile.id, 'block');
    await assert.rejects(service.receive(auth.token, body), { status: 401 });
  } finally { await database.terminate(); }
});
