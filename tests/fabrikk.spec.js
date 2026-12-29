const { expect, expectNoOverflow, test } = require('./flow');
const { fixture, listening, teacherKey } = require('../server-tests/fixture');

async function switchGame(page, backend, enabled) {
  const api = backend.origin + '/Autolab/api/teacher/';
  const post = (path, data) => page.request.post(api + path, {
    data, headers: { Origin: backend.origin },
  });
  expect((await post('login', { key: teacherKey })).status()).toBe(200);
  expect((await post('game', { game: enabled, competition: false })).status()).toBe(200);
}

test('Vanlig fagvisning er åpen når spillmodus er av', async ({ page }) => {
  const backend = await listening(fixture({ personalLogin: true }));
  try {
    await page.goto(backend.origin + '/Autolab/');
    await expect(page.locator('#fabrikk')).toBeAttached();
    await expect(page.locator('#fabrikk')).toBeHidden();
    for (const name of ['maaleteknikk', 'motorvern', 'frekvens', 'prosess', 'systemer']) {
      await expect(page.locator('a[href="' + name + '.html"]').first()).toBeVisible();
    }
    await expectNoOverflow(page);
  } finally {
    await backend.close();
  }
});

test('Administrator åpner fabrikken på samme forside som fagmodulene', async ({ page }, testInfo) => {
  const backend = await listening(fixture({ personalLogin: true }));
  const home = backend.origin + '/Autolab/';
  try {
    await switchGame(page, backend, true);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(home);
    const factory = page.locator('#fabrikk');
    await expect(factory).toBeVisible();
    await expectNoOverflow(page);
    await factory.scrollIntoViewIfNeeded();
    await testInfo.attach('fabrikk-' + testInfo.project.name, {
      body: await factory.screenshot(), contentType: 'image/png',
    });
    const modulePaths = {
      maal: 'maaleteknikk.html', motor: 'motorvern.html', driv: 'frekvens.html',
      prosess: 'prosess.html', system: 'systemer.html',
    };
    for (const [station, modulePath] of Object.entries(modulePaths)) {
      const target = factory.locator('[data-station="' + station + '"]').first();
      await target.focus();
      await target.press('Enter');
      const link = factory.locator('.fab-action');
      await expect(link).toBeVisible();
      expect(new URL(await link.getAttribute('href'), home).pathname).toBe('/Autolab/' + modulePath);
    }
    await page.getByRole('button', { name: 'Velg vanlig fagvisning' }).click();
    await page.reload();
    await expect(factory).toBeHidden();
    await page.getByRole('button', { name: 'Åpne min fabrikk' }).click();
    await expect(factory).toBeVisible();
    await switchGame(page, backend, false);
    await page.reload();
    await expect(factory).toBeHidden();
  } finally {
    await backend.close();
  }
});

test('PID-arbeidsordre krever selvstendig forsøk før stasjonen går i drift', async ({ page }) => {
  test.slow();
  const backend = await listening(fixture({ personalLogin: true }));
  const home = backend.origin + '/Autolab/';
  try {
    await switchGame(page, backend, true);
    await page.goto(home);
    const factory = page.locator('#fabrikk');
    await factory.locator('[data-station="prosess"]').first().click();
    await factory.locator('.fab-action').click();
    await expect(page).toHaveURL(/prosess\.html\?oppdrag=pid#kapittel-3$/);
    const order = page.locator('[data-pid-order]');
    await order.getByRole('button', { name: 'Kjør grunnforsøk' }).click();
    await order.getByRole('button', { name: 'Kontroller forsøket' }).click();
    await expect(order).toContainText('Prøven må oppfylle');
    for (let trial = 0; trial < 2; trial++) {
      await page.getByRole('combobox', { name: 'Reguleringsmodus', exact: true }).selectOption('pi');
      const step = page.getByRole('button', { name: 'Gå 1 s frem' });
      for (let i = 0; i < 30; i++) await step.press('Enter');
      await order.getByRole('button', { name: 'Kontroller forsøket' }).click();
    }
    await order.getByLabel('Faglig begrunnelse').selectOption('derivative');
    await order.getByRole('button', { name: 'Overlever stasjonen' }).click();
    await expect(order).toContainText('Undersøk hvilket regulatorledd');
    await order.getByLabel('Faglig begrunnelse').selectOption('integral');
    await order.getByRole('button', { name: 'Overlever stasjonen' }).click();
    await expect(order).toContainText('Prosessanlegget er i drift');
    await page.goto(home);
    await expect(factory.locator('.fab-count')).toHaveText('1 / 5 i drift');
    await page.reload();
    await expect(factory.locator('.fab-count')).toHaveText('1 / 5 i drift');
  } finally {
    await backend.close();
  }
});

test('Tappelinjen krever kontrollmålinger og registrerer tre aktiviteter én gang per lokalt skift', async ({ page }, testInfo) => {
  test.slow();
  const backend = await listening(fixture({ personalLogin: true }));
  const home = backend.origin + '/Autolab/';
  const { service, store } = backend;
  const shift = page.locator('.fab-shift');
  const title = shift.locator('h4');
  const feedback = shift.getByRole('status');
  const check = async value => {
    if (typeof value === 'number') await shift.locator('select').selectOption(String(value));
    else await shift.locator('input').fill(value);
    await shift.getByRole('button', { name: 'Kontroller' }).click();
  };
  const solve = async value => {
    await check(value);
    await shift.getByRole('button', { name: /Neste kontroll|Neste arbeidsordre|Vis skiftlogg/ }).click();
  };
  const settings = game => ({ game, competition: false });
  try {
    const admin = (await service.teacherLogin({ key: teacherKey })).token;
    const klasse = 'TEST-2AUTB';
    await service.createClass(admin, { klasse });
    await service.gameControl(admin, null, settings(true));
    const { code, id } = await service.issueCode(admin, klasse);
    const login = await page.request.post(home + 'api/student/login', {
      headers: { Origin: backend.origin }, data: { invite: code, initialer: 'QX', pin: 'syntetisk-skiftkode' },
    });
    expect(login.status()).toBe(200);
    await page.goto(home);
    await expect(page.locator('#student')).toHaveText('QX');
    await expect(shift).toBeHidden();
    await service.gameControl(admin, klasse, settings(true));
    await page.reload();
    await expect(title).toHaveText('Rett trykkvisningen');
    await expectNoOverflow(page);
    await testInfo.attach('skift-' + testInfo.project.name, {
      body: await shift.screenshot(), contentType: 'image/png',
    });
    await shift.getByText('Vis hint').click();
    await expect(shift.locator('details p')).toContainText('16 mA');
    await check('4');
    await expect(feedback).toContainText('2 bar');
    expect(store.list('events')).toHaveLength(0);
    await shift.getByRole('link').click();
    await expect(page.locator('#chapterTitle')).toContainText('03 · Skalering');
    await page.goBack();
    await check('6');
    await expect(shift.locator('.shift-readings')).toContainText('HMI 3 bar');
    await shift.getByRole('button', { name: 'Neste kontroll →' }).click();
    await page.reload();
    await expect(title).toHaveText('Kontroller et nytt driftspunkt');
    await service.gameControl(admin, klasse, settings(false));
    await check('4,5');
    await expect(feedback).toContainText('spillmodus');
    expect(store.list('events')).toHaveLength(0);
    await service.gameControl(admin, klasse, settings(true));
    await solve('4,5');
    await check('3');
    await expect(feedback).toContainText('sperret');
    await solve('13.6');
    await solve('6');
    await solve('16,8');
    await check(0);
    await expect(feedback).toContainText('ønsket frekvens');
    await solve(1);
    await solve('37');
    await check(2);
    await expect(feedback).toContainText('skjule et avvik');
    await expectNoOverflow(page);
    await solve(1);
    await expect(title).toHaveText('Skiftet er overlevert');
    const activities = () => store.list('events', { field: 'studentId', value: id })
      .filter(e => e.table === 'Aktivitet').map(e => e.row.slice(5, 8).join('/')).sort();
    await expect.poll(activities).toEqual(['frekvens/k8/skift-driv', 'maaleteknikk/k3/skift-maal', 'systemer/k4/skift-system']);
    await shift.getByText('Øv på nytt').click();
    await solve('6');
    await solve('4.5');
    await page.reload();
    await expect(title).toHaveText('Skiftet er overlevert');
    expect(activities()).toHaveLength(3);
    await page.request.post(home + 'api/student/logout', { headers: { Origin: backend.origin }, data: {} });
    await page.reload();
    await expect(title).toHaveText('Rett trykkvisningen');
  } finally { await backend.close(); }
});
