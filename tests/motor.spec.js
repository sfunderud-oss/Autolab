const {
  advancedKey, chapterButton, checkPractice, completeMastery, expect, expectAtStart,
  expectNoOverflow, findPractice, login, modules, openChapter, openModule, progress,
  startMastery, test,
} = require('./flow');

const moduleUnderTest = modules.motor;
const chapters = [
  {
    basic: 'Finn anleggsdata', advanced: 'Anleggsdata og regelverk',
    prompt: /230\/400 V Δ\/Y-motor på 230 V trefase/, answer: 'Trekant (Δ)',
  },
  {
    basic: 'Beregn motorstrøm', advanced: 'Motorens belastningsstrøm',
    // 7500 W / (√3 × 400 V × 0,89 × 0,82) = 14,833... A
    prompt: /En trefasemotor har følgende data:.*7,5 kW.*Beregn belastningsstrømmen/s,
    answer: '14,83', unit: 'A',
  },
  {
    basic: 'Velg motorvern', advanced: 'Motorvern og start',
    prompt: /merkestrøm.*15 A og direkte start.*innstillingsområde/, answer: '12–18 A',
  },
  {
    basic: 'Velg kabel', advanced: 'Kabel og strømføringsevne',
    // 32 A × 0,87 × 0,80 = 22,272 A
    prompt: /Ukorrigert strømføringsevne.*32 A.*0,87.*Beregn korrigert/s, answer: '22.27', unit: 'A',
  },
  {
    basic: 'Kontroller overbelastning', advanced: 'Overbelastningsbeskyttelse',
    prompt: /22,27 A.*Beregn grensen 1,45/s, answer: '32,29', unit: 'A',
  },
  {
    basic: 'Kontroller kortslutningsvern', advanced: 'Kortslutning og utkobling',
    prompt: /8 kA.*6 kA.*Ingen dokumentert reservebeskyttelse/s, answer: 'Nei',
    extra: { prompt: /218,5 V.*0,8 Ω.*Beregn minste fase/s, answer: '273.13', unit: 'A' },
  },
  {
    basic: 'Beregn spenningsfall', advanced: 'Spenningsfall i drift og start',
    prompt: /Spenningsfall ΔU = 8 V.*400 V.*i prosent/s, answer: '2', unit: '%',
    extra: { prompt: /driftsstrøm.*60 m.*5,6 Ω\/km.*0,08 Ω\/km.*i volt/s, answer: '7,23', unit: 'V' },
  },
  {
    basic: 'Oppsummer og dokumenter', advanced: 'Dokumentasjon og samlet vurdering',
    prompt: /kabel A har tilstrekkelig.*overskrider prosjektert spenningsfallsbudsjett/,
    answer: 'Vurder større tverrsnitt eller annen løsning og regn på nytt',
  },
];

for (const level of ['basic', 'advanced']) {
  for (const [index, chapter] of chapters.entries()) {
    const title = chapter[level];
    const advanced = level === 'advanced';
    test(`Motor ${advanced ? 'videregående' : 'grunnnivå'} – ${title}`, async ({ page }) => {
      await openModule(page, moduleUnderTest);
      await login(page);
      if (advanced) await page.getByRole('button', { name: 'Vis videregående nivå' }).click();
      await expect(page.locator('#chapterList button')).toHaveCount(chapters.length);
      await openChapter(page, moduleUnderTest, title);
      await expect(page.getByRole('heading', { name: 'Hvorfor gjør vi dette?' })).toBeVisible();
      await expect(page.locator(advanced ? '#example' : '#coreExample')).not.toBeEmpty();
      const lesson = page.locator(advanced ? '#advancedLearnExtra' : '#basicLearnExtra');
      await expect(lesson.getByRole('heading', { name: 'Kilder', exact: true })).toBeVisible();
      await expect(lesson.getByRole('link').last()).toHaveAttribute('href', /^https:\/\//);
      await expectNoOverflow(page);

      const target = (advanced && chapter.extra) || chapter;
      await findPractice(page, moduleUnderTest, target, 10);
      if (index === 1) {
        await expect(page.locator('#prompt .question-data')).toContainText('Virkningsgrad');
        await expect(page.locator('#prompt .question-task')).toContainText('Beregn belastningsstrømmen');
        await expect(page.locator('#prompt sub').first()).toBeVisible();
      }
      await checkPractice(page, moduleUnderTest, target);

      await startMastery(page, moduleUnderTest);
      const score = await completeMastery(page, moduleUnderTest, [target]);
      await expect(page.locator('#review li').first()).toContainText(/Ditt svar: .*Fasit:/);
      const key = advanced ? advancedKey : moduleUnderTest.key;
      expect((await progress(page, key))[index]).toEqual({
        count: 1, first: 0, solved: 1, hints: 1, last: score, best: score, tests: 1,
      });
      await page.locator('#retry').click();
      await expect(page.locator('#startTest')).toBeVisible();
      await page.locator(moduleUnderTest.back).click();
      await expect(chapterButton(page, moduleUnderTest, title)).toContainText(`${score} %`);
      await openChapter(page, moduleUnderTest, chapters[(index + 1) % chapters.length][level]);
    });
  }
}

test('Kabeltabeller, tastatur, løsning og omstart av øving', async ({ page }) => {
  await openModule(page, moduleUnderTest, { seed: 2026 });
  await login(page);
  await openChapter(page, moduleUnderTest, 'Velg kabel');

  const table = page.getByText('Oppslagstabeller – finn verdiene selv', { exact: true });
  await expect(page.locator('#basicLearnExtra table')).toHaveCount(3);
  await table.press('Enter');
  await expect(page.locator('#basicLearnExtra table').first()).toBeHidden();
  await table.press('Space');
  await expect(page.locator('#basicLearnExtra table').first()).toBeVisible();

  const check = page.getByRole('button', { name: 'Kontroller oppslag' });
  await check.click();
  await expect(page.locator('.learn-lookup .feedback')).toContainText('sjekk tabellen');
  const fields = page.locator('.learn-lookup input');
  for (const [index, value] of ['32', '0,87', '0.80'].entries()) {
    await fields.nth(index).fill(value);
  }
  await check.press('Enter');
  await expect(page.locator('.learn-lookup .feedback')).toContainText('22,27 A');
  await expectNoOverflow(page);

  await page.getByRole('button', { name: 'Prøv en oppgave →' }).click();
  await expectAtStart(page.locator('#quiz'));
  await page.getByRole('button', { name: 'Vis løsning' }).click();
  await expect(page.locator('#feedback')).toContainText('Løsning:');
  await expect(page.locator('#submit')).toBeDisabled();
  expect((await progress(page, moduleUnderTest.key))[3]).toMatchObject({
    count: 1, solved: 0, first: 0, hints: 1, tests: 0, last: null,
  });
  await page.getByRole('button', { name: 'Neste oppgave →' }).click();
  await expectAtStart(page.locator('#quiz'));
  await page.locator(moduleUnderTest.learn).click();
  await expectAtStart(page.locator('#learn'));
});
