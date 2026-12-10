'use strict';

const { randomBytes, randomUUID } = require('node:crypto');
const { setTimeout: pause } = require('node:timers/promises');

const base = '/Autolab/';
const api = base + 'api/';
const requireThat = (condition, message) => { if (!condition) throw new Error(message); };

async function verifyCloud({ origin, sheetId, key, runToken, fetchImpl = fetch, waitMs = 7 * 60000, pollMs = 5000, sent = () => {} }) {
  const url = new URL(origin);
  requireThat(url.protocol === 'https:' && origin === url.origin, 'Oppgi eksakt HTTPS-origin for lærerens TEST-tjeneste.');
  requireThat(/^[A-Za-z0-9_-]{25,100}$/.test(sheetId), 'Oppgi ID-en for det separate TEST-arket.');
  requireThat(typeof key === 'string' && /^[A-Za-z0-9_-]{43}$/.test(key), 'Les den genererte TEST-administratorkoden fra standard inn.');
  const request = (path, options = {}) => fetchImpl(origin + path, {
    ...options, redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(12000),
    headers: { ...options.headers, ...(runToken && { 'X-Serverless-Authorization': 'Bearer ' + runToken }) },
  });
  const config = await request(base + 'data-config.js');
  const match = /^const AutoLabDataConfig = Object\.freeze\((\{[^\n]+\})\);\s*$/.exec(await config.text());
  const settings = config.ok && match && JSON.parse(match[1]);
  requireThat(settings?.mode === 'central' && settings.environment === 'TEST' && settings.api === api
    && /^\d+\.\d+\.\d+$/.test(settings.appVersion), 'Avbrøt før innlogging. Dette er ikke en kompatibel sentral TEST-tjeneste.');

  const cookies = {};
  async function call(path, status, { role, body } = {}) {
    const headers = { Origin: origin };
    if (cookies[role]) headers.Cookie = cookies[role];
    if (body) headers['Content-Type'] = 'application/json';
    const response = await request(api + path, {
      headers, method: body ? 'POST' : 'GET', ...(body && { body: JSON.stringify(body) }),
    });
    requireThat(response.status === status, 'Uventet HTTP-status fra ' + path.split('/').slice(0, 2).join('/') + '.');
    if ([200, 201].includes(status)) {
      let data;
      try { data = await response.json(); }
      catch { throw new Error('Tjenesten svarte med ugyldig JSON.'); }
      return { response, data };
    }
    return null;
  }
  function session(role, response) {
    const header = response.headers.get('set-cookie') ?? '';
    const prefix = '__Host-autolab-' + role;
    requireThat(header.startsWith(prefix + '=') && /; Secure(?:;|$)/i.test(header) && /; HttpOnly(?:;|$)/i.test(header)
      && /; SameSite=Strict(?:;|$)/i.test(header) && /; Path=\/(?:;|$)/i.test(header),
    'Innloggingen ga ikke den forventede sikre økten.');
    cookies[role] = header.split(';')[0];
  }

  const teacher = await call('teacher/login', 200, { body: { key } });
  session('teacher', teacher.response);
  try {
    requireThat(teacher.data.environment === 'TEST' && teacher.data.role === 'admin'
      && teacher.data.sheetUrl === 'https://docs.google.com/spreadsheets/d/' + sheetId + '/edit',
    'Avbrøt før opprettelse av testprofiler. Tjenesten peker til et annet ark.');

    const baseline = (await call('teacher/export', 200, { role: 'teacher' })).data;
    const klasse = 'TEST-K-' + randomBytes(3).toString('hex').toUpperCase();
    await call('teacher/classes', 201, { role: 'teacher', body: { klasse } });
    const invite = (await call('teacher/classes/' + klasse + '/codes', 201, { role: 'teacher', body: {} })).data;
    const login = { initialer: 'QX', klasse, code: invite.code };
    const student = await call('student/login', 200, { body: login });
    session('student', student.response);
    await call('student/login', 401, { body: login });
    await call('teacher/classes', 401, { role: 'student' });
    requireThat(student.data.id === invite.id && student.data.className === klasse, 'Elevøkten peker til feil klasse eller profil.');

    const common = { tid_utc: new Date().toISOString(), modul_id: 'prosess', kapittel_id: 'k1', appversjon: settings.appVersion };
    const events = [
      ['Testresultater', { nivaa: 'grunnniva', riktige: 2, antall: 3 }],
      ['Aktivitet', { aktivitet_id: 'maaling-oving', type: 'fullfort', aktiv_sek: 0 }],
      ['Feilanalyse', { oppgave_id: 'smoke:oppgave', begrep_id: 'smoke:begrep', riktig: 0 }],
    ].map(([table, fields]) => ({ table, data: { ...common, hendelse_id: randomUUID(), ...fields } }));
    const body = { profile: student.data.id, events };
    const ids = events.map(event => event.data.hendelse_id);
    const sameIds = list => Array.isArray(list) && list.length === ids.length && ids.every(id => list.includes(id));
    requireThat(sameIds((await call('events', 200, { role: 'student', body })).data.accepted), 'Mottaket kvitterte ikke for alle tre hendelsene.');
    requireThat(sameIds((await call('events', 200, { role: 'student', body })).data.duplicates), 'Omlevering ga ikke duplikatkvittering.');
    const roster = (await call('teacher/classes/' + klasse + '/students', 200, { role: 'teacher' })).data;
    const progress = roster.find(profile => profile.id === student.data.id)?.progress;
    requireThat(progress?.tests === 1 && progress.attempts === 1 && progress.activities === 1 && progress.incorrect === 1,
      'Lærerens progresjon stemmer ikke med de syntetiske hendelsene.');
    const statistics = (await call('teacher/classes/' + klasse + '/statistics?student=' + student.data.id, 200,
      { role: 'teacher' })).data;
    requireThat(statistics.tests === 1 && statistics.average === 2 / 3 && statistics.errors[0]?.incorrect === 1,
      'Lærerpanelets statistikk stemmer ikke med de syntetiske hendelsene.');

    await call('teacher/students/' + student.data.id + '/block', 200, { role: 'teacher', body: {} });
    await call('student/session', 401, { role: 'student' });
    const result = { klasse, events: events.map(event => ({ table: event.table, id: event.data.hendelse_id })) };
    await sent(result);

    const deadline = Date.now() + waitMs;

    while (Date.now() < deadline) {
      const state = (await call('teacher/export', 200, { role: 'teacher' })).data;
      if (state.waiting === 0 && state.lastSuccess > (baseline.lastSuccess ?? 0)) return result;
      await pause(pollMs);
    }
    throw new Error('Tidsgrensen gikk ut før køen var tom. Kjør Scheduler-jobben og se etter ID-ene i TEST-arket.');
  } finally {
    await call('teacher/logout', 200, { role: 'teacher', body: {} }).catch(() => {});
  }
}

if (require.main === module) {
  (async () => {
    let key = '';
    for await (const chunk of process.stdin.setEncoding('utf8')) {
      key += chunk;
      requireThat(key.length <= 80, 'Administratorkoden på standard inn er for lang.');
    }
    const [origin, sheetId] = process.argv.slice(2);
    await verifyCloud({ origin, sheetId, key: key.trim(), runToken: process.env.AUTOLAB_TEST_RUN_TOKEN, sent({ klasse, events }) {
      process.stdout.write('Innsending, duplikatvern og sperring bestod i ' + klasse + '.\n');
      for (const event of events) process.stdout.write(event.table + ' · ' + event.id + '\n');
      process.stdout.write('Venter på planlagt arkeksport.\n');
    } });
    process.stdout.write('Tjenesten melder tom eksportkø. Bekreft de tre ID-ene i TEST-arket.\n');
  })().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { verifyCloud };
