'use strict';

const { randomUUID } = require('node:crypto');
const { exact, initials, studentClass, UUID, rowFor, day } = require('./schema');
const { digest, freshToken, invitation, invitationKey, matchesTeacher } = require('./credentials');

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const fail = (status, message) => { throw new HttpError(status, message); };
const invalid = () => fail(400, 'Kontroller de oppgitte feltene.');
const denied = () => fail(401, 'Koden eller økten er ugyldig eller utløpt.');
const studentView = student => ({ id: student.id, initials: student.initials, className: student.className });
const progressStart = () => ({ tests: 0, activities: 0, attempts: 0, incorrect: 0, activeSeconds: 0 });
const profileValid = student => student && student.state === 'active';

function createService({ store, environment, teacherHash, now = Date.now }) {
  const teacherVersion = digest(teacherHash);
  const studentLife = 30 * day;
  const teacherLife = 8 * 60 * 60 * 1000;
  const codeLife = 7 * day;

  async function throttle(id, limit, windowMs) {
    const time = now();
    const allowed = await store.run(async tx => {
      const bucket = await tx.get('limits', id);
      const count = bucket?.until > time ? bucket.count : 0;
      if (count >= limit) return false;
      const until = bucket?.until > time ? bucket.until : time + windowMs;
      tx.put('limits', id, { count: count + 1, until, expiresAt: new Date(until) });
      return true;
    });
    if (!allowed) fail(429, 'For mange forsøk. Prøv igjen litt senere.');
  }

  function session(role, account, generation, lifetime) {
    const token = freshToken(), until = now() + lifetime;
    return { token, lifetime, value: { role, account, generation, until, expiresAt: new Date(until) } };
  }

  async function check(db, token, role) {
    if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token)) denied();
    const entry = await db.get('sessions', digest(token));
    if (!entry || entry.role !== role || entry.until <= now()) denied();
    if (role === 'teacher') {
      if (entry.generation !== teacherVersion) denied();
      return null;
    }
    const student = await db.get('students', entry.account);
    if (!profileValid(student) || student.generation !== entry.generation) denied();
    return student;
  }

  async function studentLogin(body, earlierToken) {
    if (!exact(body, ['initialer', 'klasse', 'code']) || !initials(body.initialer) || !studentClass(body.klasse)) invalid();
    if (environment === 'TEST' && (!/^TEST-/.test(body.klasse) || !/^(QX|ZX|X[A-Z])$/.test(body.initialer))) denied();
    const key = invitationKey(body.code);
    if (!key) denied();
    await throttle('student-codes', 180, 60000);
    return store.run(async tx => {
      const code = await tx.get('codes', key);
      if (!code || code.until <= now()) denied();
      const student = await tx.get('students', code.account);
      if (!student || student.codeKey !== key || !['invited', 'active'].includes(student.state)
        || student.className !== body.klasse || (student.initials && student.initials !== body.initialer)) denied();
      const logged = { ...student, initials: body.initialer, state: 'active', codeKey: null };
      const auth = session('student', student.id, student.generation, studentLife);
      tx.delete('codes', key);
      if (typeof earlierToken === 'string' && /^[A-Za-z0-9_-]{43}$/.test(earlierToken)) {
        tx.delete('sessions', digest(earlierToken));
      }
      tx.put('students', student.id, logged);
      tx.put('sessions', digest(auth.token), auth.value);
      return { auth, profile: studentView(logged) };
    });
  }

  async function teacherLogin(body, earlierToken) {
    if (!exact(body, ['key'])) invalid();
    await throttle('teacher-' + teacherVersion.slice(0, 16), 20, 600000);
    if (!matchesTeacher(body.key, teacherHash)) denied();
    const auth = session('teacher', 'administrator', teacherVersion, teacherLife);
    await store.run(tx => {
      if (typeof earlierToken === 'string' && /^[A-Za-z0-9_-]{43}$/.test(earlierToken)) {
        tx.delete('sessions', digest(earlierToken));
      }
      tx.put('sessions', digest(auth.token), auth.value);
    });
    return auth;
  }

  async function logout(token) {
    if (typeof token === 'string' && /^[A-Za-z0-9_-]{43}$/.test(token)) {
      await store.run(tx => tx.delete('sessions', digest(token)));
    }
  }

  async function createClass(token, body) {
    if (!exact(body, ['klasse']) || !studentClass(body.klasse) || (environment === 'TEST' && !/^TEST-/.test(body.klasse))) invalid();
    return store.run(async tx => {
      await check(tx, token, 'teacher');
      if (await tx.get('classes', body.klasse)) fail(409, 'Klassen finnes allerede.');
      tx.put('classes', body.klasse, { name: body.klasse });
      return { name: body.klasse };
    });
  }

  async function classes(token) {
    await check(store, token, 'teacher');
    return (await store.list('classes', { limit: 200 })).map(({ name }) => ({ name })).sort((a, b) => a.name.localeCompare(b.name));
  }

  async function students(token, className) {
    await check(store, token, 'teacher');
    if (!studentClass(className)) invalid();
    return (await store.list('students', { field: 'className', value: className, limit: 400 }))
      .map(({ id, initials, state, codeUntil, progress }) => ({ id, initials, state, codeUntil, progress }));
  }

  async function reportStatus(token) {
    await check(store, token, 'teacher');
    const [status, pending] = await Promise.all([
      store.get('exporter', 'status'), store.list('events', { field: 'state', value: 'pending', limit: 51 }),
    ]);
    return { lastSuccess: status?.lastSuccess ?? null, waiting: pending.length };
  }

  async function reportFeedback(token, body) {
    if (!exact(body, ['id', 'module', 'chapter', 'task', 'version', 'message'])
      || typeof body.id !== 'string' || !UUID.test(body.id)
      || !['maaleteknikk', 'motorvern', 'frekvens', 'prosess', 'systemer'].includes(body.module)
      || typeof body.chapter !== 'string' || !(/^k[1-9][0-9]?$/.test(body.chapter)
        || (body.module === 'motorvern' && body.chapter === 'industri'))
      || typeof body.task !== 'string' || !/^[a-z0-9:_-]{0,96}$/i.test(body.task)
      || typeof body.version !== 'string' || !/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(body.version)
      || typeof body.message !== 'string' || body.message.length > 2000 || !body.message.trim()) invalid();
    const { id, module, chapter, task, version } = body;
    const feedback = { module, chapter, task, version, message: body.message.trim() };
    return store.run(async tx => {
      await check(tx, token, 'teacher');
      const existing = await tx.get('feedback', id);
      if (existing && Object.entries(feedback).some(([key, value]) => existing[key] !== value)) {
        fail(409, 'Tilbakemeldingen er allerede registrert med et annet innhold.');
      }
      if (!existing) tx.put('feedback', id, { ...feedback, receivedAt: new Date(now()).toISOString() });
      return { id };
    });
  }

  async function issueCode(token, className, studentId) {
    if (!studentClass(className) || (studentId !== undefined && !UUID.test(studentId))) invalid();
    const code = invitation(), codeKey = invitationKey(code), codeUntil = now() + codeLife;
    const id = studentId ?? randomUUID();
    return store.run(async tx => {
      await check(tx, token, 'teacher');
      if (!await tx.get('classes', className)) fail(404, 'Klassen finnes ikke.');
      const existing = studentId ? await tx.get('students', id) : null;
      if (studentId && (!existing || existing.className !== className || existing.state === 'deleting')) fail(404, 'Profilen finnes ikke.');
      if (existing?.codeKey) tx.delete('codes', existing.codeKey);
      const student = existing ?? { id, initials: null, className, generation: 0, progress: progressStart() };
      tx.put('students', id, { ...student, state: 'invited', generation: student.generation + 1, codeKey, codeUntil });
      tx.put('codes', codeKey, { account: id, until: codeUntil, expiresAt: new Date(codeUntil) });
      return { id, code, codeUntil };
    });
  }

  async function changeStudent(token, id, action) {
    if (!UUID.test(id) || !['block', 'delete'].includes(action)) invalid();
    await store.run(async tx => {
      await check(tx, token, 'teacher');
      const student = await tx.get('students', id);
      if (!student) fail(404, 'Profilen finnes ikke.');
      if (student.state === 'deleting') return;
      if (student.codeKey) tx.delete('codes', student.codeKey);
      tx.put('students', id, { ...student, state: action === 'delete' ? 'deleting' : 'blocked',
        generation: student.generation + 1, codeKey: null, codeUntil: null });
    });
  }

  async function receive(token, body) {
    if (!exact(body, ['profile', 'events']) || !UUID.test(body.profile)
      || !Array.isArray(body.events) || body.events.length < 1 || body.events.length > 20
      || body.events.some(event => typeof event?.data?.hendelse_id !== 'string' || !UUID.test(event.data.hendelse_id))) invalid();
    const eventIds = body.events.map(event => event.data.hendelse_id);
    if (new Set(eventIds).size !== eventIds.length) invalid();
    const time = now();
    return store.run(async tx => {
      const student = await check(tx, token, 'student');
      if (student.id !== body.profile) fail(403, 'Køen tilhører en annen profil.');
      const accepted = [], duplicates = [], rejected = [], progress = { ...progressStart(), ...student.progress };
      const rateDay = Math.floor(time / day);
      let count = student.rateDay === rateDay ? student.rateCount : 0;
      for (const event of body.events) {
        const id = event.data.hendelse_id;
        const row = rowFor(event, student, environment, time);
        if (!row) { rejected.push(id); continue; }
        const hash = digest(JSON.stringify([event.table, row]));
        const previous = await tx.get('events', id);
        if (previous) {
          (previous.studentId === student.id && previous.hash === hash ? duplicates : rejected).push(id);
          continue;
        }
        if (++count > 2000) fail(429, 'Dagsgrensen for innsending er nådd. Prøv igjen senere.');
        tx.put('events', id, { studentId: student.id, table: event.table, row, hash, state: 'pending', target: null });
        accepted.push(id);
        if (event.table === 'Testresultater') {
          progress.tests++;
          if (!progress.last || progress.last.time <= event.data.tid_utc) {
            progress.last = { time: event.data.tid_utc, module: event.data.modul_id, chapter: event.data.kapittel_id,
              score: event.data.riktige / event.data.antall };
          }
        } else if (event.table === 'Feilanalyse') {
          progress.attempts++;
          progress.incorrect += 1 - event.data.riktig;
        } else if (event.data.type === 'fullfort') progress.activities++;
        else progress.activeSeconds += event.data.aktiv_sek;
      }
      if (accepted.length) tx.put('students', student.id, { ...student, progress, rateDay, rateCount: count });
      return { accepted, duplicates, rejected };
    });
  }

  return {
    studentLogin, teacherLogin, logout, createClass, classes, students, reportStatus, reportFeedback, issueCode, changeStudent, receive,
    studentSession: async token => studentView(await check(store, token, 'student')),
    teacherSession: async token => { await check(store, token, 'teacher'); return { authenticated: true }; },
  };
}

module.exports = { createService, HttpError };
