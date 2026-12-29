#!/usr/bin/env bash
set -Eeuo pipefail
image=${1:?Oppgi et AutoLab-containerbilde.}
if output=$(docker run --rm --network none -e AUTOLAB_ENV=PROD "$image" 2>&1); then
  printf '%s\n' 'Produksjonsmodus startet uten godkjenning eller innstillinger.' >&2
  exit 1
fi
[[ "$output" == *"AutoLab kunne ikke starte."* ]]
docker run --rm -i --network none "$image" node - <<'NODE'
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
const { teacherHash } = require('./server/credentials');
const app = spawn(process.execPath, ['server/start.js'], { stdio: 'inherit', env: {
  ...process.env, AUTOLAB_ENV: 'LOCAL', AUTOLAB_AUDIENCE: 'all', AUTOLAB_VERSION: '0.12.0',
  AUTOLAB_UPDATED: '2026-12-09', AUTOLAB_ORIGIN: 'https://autolab.example', AUTOLAB_PROJECT_ID: 'demo-autolab',
  AUTOLAB_TEACHER_HASH: teacherHash('syntetisk-lærerkode-uten-tilgang'),
} });
async function smoke() {
  const base = 'http://127.0.0.1:8080/Autolab/';
  try {
    let response;
    for (let attempt = 0; attempt < 30 && !response && app.exitCode === null; attempt++) {
      try { response = await fetch(base, { redirect: 'manual' }); }
      catch { await delay(200); }
    }
    assert.equal(response?.status, 200, 'Forsiden skal starte og være åpen uten Google-nettverk.');
    assert.match(await response.text(), /AutoLab 0\.12\.0 · Oppdatert/);
    for (const page of ['maaleteknikk.html', 'motorvern.html', 'frekvens.html', 'prosess.html', 'systemer.html', 'laerer.html']) {
      assert.equal((await fetch(base + page, { redirect: 'manual' })).status, 200, page);
    }
    const illustration = await fetch(base + 'fabrikk.webp');
    assert.equal(illustration.status, 200);
    assert.equal(Buffer.from(await illustration.arrayBuffer()).subarray(8, 12).toString(), 'WEBP');
    for (const asset of ['fabrikk.js', 'skift.js', 'tappescene.js', 'rampe.js', 'band.js', 'tappeverk.js', 'tappeverk.css', 'fabrikk.css', 'fabrikk-start.js', 'oppdrag.js', 'pid-ordre.js']) {
      assert.equal((await fetch(base + asset)).status, 200, asset);
    }
    assert.equal((await fetch(base + 'api/teacher/session')).status, 401);
    assert.equal((await fetch(base + 'tilbakemelding.html', { redirect: 'manual' })).status, 302);
    for (const endpoint of ['events', 'student/login', 'teacher/classes', 'export']) {
      assert.equal((await fetch(base + 'api/' + endpoint, { method: 'POST' })).status, 404);
    }
  } finally { app.kill(); }
}
smoke().catch(error => { console.error(error); process.exitCode = 1; });
NODE
