const { expect, expectNoOverflow, test } = require('./flow');
const { listening, teacherKey } = require('../server-tests/fixture');

test('Lærer gir personlig kode, eleven fortsetter etter omlasting, læreren ser progresjon og kan sperre', async ({ page }) => {
  const backend = await listening();
  const url = backend.origin + '/Autolab/';
  try {
    await page.goto(url + 'laerer.html');
    await page.getByLabel('Lærerkode', { exact: true }).fill(teacherKey);
    await page.getByRole('button', { name: 'Logg inn lærer' }).click();
    await page.getByLabel('Ny klassekode').fill('TEST-2AUTB');
    await page.getByRole('button', { name: 'Opprett klasse' }).click();
    await page.getByRole('button', { name: 'Lag elevkode' }).click();
    const codeField = page.getByLabel('Ny personlig elevkode');
    await expect(codeField).toHaveValue(/^([0-9A-F]{4}-){7}[0-9A-F]{4}$/);
    const code = await codeField.inputValue();
    await expectNoOverflow(page);
    await page.getByRole('button', { name: 'Skjul kode' }).click();
    await expect(codeField).toBeHidden();
    await page.getByRole('link', { name: '← AutoLab' }).click();
    await login(page, code, 'TEST-2AUTB');
    await expect(page.locator('#student')).toHaveText('QX');
    await page.getByRole('link', { name: 'Åpne prosessinstrumentering →' }).click();
    await expect(page.locator('#student')).toHaveText('QX');
    await page.locator('[data-chapter="1"]').click();
    await page.reload();
    await expect(page.locator('#student')).toHaveText('QX');
    await expectNoOverflow(page);
    await page.getByRole('button', { name: 'Marker utforskingen som fullført' }).click();
    await page.getByRole('button', { name: 'Mestringstest', exact: true }).click();
    await page.locator('#startTest').click();
    for (let index = 0; index < 3; index++) {
      if (await page.locator('#driveAnswer').isVisible()) await page.locator('#driveAnswer').fill('16');
      else await page.locator('#choices label').first().click();
      await page.locator('#submit').click();
    }
    await expect(page.locator('#result')).toBeVisible();
    await expect.poll(() => backend.store.list('events').length).toBeGreaterThanOrEqual(5);
    await page.goto(url + 'prosess.html#kapittel-5');
    await expect(page.locator('#progress')).toContainText('Kun lokal egenvurdering');
    await page.getByRole('button', { name: 'Øv', exact: true }).click();
    await page.locator('#driveAnswer').fill('80');
    await page.locator('#submit').click();
    await expect(page.locator('#feedback')).toContainText('Riktig svar');
    expect(await page.evaluate(() => Object.keys(localStorage).filter(key => key.startsWith('autolab.central.queue.'))
      .map(key => JSON.parse(localStorage.getItem(key)).data.kapittel_id))).not.toContain('k5');
    for (const item of backend.store.list('events')) expect(item.row.at(-1)).toBe('TEST');
    expect((await page.context().cookies()).find(cookie => cookie.name === 'autolab-student').httpOnly).toBe(true);
    await page.goto(url + 'laerer.html');
    await expect(page.locator('#student-list')).toContainText('1 tester · 1 aktiviteter · 3 svar');
    await page.getByRole('button', { name: 'Sperr elev' }).click();
    await expect(page.locator('#student-list')).toContainText('Sperret');
    await page.goto(url + 'prosess.html');
    await expect(page).toHaveURL(url);
    await expect(page.getByRole('button', { name: 'Logg inn elev' })).toBeVisible();
  } finally { await backend.close(); }
});

test('En offline-kø leveres bare når riktig elev logger inn igjen', async ({ page }) => {
  const backend = await listening();
  const url = backend.origin + '/Autolab/';
  const { token } = await backend.service.teacherLogin({ key: teacherKey });
  await backend.service.createClass(token, { klasse: 'TEST-2AUTB' });
  const first = await backend.service.issueCode(token, 'TEST-2AUTB');
  const second = await backend.service.issueCode(token, 'TEST-2AUTB');
  let unavailable = true;
  try {
    await page.route('**/api/events', async route => {
      if (unavailable) return route.abort('failed');
      return route.continue();
    });
    await page.goto(url);
    await login(page, first.code, 'TEST-2AUTB');
    await expect(page.locator('#student')).toHaveText('QX');
    await page.goto(url + 'prosess.html#kapittel-1');
    await page.getByRole('button', { name: 'Marker utforskingen som fullført' }).click();
    await expect(page.locator('[data-sync-status]')).toContainText('lokal kø');
    await page.getByRole('button', { name: 'Logg ut elev' }).click();
    await expect(page).toHaveURL(url);
    unavailable = false;
    await login(page, second.code, 'TEST-2AUTB', 'ZX');
    await expect(page.locator('#student')).toHaveText('ZX');
    await page.goto(url + 'prosess.html#kapittel-1');
    await page.getByRole('button', { name: 'Marker utforskingen som fullført' }).click();
    await expect.poll(() => backend.store.list('events').length).toBe(1);
    expect(backend.store.list('events')[0].studentId).toBe(second.id);
    await page.getByRole('button', { name: 'Logg ut elev' }).click();
    await expect(page).toHaveURL(url);
    const renewed = await backend.service.issueCode(token, 'TEST-2AUTB', first.id);
    await login(page, renewed.code, 'TEST-2AUTB');
    await expect(page.locator('#student')).toHaveText('QX');
    await expect.poll(() => backend.store.list('events').length).toBe(2);
    expect(backend.store.list('events').map(item => item.studentId).sort()).toEqual([first.id, second.id].sort());
  } finally { await backend.close(); }
});

async function login(page, code, className, initials = 'QX') {
  await page.getByLabel('Initialer', { exact: true }).fill(initials);
  await page.getByLabel('Klasse', { exact: true }).fill(className);
  await page.getByLabel('Personlig tilgangskode', { exact: true }).fill(code);
  await page.getByRole('button', { name: 'Logg inn elev' }).click();
}
