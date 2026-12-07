'use strict';

const { createHmac, timingSafeEqual } = require('node:crypto');
const { createServer } = require('node:http');

function createGateway({ origin, token, secret, scriptUrl, send, maxPerMinute = 90 }) {
  if (!/^https:\/\/[^/?#]+$/.test(origin) && !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) {
    throw new Error('Oppgi én eksakt AutoLab-origin.');
  }
  if (!token || token.length < 32 || !secret || secret.length < 32 || token === secret) {
    throw new Error('Bruk to ulike, tilfeldig genererte hemmeligheter på minst 32 tegn.');
  }
  if (!send && !/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(scriptUrl)) {
    throw new Error('Bruk Apps Script sin publiserte /exec-adresse.');
  }
  const forward = send ?? (async envelope => {
    const reply = await fetch(scriptUrl, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(envelope), signal: AbortSignal.timeout(10000),
    });
    if (!reply.ok) throw new Error('Mottak utilgjengelig');
    return reply.json();
  });
  const expectedToken = Buffer.from('Bearer ' + token);
  let windowStart = 0;
  let requests = 0;

  return async function gateway(request, response) {
    const reply = (status, data = {}) => response.writeHead(status, {
      'Content-Type': 'application/json', 'Cache-Control': 'no-store',
    }).end(JSON.stringify(data));
    if (request.url !== '/api/autolab-test') return reply(404);
    if (request.headers.origin !== origin) return reply(403);
    response.setHeader('Access-Control-Allow-Origin', origin);
    response.setHeader('Vary', 'Origin');
    if (request.method === 'OPTIONS') {
      response.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
      response.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      return response.writeHead(204).end();
    }
    if (request.method !== 'POST') return reply(405);
    const presented = Buffer.from(request.headers.authorization ?? '');
    if (presented.length !== expectedToken.length || !timingSafeEqual(presented, expectedToken)) return reply(401);
    if (request.headers['content-type']?.split(';')[0] !== 'application/json') return reply(415);
    if (Date.now() - windowStart >= 60000) { windowStart = Date.now(); requests = 0; }
    if (++requests > maxPerMinute) return reply(429);
    const chunks = [];
    let bytes = 0;
    try {
      for await (const chunk of request) {
        bytes += chunk.length;
        if (bytes > 32000) { reply(413); return; }
        chunks.push(chunk);
      }
      const body = Buffer.concat(chunks).toString('utf8');
      let payload;
      try { payload = JSON.parse(body); } catch { return reply(400); }
      if (!payload || !Array.isArray(payload.events) || payload.events.length < 1 || payload.events.length > 20) return reply(400);
      const issued = Date.now();
      const signature = createHmac('sha256', secret).update(issued + '.' + body).digest('base64url');
      const result = await forward({ issued, body, signature });
      if (result?.status === 'invalid') return reply(400);
      if (result?.status !== 'ok') return reply(503);
      return reply(200, { accepted: result.accepted, duplicates: result.duplicates, rejected: result.rejected });
    } catch {
      return reply(503);
    }
  };
}

if (require.main === module) {
  const gateway = createGateway({
    origin: process.env.AUTOLAB_ORIGIN,
    token: process.env.AUTOLAB_TEST_TOKEN,
    secret: process.env.AUTOLAB_SIGNING_SECRET,
    scriptUrl: process.env.AUTOLAB_SCRIPT_URL,
  });
  createServer({ requestTimeout: 15000 }, (request, response) => void gateway(request, response))
    .listen(Number(process.env.PORT || 8787), '0.0.0.0');
}

module.exports = { createGateway };
