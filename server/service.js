'use strict';

const { randomUUID } = require('node:crypto');
const { exact, initials, studentClass, UUID, rowFor, day, MODULES } = require('./schema');
const { digest, freshToken, invitation, invitationKey, matchesTeacher, validStudentPin, studentPinHash, matchesStudentPin } = require('./credentials');
const { reportFilter, buildStatistics } = require('./statistikk');

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const fail = (status, message) => { throw new HttpError(status, message); };
const invalid = () => fail(400, 'Kontroller de oppgitte feltene.');
const denied = () => fail(401, 'Koden eller økten er ugyldig eller utløpt.');
const studentView = student => ({ id: student.id, initials: student.initials, className: student.className });
const progressStart = () => ({ tests: 0, activities: 0, attempts: 0, incorrect: 0, activeSeconds: 0 });
const profileValid = student => student && student.state === 'active';
const requireAdmin = actor => { if (actor.role !== 'admin') fail(403, 'Dette krever administratortilgang.'); };
const requireClass = (actor, name) => {
  if (actor.role !== 'admin' && !actor.classes.includes(name)) fail(403, 'Du har ikke tilgang til denne klassen.');
};

function createService({ store, environment, teacherHash, adminHash, pilotClass, schoolClasses = false, enrollmentOpen = true,
  personalLogin = environment === 'PROD', now = Date.now }) {
  const teacherVersion = digest(teacherHash);
  const adminVersion = adminHash && digest(adminHash);
  const studentLife = 30 * day;
  const teacherLife = 8 * 60 * 60 * 1000;
  const codeLife = 7 * day;
  function requireEnrollment(name) {
    if (!enrollmentOpen || (!schoolClasses && pilotClass && name !== pilotClass)) {
      fail(403, 'Sentral innsamling er ikke åpen for denne klassen.');
    }
  }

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
      if (entry.account === 'administrator' && adminVersion && entry.generation === adminVersion) {
        return { role: 'admin', account: 'administrator', classes: [] };
      }
      if (['feedback', 'administrator'].includes(entry.account) && entry.generation === teacherVersion) {
        return { role: 'feedback', account: 'feedback', classes: [] };
      }
      const member = await db.get('staff', entry.account);
      if (!member?.active || member.keyDigest !== entry.generation) denied();
      return { role: 'teacher', account: member.id, classes: member.classes };
    }
    const student = await db.get('students', entry.account);
    if (!profileValid(student) || student.generation !== entry.generation) denied();
    requireEnrollment(student.className);
    return student;
  }

  const personalView = student => personalLogin ? { ...studentView(student), progress: student.progress } : studentView(student);

  function studentSignIn(tx, logged, earlierToken) {
    const auth = session('student', logged.id, logged.generation, studentLife);
    if (typeof earlierToken === 'string' && /^[A-Za-z0-9_-]{43}$/.test(earlierToken)) tx.delete('sessions', digest(earlierToken));
    tx.put('sessions', digest(auth.token), auth.value);
    return { auth, profile: personalView(logged) };
  }

  async function loginWithPin(body, earlierToken) {
    if (!validStudentPin(body?.pin)) fail(400, 'Bruk en personlig kode på 10–80 tegn uten mellomrom først eller sist.');
    if (exact(body, ['id', 'pin']) && typeof body.id === 'string' && UUID.test(body.id)) {
      await throttle('student-codes', 120, 60000);
      const student = await store.get('students', body.id);
      if (!profileValid(student)) denied();
      requireEnrollment(student.className);
      await throttle('student-pin-' + student.id + '-' + student.generation, 8, 600000);
      if (!await matchesStudentPin(body.pin, student.pinHash)) denied();
      return store.run(async tx => {
        const latest = await tx.get('students', student.id);
        if (!profileValid(latest) || latest.generation !== student.generation || latest.pinHash !== student.pinHash) denied();
        return studentSignIn(tx, latest, earlierToken);
      });
    }
    if (!exact(body, ['invite', 'initialer', 'pin']) || !initials(body.initialer)) invalid();
    if (environment === 'TEST' && !/^(QX|ZX|X[A-Z])$/.test(body.initialer)) denied();
    const key = invitationKey(body.invite);
    if (!key) denied();
    await throttle('student-codes', 120, 60000);
    const invite = await store.get('codes', key);
    if (!invite || invite.until <= now()) denied();
    const pinHash = await studentPinHash(body.pin);
    return store.run(async tx => {
      const code = await tx.get('codes', key);
      const student = code && await tx.get('students', code.account);
      if (!student || code.until <= now() || student.codeKey !== key || student.state !== 'invited'
        || (student.initials && student.initials !== body.initialer)) denied();
      requireEnrollment(student.className);
      if (environment === 'TEST' && !student.className.startsWith('TEST-')) denied();
      const logged = { ...student, initials: body.initialer, state: 'active', codeKey: null, codeUntil: null, pinHash };
      tx.delete('codes', key);
      tx.put('students', student.id, logged);
      return studentSignIn(tx, logged, earlierToken);
    });
  }

  async function studentLogin(body, earlierToken) {
    if (personalLogin) return loginWithPin(body, earlierToken);
    if (!exact(body, ['initialer', 'klasse', 'code']) || !initials(body.initialer) || !studentClass(body.klasse)) invalid();
    if (environment === 'TEST' && (!/^TEST-/.test(body.klasse) || !/^(QX|ZX|X[A-Z])$/.test(body.initialer))) denied();
    requireEnrollment(body.klasse);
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
      tx.delete('codes', key);
      tx.put('students', student.id, logged);
      return studentSignIn(tx, logged, earlierToken);
    });
  }

  async function teacherLogin(body, earlierToken) {
    if (!exact(body, ['key']) || typeof body.key !== 'string' || body.key.length < 32 || body.key.length > 80) denied();
    await throttle('teacher-' + teacherVersion.slice(0, 16), 20, 600000);
    const keyDigest = digest(body.key);
    const owner = matchesTeacher(body.key, teacherHash) ? { account: 'feedback', generation: teacherVersion }
      : matchesTeacher(body.key, adminHash) ? { account: 'administrator', generation: adminVersion } : null;
    return store.run(async tx => {
      const grant = owner ?? await tx.get('staffKeys', keyDigest);
      if (!grant) denied();
      if (!owner) {
        const member = await tx.get('staff', grant.account);
        if (!member?.active || member.keyDigest !== keyDigest || grant.generation !== keyDigest) denied();
      }
      const auth = session('teacher', grant.account, grant.generation, teacherLife);
      if (typeof earlierToken === 'string' && /^[A-Za-z0-9_-]{43}$/.test(earlierToken)) {
        tx.delete('sessions', digest(earlierToken));
      }
      tx.put('sessions', digest(auth.token), auth.value);
      return auth;
    });
  }

  async function logout(token) {
    if (typeof token === 'string' && /^[A-Za-z0-9_-]{43}$/.test(token)) {
      await store.run(tx => tx.delete('sessions', digest(token)));
    }
  }

  async function createClass(token, body) {
    if (!exact(body, ['klasse']) || !studentClass(body.klasse) || (environment === 'TEST' && !/^TEST-/.test(body.klasse))) invalid();
    return store.run(async tx => {
      requireAdmin(await check(tx, token, 'teacher'));
      requireEnrollment(body.klasse);
      if (await tx.get('classes', body.klasse)) fail(409, 'Klassen finnes allerede.');
      tx.put('classes', body.klasse, { name: body.klasse });
      return { name: body.klasse };
    });
  }

  async function classes(token) {
    const actor = await check(store, token, 'teacher');
    const available = actor.role === 'admin' ? await store.list('classes', { limit: 200 }) : actor.classes.map(name => ({ name }));
    return available.map(({ name }) => ({ name })).sort((a, b) => a.name.localeCompare(b.name));
  }

  const switches = value => ({ game: value?.game === true, competition: value?.competition === true });

  async function gameControl(token, name, body) {
    if (name !== null && !studentClass(name)) invalid();
    if (body !== undefined && (!exact(body, ['game', 'competition'])
      || typeof body.game !== 'boolean' || typeof body.competition !== 'boolean')) invalid();
    return store.run(async tx => {
      const actor = await check(tx, token, 'teacher');
      if (name === null) requireAdmin(actor);
      else {
        requireClass(actor, name);
        if (!await tx.get('classes', name)) fail(404, 'Klassen finnes ikke.');
      }
      const id = name === null ? 'global' : 'class-' + name;
      const saved = await tx.get('gameSettings', id);
      if (body === undefined) return switches(saved);
      if (saved?.game !== body.game || saved?.competition !== body.competition) {
        tx.put('gameSettings', id, { ...body, revision: randomUUID(),
          since: saved?.game === body.game ? saved.since : now() });
      }
      return switches(body);
    });
  }

  async function effectiveGame(db, student) {
    const global = await db.get('gameSettings', 'global');
    if (!student) return { game: global?.game === true, competition: false };
    const local = await db.get('gameSettings', 'class-' + student.className);
    const game = global?.game === true && local?.game === true;
    return { game, competition: game && global.competition && local.competition,
      ...(game && { ticket: digest([student.id, student.generation, global.revision, local.revision].join('/')),
        since: Math.max(global.since, local.since) }) };
  }

  async function gameSettings(token) {
    const settings = await effectiveGame(store, token ? await check(store, token, 'student') : null);
    const { since, ...visible } = settings;
    return visible;
  }

  async function classChallenge(token, name) {
    if (!studentClass(name)) invalid();
    requireClass(await check(store, token, 'teacher'), name);
    if (!(await effectiveGame(store, {className: name})).competition) return { enabled:false, classes: [] };
    const enabled = await store.list('gameSettings', { field: 'competition', value: true, limit: 201 });
    if (enabled.length > 200) fail(422, 'For mange klasser i utfordringen.');
    const classes = [];
    for (const row of enabled) {
      if (!row.game || !row.id.startsWith('class-')) continue;
      const className = row.id.slice(6);
      const roster = await store.list('students', {field:'className', value:className, limit:401});
      const active = roster.filter(profileValid);
      if (active.length < 10 || roster.length > 400) continue;
      const milestones = Object.keys(MODULES).filter(module => {
        const count = active.filter(s => s.progress?.factory?.[module]).length;
        return count >= active.length / 2;
      });
      classes.push({name:className, milestones});
    }
    return { enabled:true, classes: classes.sort((a,b) => a.name.localeCompare(b.name, 'nb')) };
  }

  function award(progress, module, time) {
    progress.factory = { ...progress.factory, [module]: { level: 1, xp: 1, time } };
  }

  async function pidMission(token, body) {
    if (!exact(body, ['ticket', 'proof', 'version']) || typeof body.ticket !== 'string'
      || typeof body.version !== 'string' || !/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(body.version)) invalid();
    return store.run(async tx => {
      const student = await check(tx, token, 'student');
      const settings = await effectiveGame(tx, student);
      if (!settings.game || settings.ticket !== body.ticket) fail(409, 'Spillinnstillingen er endret. Åpne oppdraget på nytt.');
      const progress = { ...student.progress };
      if (!require('../pid-ordre').check(body.proof)) invalid();
      if (progress.factory?.prosess) return { factory: progress.factory };
      const time = now(), stamp = new Date(time).toISOString(), id = randomUUID();
      award(progress, 'prosess', stamp);
      progress.activities++;
      const event = { table: 'Aktivitet', data: { hendelse_id: id, tid_utc: stamp, modul_id: 'prosess',
        kapittel_id: 'k3', aktivitet_id: 'fabrikk-pid-v1', type: 'fullfort', aktiv_sek: 0, appversjon: body.version } };
      const row = rowFor(event, student, environment, time);
      tx.put('events', id, { studentId: student.id, table: event.table, row, hash: digest(JSON.stringify([event.table, row])),
        state: 'pending', target: null });
      tx.put('students', student.id, { ...student, progress });
      return { factory: progress.factory };
    });
  }

  async function students(token, className) {
    if (!studentClass(className)) invalid();
    requireClass(await check(store, token, 'teacher'), className);
    return (await store.list('students', { field: 'className', value: className, limit: 400 }))
      .map(({ id, initials, state, codeUntil, progress }) => ({ id, initials, state, codeUntil, progress }));
  }

  async function statistics(token, className, parameters) {
    if (!studentClass(className)) invalid();
    const actor = await check(store, token, 'teacher');
    requireClass(actor, className);
    const filter = reportFilter(parameters, now());
    if (!filter) invalid();
    const roster = filter.student ? [await store.get('students', filter.student)]
      : await store.list('students', { field: 'className', value: className, limit: 401 });
    if (roster.length > 400) fail(422, 'Velg én elev for å vise statistikk i denne klassen.');
    const members = roster.filter(row => row?.className === className && row.initials && row.state !== 'deleting');
    if (filter.student && !members.length) fail(404, 'Profilen finnes ikke i denne klassen.');
    const result = await buildStatistics(store, members, filter);
    if (!result) fail(422, 'Det er for mange hendelser til å vise denne oversikten. Velg én elev.');
    return result;
  }

  async function reportStatus(token) {
    requireAdmin(await check(store, token, 'teacher'));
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
      const actor = await check(tx, token, 'teacher');
      const existing = await tx.get('feedback', id);
      if (existing && ((existing.author ?? 'feedback') !== actor.account
        || Object.entries(feedback).some(([key, value]) => existing[key] !== value))) {
        fail(409, 'Tilbakemeldingen er allerede registrert med et annet innhold.');
      }
      if (!existing) tx.put('feedback', id, { ...feedback, author: actor.account, receivedAt: new Date(now()).toISOString() });
      return { id };
    });
  }

  async function feedbackItems(token) {
    const actor = await check(store, token, 'teacher');
    if (actor.role === 'feedback') fail(403, 'Bruk en personlig lærerkode for å se innsendte tilbakemeldinger.');
    const scope = actor.role === 'admin' ? { order: 'receivedAt' } : { field: 'author', value: actor.account };
    const items = await store.list('feedback', { ...scope, limit: 100 });
    return items.sort((a, b) => b.receivedAt.localeCompare(a.receivedAt)).map(({ id, module, chapter, task, version, message, receivedAt }) =>
      ({ id, module, chapter, task, version, message, receivedAt }));
  }

  async function staff(token) {
    requireAdmin(await check(store, token, 'teacher'));
    return (await store.list('staff', { limit: 200 })).filter(entry => entry.active)
      .map(({ id, label, classes }) => ({ id, label, classes }));
  }

  async function addStaff(token, body) {
    if (!exact(body, ['label', 'classes']) || typeof body.label !== 'string' || !body.label.trim()
      || body.label.length > 80 || !Array.isArray(body.classes) || !body.classes.length || body.classes.length > 20
      || !body.classes.every(studentClass) || new Set(body.classes).size !== body.classes.length) invalid();
    const id = randomUUID(), code = freshToken(), keyDigest = digest(code);
    return store.run(async tx => {
      requireAdmin(await check(tx, token, 'teacher'));
      for (const name of body.classes) {
        if (!await tx.get('classes', name)) fail(404, 'En av klassene finnes ikke.');
      }
      const member = { id, label: body.label.trim(), classes: body.classes };
      tx.put('staff', id, { ...member, keyDigest, active: true });
      tx.put('staffKeys', keyDigest, { account: id, generation: keyDigest });
      return { ...member, code };
    });
  }

  async function revokeStaff(token, id) {
    if (!UUID.test(id)) invalid();
    return store.run(async tx => {
      requireAdmin(await check(tx, token, 'teacher'));
      const member = await tx.get('staff', id);
      if (!member) fail(404, 'Lærertilgangen finnes ikke.');
      tx.delete('staffKeys', member.keyDigest);
      tx.put('staff', id, { ...member, active: false });
      return { ok: true };
    });
  }

  async function issueCode(token, className, studentId) {
    if (!studentClass(className) || (studentId !== undefined && !UUID.test(studentId))) invalid();
    const code = invitation(), codeKey = invitationKey(code), codeUntil = now() + codeLife;
    const id = studentId ?? randomUUID();
    return store.run(async tx => {
      requireClass(await check(tx, token, 'teacher'), className);
      requireEnrollment(className);
      if (!await tx.get('classes', className)) fail(404, 'Klassen finnes ikke.');
      const existing = studentId ? await tx.get('students', id) : null;
      if (studentId && (!existing || existing.className !== className || existing.state === 'deleting')) fail(404, 'Profilen finnes ikke.');
      if (existing?.codeKey) tx.delete('codes', existing.codeKey);
      const student = existing ?? { id, initials: null, className, generation: 0, progress: progressStart() };
      tx.put('students', id, { ...student, ...(personalLogin && { pinHash: null }), state: 'invited', generation: student.generation + 1, codeKey, codeUntil });
      tx.put('codes', codeKey, { account: id, until: codeUntil, expiresAt: new Date(codeUntil) });
      return { id, code, codeUntil };
    });
  }

  async function changeStudent(token, id, action) {
    if (!UUID.test(id) || !['block', 'delete'].includes(action)) invalid();
    await store.run(async tx => {
      const actor = await check(tx, token, 'teacher');
      if (action === 'delete') requireAdmin(actor);
      if (actor.role === 'feedback') fail(403, 'Bruk en personlig lærerkode for klasseadministrasjon.');
      const student = await tx.get('students', id);
      if (!student || (actor.role !== 'admin' && !actor.classes.includes(student.className))) fail(404, 'Profilen finnes ikke.');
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
      let game;
      for (const event of body.events) {
        const id = event.data.hendelse_id;
        const row = rowFor(event, student, environment, time);
        if (!row || event.data.aktivitet_id?.startsWith('fabrikk-')) { rejected.push(id); continue; }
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
          const d = event.data;
          if (d.modul_id !== 'prosess' && d.kapittel_id === 'k1' && d.riktige / d.antall >= 0.8 && !progress.factory?.[d.modul_id]) {
            game ??= await effectiveGame(tx, student);
            if (game.game && Date.parse(d.tid_utc) >= game.since && Date.parse(d.tid_utc) <= time) award(progress, d.modul_id, d.tid_utc);
          }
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
    gameControl, gameSettings, pidMission, classChallenge, studentLogin, teacherLogin, logout, createClass, classes, students, statistics, reportStatus, reportFeedback,
    feedbackItems, staff, addStaff, revokeStaff, issueCode, changeStudent, receive,
    studentSession: async token => personalView(await check(store, token, 'student')),
    teacherSession: async token => {
      const { role } = await check(store, token, 'teacher');
      return { authenticated: true, role };
    },
  };
}

module.exports = { createService, HttpError };
