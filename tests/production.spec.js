const { expect, expectNoOverflow, test } = require('./flow');
const { fixture, listening, teacherKey, event } = require('../server-tests/fixture');

test('Offentlig læring teller sidevisninger og administrator kan se samlet bruk', async ({ page }) => {
  const backend = await listening(fixture({ usageEnabled: true }));
  const home = backend.origin + '/Autolab/';
  try {
    const [record] = await Promise.all([
      page.waitForResponse(response => response.url() === home + 'api/usage'),
      page.goto(home + 'systemer.html'),
    ]);
    expect(record.status()).toBe(204);
    expect(record.request().postDataJSON()).toEqual({ module: 'systemer', metric: 'visits' });
    expect((await record.request().allHeaders()).cookie).toBeUndefined();
    await page.goto(home + 'laerer.html');
    await page.getByLabel('Tilgangskode for lærere').fill(teacherKey);
    await page.getByRole('button', { name: 'Logg inn', exact: true }).click();
    await page.getByRole('link', { name: 'Samlet bruk', exact: true }).click();
    await page.getByRole('button', { name: 'Vis bruksoversikt' }).click();
    const table = page.getByRole('region', { name: 'Bruk per uke og fagmodul' });
    await expect(table.getByRole('row', { name: /Systemer, standarder og protokoller.*1.*0.*0/ })).toBeVisible();
    await expectNoOverflow(page);
  } finally { await backend.close(); }
});

test('Elev velger egen kode fra lærerens lenke og beholder progresjonen etter ny tilgang', async ({ page, browser }, testInfo) => {
  test.slow();
  const backend = await listening(fixture({ personalLogin: true }));
  const home = backend.origin + '/Autolab/';
  const { viewport, isMobile, hasTouch, deviceScaleFactor } = testInfo.project.use;
  const pupilContext = await browser.newContext({ viewport, isMobile, hasTouch, deviceScaleFactor });
  const pupil = await pupilContext.newPage();
  const pin = 'syntetisk-førstekode';
  try {
    await page.goto(home + 'laerer.html');
    await page.getByLabel('Tilgangskode for lærere', { exact: true }).fill(teacherKey);
    await page.getByRole('button', { name: 'Logg inn', exact: true }).click();
    await page.getByLabel('Ny klassekode').fill('TEST-2AUTB');
    await page.getByRole('button', { name: 'Opprett klasse' }).click();
    await page.getByRole('button', { name: 'Lag personlig elevlenke' }).click();
    const linkField = page.getByLabel('Personlig engangslenke');
    await expect(linkField).toHaveValue(/#elevlenke=/);
    const originalLink = await linkField.inputValue();
    async function enroll(url, code) {
      await pupil.goto(url);
      await expect(pupil.getByRole('heading', { name: 'Velg personlig elevkode' })).toBeVisible();
      expect(pupil.url()).toBe(home);
      await expect(pupil.getByRole('textbox', { name: 'Klasse', exact: true })).toHaveCount(0);
      await pupil.getByRole('textbox', { name: 'Initialer', exact: true }).fill('QX');
      await pupil.getByLabel('Personlig kode (10–80 tegn)').fill(code);
      await pupil.getByRole('button', { name: 'Logg inn elev', exact: true }).click();
      await expect(pupil.locator('#student')).toHaveText('QX');
    }
    await enroll(originalLink, pin);
    const idField = pupil.getByLabel('Elev-ID for innlogging på en annen enhet');
    const id = await idField.inputValue();
    const cookie = (await pupilContext.cookies()).find(cookie => cookie.name === 'autolab-student');
    await backend.service.receive(cookie.value, { profile: id, events: [event(backend.now())] });
    await pupil.reload();
    await expect(pupil.getByText(/Min progresjon · 1 tester/)).toBeVisible();
    await pupil.getByRole('button', { name: 'Logg ut elev' }).click();
    await expect(idField).toBeHidden();
    await pupil.getByRole('button', { name: 'Logg inn som elev', exact: true }).click();
    await expect(pupil.getByLabel('Elev-ID', { exact: true })).toHaveValue(id);
    await pupil.getByLabel('Personlig kode (10–80 tegn)').fill(pin);
    await pupil.getByRole('button', { name: 'Logg inn elev', exact: true }).click();
    await expect(pupil.getByText(/Min progresjon · 1 tester/)).toBeVisible();
    await page.reload();
    page.once('dialog', dialog => dialog.accept());
    await page.getByRole('button', { name: 'Gi ny tilgang' }).click();
    await expect(linkField).toHaveValue(/#elevlenke=/);
    await expect(linkField).not.toHaveValue(originalLink);
    await enroll(await linkField.inputValue(), 'syntetisk-ny-kode');
    await expect(idField).toHaveValue(id);
    await expect(pupil.getByText(/Min progresjon · 1 tester/)).toBeVisible();
    await expectNoOverflow(page);
  } finally { await Promise.all([backend.close(), pupilContext.close()]); }
});

test('Personlig lærerkode samler statistikk og tilbakemelding for tildelt klasse i én økt', async ({ page }) => {
  test.slow();
  const sheet = 'https://docs.google.com/spreadsheets/d/syntetisk-ark/edit';
  const backend = await listening(undefined, undefined, sheet);
  const url = backend.origin + '/Autolab/';
  const { token } = await backend.service.teacherLogin({ key: teacherKey });
  await backend.service.createClass(token, { klasse: 'TEST-2AUTB' });
  await backend.service.createClass(token, { klasse: 'TEST-2AUTA' });
  const invite = await backend.service.issueCode(token, 'TEST-2AUTB');
  const student = await backend.service.studentLogin({ klasse: 'TEST-2AUTB', initialer: 'QX', code: invite.code });
  await backend.service.receive(student.auth.token, { profile: student.profile.id,
    events: [event(backend.now(), { modul_id: 'systemer', kapittel_id: 'k9', riktige: 3, antall: 4 })] });
  try {
    await page.goto(url);
    await page.getByRole('link', { name: 'Lærerpanel', exact: true }).click();
    const login = page.getByLabel('Tilgangskode for lærere');
    const submit = page.getByRole('button', { name: 'Logg inn', exact: true });
    await login.fill(teacherKey);
    await submit.click();
    await expect(page.getByRole('link', { name: 'Åpne Google Sheets' })).toHaveAttribute('href', sheet);
    await page.getByLabel('Navn på tilgangen').fill('Syntetisk lærer');
    await page.getByRole('checkbox', { name: 'TEST-2AUTB' }).check();
    await page.getByRole('button', { name: 'Lag personlig lærerkode' }).click();
    const grant = page.getByLabel('Ny personlig lærerkode');
    await expect(grant).toHaveValue(/^[A-Za-z0-9_-]{43}$/);
    const code = await grant.inputValue();
    await page.getByRole('button', { name: 'Logg ut', exact: true }).click();
    await login.fill(code);
    await submit.click();
    await expect(page.getByLabel('Velg klasse')).toHaveValue('TEST-2AUTB');
    await expect(page.getByRole('option', { name: 'TEST-2AUTA' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Åpne Google Sheets' })).toBeHidden();

    await page.getByRole('link', { name: 'Statistikk', exact: true }).click();
    const form = page.locator('#statistics-form');
    await form.getByLabel('Fagmodul').selectOption('systemer');
    await form.getByLabel('Elev').selectOption(student.profile.id);
    await form.getByRole('button', { name: 'Vis statistikk' }).click();
    await expect(page.getByRole('region', { name: 'Siste testforsøk' })).toContainText('75 %');
    await expectNoOverflow(page);
    expect((await page.request.get(url + 'api/teacher/classes/TEST-2AUTA/statistics')).status()).toBe(403);

    await page.getByRole('link', { name: 'Faglig tilbakemelding', exact: true }).click();
    const feedback = page.locator('#feedback-form');
    await feedback.getByLabel('Fagmodul').selectOption('systemer');
    await feedback.getByLabel('Kapittel-ID').fill('k9');
    await feedback.getByLabel('Hva bør endres, og hvorfor?').fill('Syntetisk merknad til kapittel 9.');
    await feedback.getByRole('button', { name: 'Send tilbakemelding' }).click();
    await expect(page.locator('#feedback-list')).toContainText('Syntetisk merknad til kapittel 9.');
    await page.reload();
    await expect(login).toBeHidden();
    await expect(page.locator('#feedback-list')).toContainText('Syntetisk merknad til kapittel 9.');
  } finally { await backend.close(); }
});

test('Lærer gir personlig kode, eleven fortsetter etter omlasting, læreren ser progresjon og kan sperre', async ({ page }) => {
  test.slow();
  const backend = await listening();
  const url = backend.origin + '/Autolab/';
  try {
    await page.goto(url + 'laerer.html');
    await page.getByLabel('Tilgangskode for lærere', { exact: true }).fill(teacherKey);
    await page.getByRole('button', { name: 'Logg inn', exact: true }).click();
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
    for (let index = 0; index < 10; index++) {
      if (await page.locator('#driveAnswer').isVisible()) await page.locator('#driveAnswer').fill('16');
      else await page.locator('#choices label').first().click();
      await page.locator('#submit').click();
    }
    await expect(page.locator('#result')).toBeVisible();
    await expect.poll(() => backend.store.list('events').length).toBeGreaterThanOrEqual(12);
    await page.goto(url + 'prosess.html#kapittel-5');
    await page.getByRole('button', { name: 'Øv', exact: true }).click();
    await page.locator('#driveAnswer').fill('80');
    await page.locator('#submit').click();
    await expect(page.locator('#feedback')).toContainText('Riktig svar');
    await expect.poll(() => backend.store.list('events').some(entry => entry.table === 'Feilanalyse' && entry.row[6] === 'k5')).toBe(true);
    await page.goto(url + 'systemer.html#kapittel-9');
    await expect(page.locator('#student')).toHaveText('QX');
    await page.getByRole('button', { name: 'Øv', exact: true }).click();
    await page.locator('#choices label').first().click();
    await page.locator('#submit').click();
    await expect.poll(() => backend.store.list('events').some(entry =>
      entry.table === 'Feilanalyse' && entry.row[5] === 'systemer' && entry.row[6] === 'k9')).toBe(true);
    for (const item of backend.store.list('events')) expect(item.row.at(-1)).toBe('TEST');
    expect((await page.context().cookies()).find(cookie => cookie.name === 'autolab-student').httpOnly).toBe(true);
    await page.goto(url + 'laerer.html');
    await expect(page.locator('#student-list')).toContainText('1 tester · 1 aktiviteter · 12 svar');
    await page.getByRole('button', { name: 'Sperr elev' }).click();
    await expect(page.locator('#student-list')).toContainText('Sperret');
    await page.goto(url + 'prosess.html#kapittel-1');
    await expect(page).toHaveURL(/prosess\.html#kapittel-1$/);
    await expect(page.getByRole('button', { name: 'Knytt til en klasse' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Øv', exact: true })).toBeVisible();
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
  await page.getByRole('button', { name: 'Knytt til en klasse' }).click();
  await page.getByRole('textbox', { name: 'Initialer', exact: true }).fill(initials);
  await page.getByRole('textbox', { name: 'Klasse', exact: true }).fill(className);
  await page.getByLabel('Personlig tilgangskode', { exact: true }).fill(code);
  await page.getByRole('button', { name: 'Logg inn elev' }).click();
}
