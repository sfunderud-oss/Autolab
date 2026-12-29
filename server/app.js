'use strict';

const { createHash } = require('node:crypto');
const { readFile } = require('node:fs/promises');
const { join, extname } = require('node:path');
const { HttpError } = require('./service');
const { exact } = require('./schema');

const base = '/Autolab/';
const api = base + 'api/';
const courses = new Set(['maaleteknikk.html', 'motorvern.html', 'frekvens.html', 'prosess.html', 'systemer.html']);
const publicationFiles = new Set(['tilbakemelding.html', 'publisering.js', 'progresjon.html', 'progresjon.js']);
const reviewRoutes = new Set(['teacher/session', 'teacher/login', 'teacher/logout', 'teacher/feedback']);
const files = new Set([
  'fabrikk.js', 'skift.js', 'tappescene.js', 'rampe.js', 'band.js', 'tappeverk.js', 'tappeverk.css', 'fabrikk.css', 'fabrikk-start.js', 'fabrikk.webp', 'oppdrag.js', 'pid-ordre.js',
  'index.html', 'maaleteknikk.html', 'motorvern.html', 'frekvens.html', 'prosess.html',
  'learn.css', 'feedback.css', 'learn-ui.js', 'learn-questions.js', 'learn-quiz.js', 'learn-store.js', 'learn-lesson.js',
  'profile.js', 'profile.css', 'telemetry.js', 'frekvens.css', 'frekvens.js', 'frekvens-data.js', 'frekvens-modell.js',
  'mx2-panel.js', 'drive-extra.js', 'drive-lab.js', 'prosess-data.js', 'prosess-modell.js', 'laerer.html', 'laerer.js', 'laerer.css',
  'systemer.html', 'systemer.css', 'systemer.js', 'systemer-data.js', 'systemer-bank.js', 'systemer-modell.js',
]);
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp' };

function cookies(request) {
  return new Map((request.headers.cookie ?? '').split(';').flatMap(entry => {
    const index = entry.indexOf('=');
    return index < 0 ? [] : [[entry.slice(0, index).trim(), entry.slice(index + 1).trim()]];
  }));
}

async function jsonBody(request) {
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') throw new HttpError(415, 'Forventer JSON.');
  if (Number(request.headers['content-length']) > 20000) throw new HttpError(413, 'Forespørselen er for stor.');
  let size = 0;
  const chunks = [];
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > 20000) throw new HttpError(413, 'Forespørselen er for stor.');
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks)); }
  catch { throw new HttpError(400, 'Forespørselen kan ikke leses.'); }
}

function createApp({ service, usage, exporter, authorizeExport, origin, environment, sheetUrl, appVersion = '0.11.0', appUpdated,
  publication, personalLogin = environment === 'PROD' }) {
  const secure = origin.startsWith('https://');
  const cookieName = role => (secure ? '__Host-' : '') + 'autolab-' + role;
  const cache = new Map();
  const root = join(__dirname, '..');
  const visibleVersion = publication?.version ?? appVersion;
  const update = publication?.date ?? appUpdated;

  async function teacherView(token) {
    const session = await service.teacherSession(token);
    return { ...session, statistics: !publication && session.role !== 'feedback', environment,
      ...(!publication && usage && session.role === 'admin' && { usage: true }),
      ...(session.role === 'admin' && !publication && sheetUrl ? { sheetUrl } : {}) };
  }

  function setCookie(response, role, token = '', life = 0) {
    const path = secure ? '/' : (role === 'teacher' && !publication ? api + 'teacher' : base);
    response.setHeader('Set-Cookie', cookieName(role) + '=' + token + '; Path=' + path
      + '; Max-Age=' + Math.floor(life / 1000) + '; HttpOnly; SameSite=Strict' + (secure ? '; Secure' : ''));
  }

  async function file(name) {
    if (!cache.has(name)) {
      let body = await readFile(join(root, name), name.endsWith('.webp') ? undefined : 'utf8');
      if (name.endsWith('.html')) {
        body = body.replace('</body>', '<footer id="autolab-release" style="padding:1rem;text-align:center">AutoLab ' + visibleVersion
          + (update ? ' · Oppdatert <time datetime="' + update + '">' + update.split('-').reverse().join('.') + '</time>' : '')
          + (courses.has(name) ? ' · <a id="fagmelding" href="laerer.html#tilbakemelding">Gi faglig tilbakemelding</a>' : '')
          + (name === 'index.html' ? ' · <a href="progresjon.html">Flytt lokal progresjon</a>' : '')
          + '</footer>' + (name === 'index.html' || courses.has(name) ? '<script src="./publisering.js"></script>' : '') + '</body>');
      }
      const scripts = name.endsWith('.html')
        ? [...body.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].filter(item => item[1].trim())
          .map(item => "'sha256-" + createHash('sha256').update(item[1]).digest('base64') + "'")
        : [];
      cache.set(name, { body, scripts });
    }
    return cache.get(name);
  }

  return async function app(request, response) {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('X-Frame-Options', 'DENY');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('Cache-Control', 'no-store');
    if (secure) response.setHeader('Strict-Transport-Security', 'max-age=31536000');
    const reply = (status, value) => response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }).end(JSON.stringify(value));
    try {
      const url = new URL(request.url, origin);
      const path = url.pathname;
      const cookieJar = cookies(request);
      const teacher = cookieJar.get(cookieName('teacher'));
      if (request.method === 'GET' && (path === '/' || path === '/Autolab')) {
        return response.writeHead(302, { Location: base }).end();
      }
      if (!path.startsWith(api)) {
        if (!['GET', 'HEAD'].includes(request.method)) return reply(405, { error: 'Metoden er ikke støttet.' });
        const name = path === base ? 'index.html' : path.startsWith(base) ? path.slice(base.length) : '';
        if (name === 'data-config.js') {
          const config = publication
            ? { mode: 'local', api, endpoint: '', appVersion: visibleVersion, teacherPanel: true }
            : { mode: 'central', api, appVersion, environment, teacherPanel: true, personalLogin, ...(usage && { usage: true }) };
          return response.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' })
            .end(request.method === 'HEAD' ? '' : 'const AutoLabDataConfig = Object.freeze(' + JSON.stringify(config) + ');');
        }
        if (name === 'tilbakemelding.html') {
          return response.writeHead(302, { Location: base + 'laerer.html' + url.search }).end();
        }
        if (!files.has(name) && !publicationFiles.has(name)) {
          return reply(404, { error: 'Siden finnes ikke.' });
        }
        if (publication?.teachersOnly && (name === 'index.html' || courses.has(name))) {
          try { await service.teacherSession(teacher); }
          catch (error) {
            if (error instanceof HttpError && error.status === 401) {
              const signIn = base + 'laerer.html';
              return response.writeHead(302, { Location: courses.has(name) ? signIn + '?fortsett=' + name : signIn }).end();
            }
            throw error;
          }
        }
        const { body, scripts } = await file(name);
        if (name.endsWith('.html')) response.setHeader('Content-Security-Policy',
          "default-src 'self'; script-src 'self' " + scripts.join(' ')
          + "; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
        return response.writeHead(200, { 'Content-Type': mime[extname(name)] + (name.endsWith('.webp') ? '' : '; charset=utf-8') })
          .end(request.method === 'HEAD' ? '' : body);
      }

      const route = path.slice(api.length);
      if (publication && !reviewRoutes.has(route)) return reply(404, { error: 'Ingen slik tjeneste.' });
      if (request.method === 'POST' && route === 'export') {
        if (!await authorizeExport(request.headers.authorization)) throw new HttpError(403, 'Eksport krever tjenestetilgang.');
        return reply(200, await exporter.run());
      }
      if (request.method === 'POST' && request.headers.origin !== origin) throw new HttpError(403, 'Ugyldig opphav.');
      if (!['GET', 'POST'].includes(request.method)) return reply(405, { error: 'Metoden er ikke støttet.' });
      const student = cookieJar.get(cookieName('student'));
      const [area, group, id, action, extra] = route.split('/');

      if (request.method === 'GET') {
        if (route === 'game/settings') return reply(200, await service.gameSettings(student));
        if (area === 'teacher' && group === 'classes' && id && action === 'challenge' && extra === undefined) {
          return reply(200, await service.classChallenge(teacher, decodeURIComponent(id)));
        }
        if (route === 'teacher/game') return reply(200, await service.gameControl(teacher, null));
        if (area === 'teacher' && group === 'classes' && id && action === 'game' && extra === undefined) {
          return reply(200, await service.gameControl(teacher, decodeURIComponent(id)));
        }
        if (route === 'student/session') return reply(200, await service.studentSession(student));
        if (route === 'teacher/session') return reply(200, await teacherView(teacher));
        if (route === 'teacher/feedback') return reply(200, await service.feedbackItems(teacher));
        if (route === 'teacher/classes') return reply(200, await service.classes(teacher));
        if (route === 'teacher/export') return reply(200, await service.reportStatus(teacher));
        if (usage && route === 'teacher/usage') {
          const { role } = await service.teacherSession(teacher);
          if (role !== 'admin') throw new HttpError(403, 'Bruksoversikten krever administratortilgang.');
          return reply(200, await usage.summary());
        }
        if (route === 'teacher/staff') return reply(200, await service.staff(teacher));
        if (area === 'teacher' && group === 'classes' && id && action === 'students' && extra === undefined) {
          return reply(200, await service.students(teacher, decodeURIComponent(id)));
        }
        if (area === 'teacher' && group === 'classes' && id && action === 'statistics' && extra === undefined) {
          return reply(200, await service.statistics(teacher, decodeURIComponent(id), url.searchParams));
        }
        return reply(404, { error: 'Ingen slik tjeneste.' });
      }

      const body = await jsonBody(request);
      if (usage && route === 'usage') {
        await usage.record(body);
        return response.writeHead(204).end();
      }
      if (route === 'game/pid') return reply(200, await service.pidMission(student, body));
      if (route === 'teacher/game') return reply(200, await service.gameControl(teacher, null, body));
      if (area === 'teacher' && group === 'classes' && id && action === 'game' && extra === undefined) {
        return reply(200, await service.gameControl(teacher, decodeURIComponent(id), body));
      }
      if (route === 'student/login') {
        const { auth, profile } = await service.studentLogin(body, student);
        setCookie(response, 'student', auth.token, auth.lifetime);
        return reply(200, profile);
      }
      if (route === 'teacher/login') {
        const auth = await service.teacherLogin(body, teacher);
        const session = await teacherView(auth.token);
        setCookie(response, 'teacher', auth.token, auth.lifetime);
        return reply(200, session);
      }
      if (route === 'teacher/feedback') return reply(201, await service.reportFeedback(teacher, body));
      if (route === 'student/logout' || route === 'teacher/logout') {
        if (!exact(body, [])) throw new HttpError(400, 'Ugyldig forespørsel.');
        await service.logout(area === 'student' ? student : teacher);
        setCookie(response, area);
        return reply(200, { ok: true });
      }
      if (route === 'events') return reply(200, await service.receive(student, body));
      if (route === 'teacher/classes') return reply(201, await service.createClass(teacher, body));
      if (route === 'teacher/staff') return reply(201, await service.addStaff(teacher, body));
      if (area === 'teacher' && group === 'staff' && id && action === 'revoke' && extra === undefined) {
        if (!exact(body, [])) throw new HttpError(400, 'Ugyldig forespørsel.');
        return reply(200, await service.revokeStaff(teacher, id));
      }
      if (area === 'teacher' && group === 'classes' && id && action === 'codes' && extra === undefined) {
        if (!exact(body, []) && !(exact(body, ['studentId']) && typeof body.studentId === 'string')) {
          throw new HttpError(400, 'Ugyldig elevvalg.');
        }
        return reply(201, await service.issueCode(teacher, decodeURIComponent(id), body.studentId));
      }
      if (area === 'teacher' && group === 'students' && id && ['delete', 'block'].includes(action) && extra === undefined) {
        if (!exact(body, [])) throw new HttpError(400, 'Ugyldig forespørsel.');
        await service.changeStudent(teacher, id, action);
        return reply(200, { ok: true });
      }
      return reply(404, { error: 'Ingen slik tjeneste.' });
    } catch (error) {
      if (error instanceof URIError) return reply(400, { error: 'Adressen er ugyldig.' });
      if (error instanceof HttpError) return reply(error.status, { error: error.message });
      console.error('AutoLab kunne ikke fullføre forespørselen.');
      return reply(503, { error: 'Tjenesten er midlertidig utilgjengelig.' });
    }
  };
}

module.exports = { createApp };
