const { expect, expectNoOverflow, modules, test } = require('./flow');

test('Forsiden og fagmodulene kan nås med tastatur og berøring', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/Autolab/');
  await expect(page.getByRole('heading', { name: 'AutoLab', exact: true })).toBeVisible();

  for (const module of [
    ...Object.values(modules),
    { link: 'Åpne frekvensomformere →', path: 'frekvens.html' },
    { link: 'Åpne prosessinstrumentering →', path: 'prosess.html' },
    { link: 'Åpne systemer og protokoller →', path: 'systemer.html' },
  ]) {
    await expectNoOverflow(page);
    const link = page.getByRole('link', { name: module.link, exact: true });
    if (isMobile) await link.tap();
    else await link.press('Enter');
    const suffix = module.path === 'systemer.html' ? '#kapittel-1' : '';
    await expect(page).toHaveURL('/Autolab/' + module.path + suffix);
    await expect(page.getByRole('heading', { name: 'Start læringen' })).toBeVisible();
    await expectNoOverflow(page);
    const home = page.getByRole('link', { name: '← AutoLab' });
    if (isMobile) await home.tap();
    else await home.press('Enter');
    await expect(page).toHaveURL('/Autolab/');
  }
});
