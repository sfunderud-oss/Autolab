const {
  advancedKey, chapterButton, completeMastery, expect, expectNoOverflow, initials,
  login, modules, openChapter, openModule, progress, startMastery, submit, test,
} = require('./flow');

const otherInitials = 'XZ';

test('Måleteknikk lagrer siste og beste score, og forkaster en avbrutt test', async ({ page }) => {
  const module = modules.measure;
  const title = 'Grunnleggende måleteknikk';
  // De ti faste oppgavene i første kapittel, kontrollert med enhetsomregning,
  // intervallregning og definisjoner. Testen matcher tekst, uavhengig av rekkefølge.
  const targets = [
    { prompt: /målespennet for −20 til 80/, answer: '100', unit: '°C' },
    { prompt: /målespennet for 2–12 bar/, answer: '10', unit: 'bar' },
    { prompt: /nedre målegrense for −50 til 150/, answer: '-50', unit: '°C' },
    { prompt: /øvre målegrense for 0–16 bar/, answer: '16', unit: 'bar' },
    { prompt: /enhet brukes for elektrisk strøm/, answer: 'A' },
    { prompt: /Hva gjør en sensor/, answer: 'Registrerer en fysisk størrelse' },
    { prompt: /Hva gjør en transmitter/, answer: 'Omformer målingen til et egnet signal' },
    { prompt: /mA er 0,012 A/, answer: '12', unit: 'mA' },
    { prompt: /kPa er 1 bar/, answer: '100', unit: 'kPa' },
    { prompt: /andel av området 20–60 °C er 30/, answer: '25', unit: '%' },
  ];

  await openModule(page, module, { ordered: true });
  await login(page);
  await openChapter(page, module, title);
  await startMastery(page, module);
  await page.locator('#submit').click();
  await expect(page.locator('#feedback')).toContainText('Mangler svar');
  await expect(page.locator('#counter')).toHaveText('Spørsmål 1 av 10');
  await submit(page, module, targets[0]);

  page.once('dialog', dialog => dialog.dismiss());
  await page.locator(module.back).click();
  await expect(page.locator('#counter')).toHaveText('Spørsmål 2 av 10');
  page.once('dialog', dialog => dialog.accept());
  await page.locator(module.back).click();
  await expect(chapterButton(page, module, title)).toContainText('Ikke testet');
  expect((await progress(page, module.key))[0]).toMatchObject({ last: null, best: null, tests: 0 });

  await openChapter(page, module, title);
  await startMastery(page, module);
  expect(await completeMastery(page, module, targets)).toBe(100);
  await expect(page.locator('#resultTitle')).toContainText('God mestring');

  await page.locator('#retry').click();
  await page.locator('#startTest').click();
  expect(await completeMastery(page, module, targets, { wrong: true })).toBe(0);
  await expect(page.locator('#resultTitle')).toContainText('Trenger mer øving');
  expect((await progress(page, module.key))[0]).toEqual({
    attempted: 0, first: 0, solved: 0, hints: 0, last: 0, best: 100, tests: 2,
  });

  await page.reload();
  await expect(page.locator('#student')).toHaveText(initials);
  await expect(chapterButton(page, module, title)).toContainText('0 %');
  await page.getByRole('button', { name: 'Bytt elev' }).click();
  await expect(page.getByLabel('Fornavn')).toBeFocused();
  await page.reload();
  await login(page, otherInitials);
  await expect(chapterButton(page, module, title)).toContainText('Ikke testet');
  await page.getByRole('button', { name: 'Bytt elev' }).click();
  await login(page);
  await openChapter(page, module, title);
  await expect(page.locator('#stats')).toContainText('beste: 100 %');
});

test('Eksisterende lokal progresjon leses separat per modul, nivå og initialer', async ({ page }) => {
  await openModule(page, modules.motor);
  const startingData = {
    [modules.measure.key]: { attempted: 3, solved: 2, first: 1, last: 60, best: 80 },
    [modules.motor.key]: { count: 4, solved: 3, first: 2, last: 70, best: 80 },
    [advancedKey]: { count: 6, solved: 5, first: 4, last: 90, best: 100 },
  };
  await page.evaluate(({ startingData, initials }) => {
    for (const [key, oldRecord] of Object.entries(startingData)) {
      const chapters = Array.from({ length: 8 }, () => ({}));
      chapters[0] = oldRecord;
      localStorage.setItem(key + initials, JSON.stringify(chapters));
    }
  }, { startingData, initials });

  await login(page, initials.toLowerCase());
  await expect(chapterButton(page, modules.motor, 'Finn anleggsdata')).toContainText('70 %');

  await openChapter(page, modules.motor, 'Finn anleggsdata');
  await startMastery(page, modules.motor);
  await submit(page, modules.motor);
  page.once('dialog', dialog => dialog.dismiss());
  await page.locator(modules.motor.learn).click();
  await expect(page.locator('#counter')).toHaveText('Spørsmål 2 av 10');
  page.once('dialog', dialog => dialog.accept());
  await page.locator(modules.motor.learn).click();
  await expect(page.locator('#learn')).toBeVisible();
  expect((await progress(page, modules.motor.key))[0]).toMatchObject({ last: 70, best: 80, tests: 0 });

  await page.getByRole('button', { name: 'Alle kapitler' }).click();
  await page.getByRole('button', { name: 'Vis videregående nivå' }).click();
  await expect(chapterButton(page, modules.motor, 'Anleggsdata og regelverk')).toContainText('90 %');
  await page.reload();
  await expect(page.getByLabel(/^Fornavn/)).toHaveValue(initials[0]);
  await expect(page.getByLabel(/^Etternavn/)).toHaveValue(initials[1]);
  await page.getByRole('button', { name: 'Start / fortsett' }).click();
  await expect(chapterButton(page, modules.motor, 'Finn anleggsdata')).toContainText('70 %');
  await page.getByRole('button', { name: 'Bytt elev' }).click();
  await login(page, otherInitials);
  await expect(chapterButton(page, modules.motor, 'Finn anleggsdata')).toContainText('Ikke testet');
  await page.getByRole('button', { name: 'Vis videregående nivå' }).click();
  await expect(chapterButton(page, modules.motor, 'Anleggsdata og regelverk')).toContainText('Ikke testet');

  await page.getByRole('link', { name: '← AutoLab' }).click();
  await expect(page).toHaveURL('/Autolab/');
  await page.getByRole('link', { name: modules.measure.link }).click();
  await login(page);
  await expect(chapterButton(page, modules.measure, 'Grunnleggende måleteknikk')).toContainText('60 %');
  await openChapter(page, modules.measure, 'Grunnleggende måleteknikk');
  await expect(page.locator('#stats')).toContainText('2 løst / 3 forsøkt');
  await expect(page.locator('#stats')).toContainText('beste: 80 %');

  for (const [key, value] of Object.entries(startingData)) {
    expect((await progress(page, key))[0]).toMatchObject(value);
  }
});

for (const [name, module] of Object.entries(modules)) {
  test(`${name === 'measure' ? 'Måleteknikk' : 'Motor'} fungerer når nettleseren sperrer lokal lagring`, async ({ page }) => {
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException('Lagring sperret', 'SecurityError');
      };
    });
    await openModule(page, module);
    await expectNoOverflow(page);

    await page.getByLabel(/^Fornavn/).fill('1');
    await page.getByLabel(/^Etternavn/).fill('2');
    await page.getByRole('button', { name: 'Start / fortsett' }).click();
    await expect(page.getByRole('alert')).toHaveText('Skriv én bokstav i hvert felt.');
    await login(page);
    await expect(page.locator('#storage')).toContainText(/lagring utilgjengelig/i);
    await openChapter(page, module, name === 'measure' ? 'Grunnleggende måleteknikk' : 'Finn anleggsdata');
    await page.locator(module.practice).click();
    await page.getByRole('button', { name: 'Hint', exact: true }).click();
    await expect(page.locator('#feedback')).toBeVisible();
    expect(await progress(page, module.key)).toBeNull();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Start læringen' })).toBeVisible();
  });
}
