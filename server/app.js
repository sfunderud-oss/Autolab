'use strict';

const { createHash } = require('node:crypto');
const { readFile } = require('node:fs/promises');
const { join, extname } = require('node:path');
const { HttpError } = require('./service');
const { exact } = require('./schema');

const base = '/Autolab/';
const api = base + 'api/';
const files = new Set([
  'index.html', 'maaleteknikk.html', 'motorvern.html', 'frekvens.html', 'prosess.html',
  'learn.css', 'feedback.css', 'learn-ui.js', 'learn-questions.js', 'learn-quiz.js', 'learn-store.js', 'learn-lesson.js',
  'profile.js', 'profile.css', 'telemetry.js', 'frekvens.css', 'frekvens.js', 'frekvens-data.js', 'frekvens-modell.js',
  'mx2-panel.js', 'drive-extra.js', 'drive-lab.js', 'prosess-data.js', 'prosess-modell.js', 'laerer.html', 'laerer.js', 'laerer.css',
]);
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };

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

function createApp({ service, exporter, authorizeExport, origin, environment, sheetUrl, appVersion = '0.11.0' }) {
  const secure = origin.startsWith('https://');
  const cookieName = role => (secure ? '__Host-' : '') + 'autolab-' + role;
  const cache = new Map();
  const root = join(__dirname, '..');

  function setCookie(response, role, token = '', life = 0) {
    const path = secure ? '/' : (role === 'teacher' ? api + 'teacher' : base);
    response.setHeader('Set-Cookie', cookieName(role) + '=' + token + '; Path=' + path
      + '; Max-Age=' + Math.floor(life / 1000) + '; HttpOnly; SameSite=Strict' + (secure ? '; Secure' : ''));
  }

  async function file(name) {
    if (!cache.has(name)) {
      const body = await readFile(join(root, name), 'utf8');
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
      if (request.method === 'GET' && (path === '/' || path === '/Autolab')) {
        return response.writeHead(302, { Location: base }).end();
      }
      if (!path.startsWith(api)) {
        if (!['GET', 'HEAD'].includes(request.method)) return reply(405, { error: 'Metoden er ikke støttet.' });
        const name = path === base ? 'index.html' : path.startsWith(base) ? path.slice(base.length) : '';
        if (name === 'data-config.js') {
          const config = { mode: 'central', api, appVersion, environment };
          return response.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' })
            .end(request.method === 'HEAD' ? '' : 'const AutoLabDataConfig = Object.freeze(' + JSON.stringify(config) + ');');
        }
        if (!files.has(name)) return reply(404, { error: 'Siden finnes ikke.' });
        if (['maaleteknikk.html', 'motorvern.html', 'frekvens.html', 'prosess.html'].includes(name)) {
          try { await service.studentSession(cookies(request).get(cookieName('student'))); }
          catch (error) {
            if (error instanceof HttpError && error.status === 401) return response.writeHead(302, { Location: base }).end();
            throw error;
          }
        }
        const { body, scripts } = await file(name);
        if (name.endsWith('.html')) response.setHeader('Content-Security-Policy',
          "default-src 'self'; script-src 'self' " + scripts.join(' ')
          + "; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
        return response.writeHead(200, { 'Content-Type': mime[extname(name)] + '; charset=utf-8' })
          .end(request.method === 'HEAD' ? '' : body);
      }

      if (request.method === 'POST' && path === api + 'export') {
        if (!await authorizeExport(request.headers.authorization)) throw new HttpError(403, 'Eksport krever tjenestetilgang.');
        return reply(200, await exporter.run());
      }
      if (request.method === 'POST' && request.headers.origin !== origin) throw new HttpError(403, 'Ugyldig opphav.');
      if (!['GET', 'POST'].includes(request.method)) return reply(405, { error: 'Metoden er ikke støttet.' });
      const cookieJar = cookies(request);
      const student = cookieJar.get(cookieName('student'));
      const teacher = cookieJar.get(cookieName('teacher'));
      const route = path.slice(api.length);
      const [area, group, id, action, extra] = route.split('/');

      if (request.method === 'GET') {
        if (route === 'student/session') return reply(200, await service.studentSession(student));
        if (route === 'teacher/session') {
          await service.teacherSession(teacher);
          return reply(200, { authenticated: true, sheetUrl, environment });
        }
        if (route === 'teacher/classes') return reply(200, await service.classes(teacher));
        if (route === 'teacher/export') return reply(200, await service.reportStatus(teacher));
        if (area === 'teacher' && group === 'classes' && id && action === 'students' && extra === undefined) {
          return reply(200, await service.students(teacher, decodeURIComponent(id)));
        }
        return reply(404, { error: 'Ingen slik tjeneste.' });
      }

      const body = await jsonBody(request);
      if (route === 'student/login') {
        const { auth, profile } = await service.studentLogin(body, student);
        setCookie(response, 'student', auth.token, auth.lifetime);
        return reply(200, profile);
      }
      if (route === 'teacher/login') {
        const auth = await service.teacherLogin(body, teacher);
        setCookie(response, 'teacher', auth.token, auth.lifetime);
        return reply(200, { authenticated: true, sheetUrl, environment });
      }
      if (route === 'student/logout' || route === 'teacher/logout') {
        if (!exact(body, [])) throw new HttpError(400, 'Ugyldig forespørsel.');
        await service.logout(area === 'student' ? student : teacher);
        setCookie(response, area);
        return reply(200, { ok: true });
      }
      if (route === 'events') return reply(200, await service.receive(student, body));
      if (route === 'teacher/classes') return reply(201, await service.createClass(teacher, body));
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
