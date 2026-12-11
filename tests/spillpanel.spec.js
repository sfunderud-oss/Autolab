const { expect, expectNoOverflow, test } = require('./flow');
const { listening, teacherKey } = require('../server-tests/fixture');

test('Fabrikkbryterne skiller global adgang og eget klassevalg', async ({ page }) => {
  const backend = await listening();
  try {
    const { token } = await backend.service.teacherLogin({ key: teacherKey });
    await backend.service.createClass(token, { klasse: 'TEST-FABRIKK' });
    const url = backend.origin + '/Autolab/laerer.html';
    await page.goto(url);
    await page.getByLabel('Tilgangskode for lærere').fill(teacherKey);
    await page.getByRole('button', { name: 'Logg inn', exact: true }).click();
    const global = page.locator('#game-global');
    const group = page.locator('#game-class');
    await global.getByLabel('Åpne spillmodus').check();
    await global.getByRole('button').click();
    await expect(global.getByRole('status')).toHaveText('Tillatelsene er lagret.');
    await group.getByLabel('Bruk spillmodus i klassen').check();
    await group.getByRole('button').click();
    await expect(group.getByRole('status')).toContainText('lagret for TEST-FABRIKK');
    await page.reload();
    await expect(group.getByLabel('Bruk spillmodus i klassen')).toBeChecked();
    await expect(group.getByLabel('Delta i konkurranser')).not.toBeChecked();
    await expect(global.getByLabel('Tillat konkurranser')).not.toBeChecked();
    await global.getByLabel('Tillat konkurranser').check();
    await global.getByRole('button').click();
    await expect(global.getByRole('status')).toHaveText('Tillatelsene er lagret.');
    await group.getByLabel('Delta i konkurranser').check();
    await group.getByRole('button').click();
    await page.getByRole('button', { name: 'Vis felles milepæler' }).click();
    await expect(page.locator('#challenge-result')).toContainText('Ingen delbare milepæler');
    await expectNoOverflow(page);
  } finally { await backend.close(); }
});
