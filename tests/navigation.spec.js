const { expect, expectNoOverflow, modules, test } = require('./flow');

test('Forsiden og begge fagmodulene kan nås med tastatur og berøring', async ({ page, isMobile }) => {
  await page.goto('/Autolab/');
  await expect(page.getByRole('heading', { name: 'AutoLab', exact: true })).toBeVisible();

  for (const module of Object.values(modules)) {
    await expectNoOverflow(page);
    const link = page.getByRole('link', { name: module.link, exact: true });
    if (isMobile) await link.tap();
    else await link.press('Enter');
    await expect(page).toHaveURL('/Autolab/' + module.path);
    await expect(page.getByRole('heading', { name: 'Start læringen' })).toBeVisible();
    await expectNoOverflow(page);
    const home = page.getByRole('link', { name: '← AutoLab' });
    if (isMobile) await home.tap();
    else await home.press('Enter');
    await expect(page).toHaveURL('/Autolab/');
  }
});
