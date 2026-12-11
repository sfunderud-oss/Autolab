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
