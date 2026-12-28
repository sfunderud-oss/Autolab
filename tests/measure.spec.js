const {
  chapterButton, checkPractice, completeMastery, expect, expectNoOverflow,
  findPractice, login, modules, openChapter, openModule, progress,
  startMastery, submit, test,
} = require('./flow');

const moduleUnderTest = modules.measure;

// Fasit utledet fra oppgitte målegrenser, enheter og formler.
const chapters = [
  {
    title: 'Grunnleggende måleteknikk',
    prompt: /målespennet for −20 til 80 °C/, answer: '100', unit: '°C',
    outputs: [['20 °C', '0 % av spenn'], ['30 °C', '25 % av spenn'], ['60 °C', '100 % av spenn']],
  },
  {
    title: 'Analoge signaler',
    prompt: /75 % av 0–10 V/, answer: '7,5', unit: 'V',
    outputs: [['4 mA', '0 V'], ['8 mA', '2,5 V'], ['20 mA', '10 V']],
  },
  {
    title: 'Skalering',
    prompt: /−50 til 150 °C, 14,4 mA/, answer: '80', unit: '°C',
    outputs: [['−50 °C', '4 mA'], ['0 °C', '8 mA'], ['150 °C', '20 mA']],
  },
  {
    title: 'Temperatur',
    prompt: /PT100 ved 100 °C, bruk/, answer: '138.50', unit: 'Ω',
    outputs: [['0 °C', '100 Ω'], ['25 °C', '109,63 Ω'], ['100 °C', '138,5 Ω']],
  },
  {
    title: 'Trykk og nivå',
    prompt: /0–6 bar transmitter, 2 bar/, answer: '9,33', unit: 'mA',
    outputs: [['0 m', '0 kPa'], ['1 m', '9,81 kPa'], ['4 m', '39,24 kPa']],
  },
  {
    title: 'Målenøyaktighet',
    prompt: /Referanse 10 bar, vist 9,8 bar/, answer: '-0.20', unit: 'bar',
    outputs: [['4,8 bar', 'Feil −0,2 bar'], ['4,9 bar', 'Feil −0,1 bar'], ['5,2 bar', 'Feil 0,2 bar']],
  },
  {
    title: 'PLS og målesignaler',
    prompt: /Råverdi 7500 av 10000/, answer: '12', unit: 'bar',
    outputs: [['4 mA', '0 råverdi'], ['8 mA', '2 500 råverdi'], ['20 mA', '10 000 råverdi']],
  },
  {
    title: 'Praktisk feilsøking',
    prompt: /5 bar, 12 mA ved PLS, HMI 0 bar/, answer: 'Råverdi, inngangstype og skalering',
    outputs: [['Reelt 0 bar', 'HMI 0 bar'], ['Reelt 4 bar', 'HMI 2,5 bar'], ['Reelt 16 bar', 'HMI 10 bar']],
  },
];

for (const [index, chapter] of chapters.entries()) {
  test(`${chapter.title} – simulator, øving og mestringstest`, async ({ page }) => {
    await openModule(page, moduleUnderTest);
    await login(page);
    await expect(page.locator('#chapters button')).toHaveCount(chapters.length);
    await openChapter(page, moduleUnderTest, chapter.title);
    await expect(page.locator('#theoryText')).not.toBeEmpty();
    await expect(page.locator('#example')).not.toBeEmpty();
    await expect(page.getByRole('heading', { name: 'Kilder', exact: true })).toBeVisible();
    await expect(page.locator('#measureSources a').first()).toHaveAttribute('href', /^https:\/\//);
    await expectNoOverflow(page);

    const slider = page.getByRole('slider');
    await expect(slider).toHaveValue('50');
    for (const [i, value] of [0, 25, 100].entries()) {
      if (value === 0) await slider.press('Home');
      if (value === 25) await slider.fill('25');
      if (value === 100) await slider.press('End');
      await expect(slider).toHaveValue(String(value));
      await expect(page.locator('#simPct')).toHaveText(`${value} %`);
      await expect(page.locator('#simA')).toHaveText(chapter.outputs[i][0]);
      await expect(page.locator('#simB')).toHaveText(chapter.outputs[i][1]);
    }

    await findPractice(page, moduleUnderTest, chapter, 13);
    await checkPractice(page, moduleUnderTest, chapter);

    await startMastery(page, moduleUnderTest);
    const score = await completeMastery(page, moduleUnderTest, []);
    await expect(page.locator('#review li').first()).toContainText(/Ditt svar: .*Riktig:/);
    expect((await progress(page, moduleUnderTest.key))[index]).toEqual({
      attempted: 1, first: 0, solved: 1, hints: 1, last: score, best: score, tests: 1,
    });
    await page.locator('#retry').click();
    await expect(page.locator('#startTest')).toBeVisible();
    await page.locator(moduleUnderTest.back).click();
    await expect(chapterButton(page, moduleUnderTest, chapter.title)).toContainText(`${score} %`);
    await openChapter(page, moduleUnderTest, chapters[(index + 1) % chapters.length].title);
    await expect(slider).toHaveValue('50');
  });
}

test('Skalering utelater duplikat mellom fast og generert testoppgave', async ({ page }) => {
  // 0,25 og 16 bar gir varianten «0–16 bar, 8 mA. Hva er trykket?».
  // Med trekkingen 0,5 havner varianten blant de ti første.
  await openModule(page, moduleUnderTest, { ordered: true, randomPrefix: [0.2, 0.6, 0.5] });
  await login(page);
  await openChapter(page, moduleUnderTest, 'Skalering');
  await startMastery(page, moduleUnderTest);
  await completeMastery(page, moduleUnderTest, [
    { prompt: /0–16 bar, 8 mA. Hva er trykket/, answer: '4', unit: 'bar' },
  ]);
});

test('Mestringstesten tar imot svar direkte etter en løst øvingsoppgave', async ({ page }) => {
  await openModule(page, moduleUnderTest);
  await login(page);
  const chapter = chapters[0];
  await openChapter(page, moduleUnderTest, chapter.title);
  await findPractice(page, moduleUnderTest, chapter, 13);
  await submit(page, moduleUnderTest, chapter);
  await expect(page.locator('#submit')).toBeDisabled();

  await startMastery(page, moduleUnderTest);
  await submit(page, moduleUnderTest);
  await expect(page.locator('#counter')).toHaveText('Spørsmål 2 av 10');
});

test('Løsningsoppslag gir metodehjelp uten å registrere selvstendig mestring', async ({ page }) => {
  await openModule(page, moduleUnderTest);
  await login(page);
  await openChapter(page, moduleUnderTest, chapters[2].title);
  await findPractice(page, moduleUnderTest, chapters[2], 13);
  await page.locator('#hint').click();
  await expect(page.locator('#feedback')).toContainText('negative starttemperaturen');
  await expect(page.locator('#feedback')).not.toContainText('80 °C');
  await page.locator('#solution').press('Enter');
  await expect(page.locator('#feedback')).toContainText('Løsning: 80 °C');
  await expect(page.locator('#submit')).toBeDisabled();
  expect((await progress(page, moduleUnderTest.key))[2]).toMatchObject({
    attempted: 1, first: 0, hints: 1, solved: 0, tests: 0,
  });
  await startMastery(page, moduleUnderTest);
  await expect(page.locator('#solution')).toBeHidden();
  await expect(page.locator('#feedback')).toBeEmpty();
});
