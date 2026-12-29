const { expect, expectNoOverflow, login, test } = require('./flow');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');

const validateRow = runInNewContext(readFileSync(require.resolve('../sheets/Code.gs'), 'utf8') + '\n;eventRow;');

const home = '/Autolab/';
const process = home + 'prosess.html#kapittel-1';
const config = home + 'data-config.js';
const queueKeys = page => page.evaluate(() => Object.keys(localStorage).filter(key => key.startsWith('autolab.test.queue.')));
const profiles = page => page.evaluate(() => JSON.parse(localStorage.getItem('autolab.profile.v1')));
const pending = page => page.evaluate(() => Object.keys(localStorage)
  .filter(key => key.startsWith('autolab.test.queue.')).map(key => JSON.parse(localStorage.getItem(key))));
const appRoute = module => home + module + '.html';

test('Øvingssvar fra alle fire moduler godtas av samme mottaksskjema', async ({ page }) => {
  await page.goto(home);
  await login(page);
  const paths = [
    ['maaleteknikk', '#chapters button', '[data-tab="practice"]', '#answer', '#choices'],
    ['motorvern', '#chapterList button', '[data-mode="practice"]', '#num', '#options'],
    ['frekvens', '[data-chapter="1"]', '[data-view="practice"]', '#driveAnswer', '#choices'],
    ['prosess', '[data-chapter="1"]', '[data-view="practice"]', '#driveAnswer', '#choices'],
  ];
  for (const [module, chapter, practice, input, choices] of paths) {
    await page.goto(appRoute(module));
    await page.locator(chapter).first().click();
    await page.locator(practice).click();
    if (await page.locator(input).isVisible()) await page.locator(input).fill('999');
    else await page.locator(choices + ' label').first().click();
    await page.locator('#submit').click();
  }
  const attempts = (await pending(page)).filter(event => event.table === 'Feilanalyse');
  expect(attempts.map(event => event.data.modul_id).sort()).toEqual(paths.map(([module]) => module).sort());
  for (const event of attempts) {
    expect(validateRow(event), JSON.stringify(event)).not.toBeNull();
  }
});

test('Én profil følger fire moduler, mens to like profiler har ulik lokal ID', async ({ page }) => {
  await page.goto(home);
  await page.getByLabel('Initialer').fill('qx');
  await page.getByLabel('Klasse').fill('test-a');
  await expect(page.getByLabel('Initialer')).toHaveValue('QX');
  await expect(page.getByLabel('Klasse')).toHaveValue('TEST-A');
  await page.getByRole('button', { name: 'Start / fortsett' }).click();
  const first = (await profiles(page)).active;
  for (const module of ['maaleteknikk', 'motorvern', 'frekvens', 'prosess']) {
    await page.goto(appRoute(module));
    await expect(page.locator('#student')).toHaveText('QX');
    await expect(page.locator('.profile-badge')).toContainText('TEST-A');
    expect((await profiles(page)).active).toBe(first);
    await expectNoOverflow(page);
  }
  await page.getByRole('button', { name: 'Bytt profil' }).click();
  await login(page);
  const second = (await profiles(page)).active;
  expect(second).not.toBe(first);
  await page.reload();
  expect((await profiles(page)).active).toBe(second);
  await page.getByRole('button', { name: 'Bytt profil' }).click();
  await page.getByRole('button', { name: 'Velg QX · TEST-A (profil 1)' }).click();
  expect((await profiles(page)).active).toBe(first);
});

test('TEST-kø overlever nettverksfeil og omlasting, og godtar duplikatbekreftelse', async ({ page }) => {
  let deliveries = 0, allow = false, lostId;
  await page.route('**' + config, route => route.fulfill({
    contentType: 'text/javascript',
    body: "const AutoLabDataConfig={endpoint:'/api/autolab-test',appVersion:'0.10.0'};",
  }));
  await page.route('**/api/autolab-test', async route => {
    const events = route.request().postDataJSON().events;
    expect(route.request().headers().authorization).toBe('Bearer synthetic-browser-test-access-code');
    expect(events.every(event => event.data.datamiljo === 'TEST')).toBe(true);
    deliveries++;
    if (!allow) {
      lostId = events[0].data.hendelse_id;
      return route.abort('failed');
    }
    const accepted = [], duplicates = [];
    for (const { data } of events) (data.hendelse_id === lostId ? duplicates : accepted).push(data.hendelse_id);
    return route.fulfill({ json: { accepted, duplicates, rejected: [] } });
  });
  await page.goto(home);
  await login(page);
  await page.getByText('TEST-synkronisering', { exact: true }).click();
  await page.getByLabel('Tilgangskode for TEST').fill('synthetic-browser-test-access-code');
  await page.getByRole('button', { name: 'Koble til TEST' }).click();
  await page.goto(process);
  await page.getByRole('button', { name: 'Marker utforskingen som fullført' }).click();
  await expect.poll(() => deliveries).toBeGreaterThan(0);
  const [saved] = (await pending(page)).filter(event => event.table === 'Aktivitet' && event.data.type === 'fullfort');
  expect(saved.data).toMatchObject({ aktivitet_id: 'measurement-1', aktiv_sek: 0, datamiljo: 'TEST' });
  expect(Object.keys(saved.data)).toHaveLength(12);
  expect(saved.data.hendelse_id).toBe(lostId);
  await page.reload();
  expect((await queueKeys(page)).some(key => key.endsWith(lostId))).toBeTruthy();
  allow = true;
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect.poll(() => queueKeys(page)).toEqual([]);
});

test('Køen lagrer resultat og svarutfall uten fasit, tekst eller PROD-profiler', async ({ page }) => {
  await page.goto(home);
  await login(page);
  await page.goto(process);
  await page.getByRole('button', { name: 'Øv', exact: true }).click();
  await page.locator('#driveAnswer').fill('0');
  await page.locator('#submit').click();
  await page.locator('#driveAnswer').fill('2');
  await page.locator('#submit').click();
  await expect(page.locator('#feedback')).toContainText('Riktig svar');
  await page.getByRole('button', { name: 'Mestringstest', exact: true }).click();
  await page.locator('#startTest').click();
  for (let index = 0; index < 10; index++) {
    if (await page.locator('#driveAnswer').isVisible()) await page.locator('#driveAnswer').fill('16');
    else await page.locator('#choices label').first().click();
    await page.locator('#submit').click();
  }
  await expect(page.locator('#result')).toBeVisible();
  const events = await pending(page);
  const scores = events.filter(event => event.table === 'Testresultater');
  expect(scores).toHaveLength(1);
  expect(scores[0].data).toMatchObject({ antall: 10, modul_id: 'prosess', kapittel_id: 'k1', nivaa: 'grunnniva' });
  expect(scores[0].data).not.toHaveProperty('andel');
  const answers = events.filter(event => event.table === 'Feilanalyse');
  expect(answers).toHaveLength(12);
  expect(answers.filter(event => event.data.oppgave_id === 'prosess:1:oving:1')
    .map(event => event.data.riktig).sort()).toEqual([0, 1]);
  expect(answers.every(({ data }) => data.begrep_id === 'maalekjede' && Object.keys(data).length === 12)).toBe(true);
  await page.getByRole('button', { name: 'Bytt profil' }).click();
  await page.getByLabel('Initialer').fill('AB');
  await page.getByLabel('Klasse').fill('VG2-TEST');
  await page.getByRole('button', { name: 'Start / fortsett' }).click();
  await page.getByRole('button', { name: 'Marker utforskingen som fullført' }).click();
  expect((await pending(page)).every(event => event.data.initialer === 'QX')).toBe(true);
});

test('Aktiv tid krever synlige, avgrensede brukerhandlinger', async ({ page }) => {
  await page.clock.install();
  await page.goto(home);
  await login(page);
  await page.goto(process);
  await page.evaluate(() => { document.hasFocus = () => true; });
  const slider = page.getByRole('slider', { name: 'Fysisk nivå' });
  await slider.press('ArrowRight');
  await page.clock.fastForward(20000);
  await slider.press('ArrowLeft');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  expect((await pending(page)).filter(event => event.data.type === 'aktiv_tid')).toHaveLength(0);
  await slider.press('ArrowRight');
  await page.clock.fastForward(1700);
  await slider.press('ArrowLeft');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  const active = (await pending(page)).filter(event => event.data.type === 'aktiv_tid');
  expect(active).toHaveLength(1);
  expect(active[0].data.aktiv_sek).toBe(1);
});
