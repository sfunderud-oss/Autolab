const { randomUUID } = require('node:crypto');
const { expect, expectNoOverflow, test } = require('./flow');
const { listening, feedbackKey } = require('../server-tests/fixture');

const publication = { version: '0.12.0', date: '2026-12-08', teachersOnly: true };

test('Lærerutprøving viser versjon og sender tilbakemelding med kapittel og oppgave', async ({ page }) => {
  const app = await listening(undefined, undefined, undefined, publication);
  try {
    const base = app.origin + '/Autolab/';
    const chapterUrl = base + 'prosess.html#kapittel-1';
    await page.goto(chapterUrl);
    await expect(page).toHaveURL(base + 'laerer.html?fortsett=prosess.html#kapittel-1');
    await expect(page.locator('#autolab-release')).toContainText('AutoLab 0.12.0 · Oppdatert 08.12.2026');
    await page.getByLabel('Tilgangskode for lærere').fill(feedbackKey);
    await page.getByRole('button', { name: 'Logg inn', exact: true }).click();
    await expect(page).toHaveURL(chapterUrl);
    await page.getByRole('button', { name: 'Øv', exact: true }).click();
    const questionId = await page.locator('#prompt').getAttribute('data-question-id');
    expect(questionId).toBeTruthy();
    await page.getByRole('link', { name: 'Gi faglig tilbakemelding' }).click();
    await expect(page.locator('#feedback-form').getByLabel('Fagmodul')).toHaveValue('prosess');
    await expect(page.getByLabel('Kapittel-ID')).toHaveValue('k1');
    await expect(page.getByLabel(/Oppgave-ID/)).toHaveValue(questionId);
    await expect(page.getByLabel('Programversjon for tilbakemeldingen')).toHaveValue('0.12.0');
    await expectNoOverflow(page);
    await page.getByLabel('Hva bør endres, og hvorfor?').fill('Vis først hva strømmen ved nullpunktet betyr.');
    await page.getByRole('button', { name: 'Send tilbakemelding' }).click();
    await expect(page.locator('#feedback-status')).toContainText('Tilbakemeldingen er mottatt');
    expect(app.store.list('feedback')).toEqual([expect.objectContaining({ module: 'prosess', chapter: 'k1',
      task: questionId, version: '0.12.0', message: 'Vis først hva strømmen ved nullpunktet betyr.' })]);

    const body = { id: randomUUID(), module: 'prosess', chapter: 'k1', task: questionId, version: '0.12.0', message: 'Syntetisk.' };
    const api = base + 'api/';
    const headers = { Origin: app.origin };
    expect((await page.request.post(api + 'teacher/feedback', { headers, data: body })).status()).toBe(201);
    expect((await page.request.post(api + 'teacher/feedback', { headers, data: body })).status()).toBe(201);
    expect(app.store.list('feedback')).toHaveLength(2);
    expect((await page.request.post(api + 'events', { headers, data: {} })).status()).toBe(404);
    expect((await page.request.post(api + 'student/login', { headers, data: {} })).status()).toBe(404);
    expect((await page.request.post(api + 'teacher/classes', { headers, data: {} })).status()).toBe(404);
    expect((await page.request.post(api + 'export', { headers, data: {} })).status()).toBe(404);
    expect(app.store.list('events')).toEqual([]);

    await page.getByRole('button', { name: 'Logg ut' }).click();
    await expect(page.getByLabel('Tilgangskode for lærere')).toBeVisible();
    expect((await page.request.post(api + 'teacher/feedback', { headers, data: body })).status()).toBe(401);
  } finally { await app.close(); }
});

test('Offentlig læring åpner alle fagmoduler uten økt og beskytter lærerfunksjonene', async ({ page }) => {
  const app = await listening(undefined, undefined, undefined, { ...publication, teachersOnly: false });
  try {
    const base = app.origin + '/Autolab/';
    for (const route of ['', 'maaleteknikk.html', 'motorvern.html', 'frekvens.html', 'prosess.html', 'systemer.html']) {
      const response = await page.request.get(base + route, { maxRedirects: 0 });
      expect(response.status(), route || 'Forsiden').toBe(200);
    }
    expect((await page.request.get(base + 'api/teacher/session')).status()).toBe(401);
    expect((await page.request.get(base + 'laerer.html')).status()).toBe(200);
    await page.goto(base);
    await expect(page.getByRole('link', { name: 'Lærerpanel', exact: true })).toHaveCount(1);
    const headers = { Origin: app.origin };
    const feedback = { id: randomUUID(), module: 'systemer', chapter: 'k9', task: '', version: '0.12.0', message: 'Syntetisk.' };
    expect((await page.request.post(base + 'api/teacher/feedback', { headers, data: feedback })).status()).toBe(401);
    for (const route of ['events', 'student/login', 'teacher/classes', 'export']) {
      expect((await page.request.post(base + 'api/' + route, { headers, data: {} })).status()).toBe(404);
    }

    await page.goto(base + 'systemer.html#kapittel-9');
    await page.getByRole('button', { name: 'Øv', exact: true }).click();
    await page.getByRole('link', { name: 'Gi faglig tilbakemelding' }).click();
    await expect(page.getByRole('button', { name: 'Send tilbakemelding' })).toBeHidden();
    await page.getByLabel('Tilgangskode for lærere').fill(feedbackKey);
    await page.getByRole('button', { name: 'Logg inn', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Send tilbakemelding' })).toBeVisible();
    await expect(page.locator('#feedback-form').getByLabel('Fagmodul')).toHaveValue('systemer');
    await expect(page.getByLabel('Kapittel-ID')).toHaveValue('k9');
    expect(app.store.list('events')).toEqual([]);
    expect(app.store.list('feedback')).toEqual([]);
  } finally { await app.close(); }
});

test('Flytting mellom nettadresser bevarer pilotdata, profil og eldre progresjon', async ({ page }) => {
  const first = await listening(undefined, undefined, undefined, publication);
  const next = await listening(undefined, undefined, undefined, { ...publication, version: '0.12.1', teachersOnly: false });
  try {
    const pageAt = (app, file) => app.origin + '/Autolab/' + file;
    const source = {
      'autolab.profile.v1': JSON.stringify({ profiles: [{ id: 'a0023945-f71a-4c85-8b0c-277dfd9247ea', initials: 'QX', className: 'TEST-A' }], active: 'a0023945-f71a-4c85-8b0c-277dfd9247ea' }),
      'autolab.measure.v02.QX': JSON.stringify(Array.from({ length: 8 }, () => ({ last: 70, best: 70, tests: 1 }))),
      'autolab.motor.basic.v03.profil.a0023945-f71a-4c85-8b0c-277dfd9247ea': JSON.stringify(Array.from({ length: 8 }, () => ({ last: 85, best: 85, tests: 1 }))),
      'autolab.prosess.v02.profil.a0023945-f71a-4c85-8b0c-277dfd9247ea': '{"4":{"last":80,"best":80,"tests":1}}',
      'autolab.systemer.v01.profil.a0023945-f71a-4c85-8b0c-277dfd9247ea': '{"5":{"last":90,"best":90,"tests":1}}',
    };
    await page.goto(pageAt(first, 'progresjon.html'));
    await page.evaluate(data => {
      for (const [key, value] of Object.entries(data)) localStorage.setItem(key, value);
      localStorage.setItem('autolab.central.queue.syntetisk', '{}');
    }, source);
    const downloading = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Last ned lokal kopi' }).click();
    const downloadPath = await (await downloading).path();
    await page.goto(pageAt(next, 'progresjon.html'));
    const importProgress = async () => {
      await page.getByLabel('Lokal AutoLab-kopi').setInputFiles(downloadPath);
      await page.getByRole('button', { name: 'Importer progresjon' }).click();
    };
    await importProgress();
    await expect(page.getByRole('status')).toContainText('Kopien er importert');
    expect(await page.evaluate(() => Object.fromEntries(Object.entries(localStorage)))).toEqual(source);
    await importProgress();
    await expect(page.getByRole('status')).toContainText('ligger allerede');

    await page.evaluate(() => localStorage.setItem('autolab.measure.v02.QX', '[{"last":90}]'));
    await importProgress();
    await expect(page.getByRole('status')).toContainText('Ingen data ble endret');
    expect(await page.evaluate(() => localStorage.getItem('autolab.measure.v02.QX'))).toBe('[{"last":90}]');
    await page.goto(pageAt(next, 'index.html'));
    await expect(page.locator('#autolab-release')).toContainText('0.12.1');
    await expect(page.getByRole('link', { name: 'Åpne måleteknikk →' })).toBeVisible();
    const before = await page.evaluate(() => Object.fromEntries(Object.entries(localStorage)));
    next.setPublication({ ...publication, version: '0.12.2', teachersOnly: false });
    await page.reload();
    await expect(page.locator('#autolab-release')).toContainText('0.12.2');
    expect(await page.evaluate(() => Object.fromEntries(Object.entries(localStorage)))).toEqual(before);
    next.setPublication({ ...publication, version: '0.12.1', teachersOnly: false });
    await page.reload();
    await expect(page.locator('#autolab-release')).toContainText('0.12.1');
    expect(await page.evaluate(() => Object.fromEntries(Object.entries(localStorage)))).toEqual(before);
    expect(next.store.list('events')).toEqual([]);
  } finally {
    await first.close();
    await next.close();
  }
});
