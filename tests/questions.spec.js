const { expect, expectNoOverflow, login, test } = require('./flow');

test('Felles oppgaveskjema beholder fasit, metadata og rekkefølgen i fagbanken', async ({ page }) => {
  await page.goto('/Autolab/motorvern.html');
  const sample = await page.evaluate(() => {
    const { defineQuestion, legacyQuestion, prepareQuestion } = AutoLabQuestions;
    const fixed = ['Velg B.', ['A', 'B', 'C'], 1, 'B er riktig.'];
    const variant = ['Finn måleverdien.', -2.5, 'V', 'Verdien er negativ.'];
    const metadata = {
      bankId: 'test:1', topic: 'Syntetisk tema', level: 'grunnnivå',
      originals: [fixed], hint: { text: 'Bruk oppgitt metode.' },
    };
    const choice = legacyQuestion(fixed, metadata);
    const number = legacyQuestion(variant, metadata);
    const source = { title: 'Syntetisk referanse', reference: 'Avsnitt 1' };
    const authored = defineQuestion({ ...number, id: 'forfattet:1', source });
    const prepared = prepareQuestion(choice);
    return { choice, number, authored, order: prepared.choiceOrder, original: fixed[1] };
  });
  expect(sample.choice).toMatchObject({
    id: 'test:1:1', topic: 'Syntetisk tema', level: 'grunnnivå', prompt: 'Velg B.',
    answer: 1, unit: '', explanation: 'B er riktig.', source: null,
    hint: { text: 'Bruk oppgitt metode.' },
  });
  expect(sample.choice.choices[sample.choice.answer]).toBe('B');
  expect([...sample.order].sort()).toEqual([0, 1, 2]);
  expect(sample.original).toEqual(['A', 'B', 'C']);
  expect(sample.number).toMatchObject({
    id: 'test:1:variant:1', answer: -2.5, unit: 'V', choices: null,
  });
  expect(sample.authored.source).toEqual({ title: 'Syntetisk referanse', reference: 'Avsnitt 1' });
});

test('Alle kapitler har varierte øvingsoppgaver og metodehjelp til hver fasit', async ({ page }) => {
  for (const [file, count] of [['frekvens', 12], ['prosess', 13], ['systemer', 9]]) {
    await page.goto('/Autolab/' + file + '.html');
    const chapters = await page.evaluate(name => {
      if (name === 'frekvens') return DriveLessons;
      if (name === 'prosess') return ProcessLessons;
      return SystemLessons;
    }, file);
    expect(chapters).toHaveLength(count);
    for (const chapter of chapters) {
      expect(new Set(chapter.practice.map(row => row.prompt)).size, chapter.title).toBeGreaterThanOrEqual(3);
      expect(chapter.questions, chapter.title).toHaveLength(file === 'systemer' ? 15 : 10);
      const ids = new Set();
      for (const question of [...chapter.practice, ...chapter.questions]) {
        expect(ids.has(question.id), question.id).toBe(false);
        ids.add(question.id);
        expect(question.hint?.text, question.id).toMatch(/\S/);
        expect(question.explanation, question.id).toMatch(/\S/);
        if (question.choices) expect(question.choices[question.answer], question.id).toMatch(/\S/);
        else expect(Number.isFinite(question.answer), question.id).toBe(true);
      }
    }
  }
});

test('Måleteknikk og begge motornivåene har hint, forklaring og gyldig fasit på alle faste spørsmål', async ({ page }) => {
  await page.goto('/Autolab/maaleteknikk.html');
  const measure = await page.evaluate(() => chapters.map(chapter => chapter.questions));
  await page.goto('/Autolab/motorvern.html');
  const motor = await page.evaluate(() => [basicChapters, advancedChapters].map(bank => bank.map(chapter => chapter.qs)));
  const expected = [20 + 0.75 * 40, 0.012 * 250, 2 + (8 - 4) / 16 * 12, (111.55 - 100) / 0.385,
    (49.62 - 20.19) / 9.81, (18 - 2) * 0.005, (5000 - 2000) / 8000 * 16, (16 - 4) / 16 * 16 - 7.5];
  for (const [index, bank] of [measure, ...motor].entries()) {
    expect(bank).toHaveLength(8);
    for (const [chapter, rows] of bank.entries()) {
      expect(rows).toHaveLength(index === 0 ? 11 : 7);
      if (index === 0) expect(rows[10][1]).toBeCloseTo(expected[chapter], 8);
      for (const [prompt, value, key, explanation, hint] of rows) {
        expect(hint, prompt).toMatch(/\S/);
        expect(explanation, prompt).toMatch(/\S/);
        if (Array.isArray(value)) expect(value[key], prompt).toMatch(/\S/);
        else expect(Number.isFinite(value), prompt).toBe(true);
      }
    }
  }
});

test('Fasit i de utvidede testene følger oppgitte måleområder, enheter og driftsdata', async ({ page }) => {
  const expected = {
    frekvens: [
      [[0.6 * 20, 'm']],
      [[1200 * 4 / 120, 'Hz'], [100 * (1 - 1440 / 1500), '%'], [3 * 2, 'poler'], [120 * 30 / 4 * .97, 'o/min']],
      [[1000 / 50, 'ms'], [Math.round(Math.SQRT2 * 400), 'V']],
      [[400 / 50, 'V/Hz'], [Math.min(8 * 60, 400), 'V'], [12 * 2 * Math.PI * 300 / 60, 'W'], [0, 'W'], [10 / 5, 'ganger']],
      [],
      [[Math.round(400 / Math.sqrt(3)), 'V'], [120 * 50 / 4 - 1450, 'o/min']],
      [[(45 - 15) / 60 * 12, 's'], [2 / 8 * 50, 'Hz']],
      [[4 + 16 * 30 / 50, 'mA'], [7.5 / 10 * 60, 'Hz'], [4 / 20 * 50, 'Hz'], [(40 - 10) / 6, 'Hz/s']],
      [[100 * .8 ** 3, '%'], [8 * .5 ** 3, 'kW'], [(6 - 4.5) * 8, 'kWh']],
      [],
      [[50 * 4 / 10 - 16, 'Hz']],
      [[(16 - 4) / 16 * 50, 'Hz'], [25 - .5 - 24.3, 'Hz']],
    ],
    prosess: [
      [[2 + 8 * .5, 'bar'], [4 + 16 * 25 / 100, 'mA'], [(14 - 8) / 16 * 4, 'm']],
      [[(9 - 7) * 30, 'L'], [5, 'L/s'], [.6 / 2, 'm']],
      [[55 - 62, 'prosentpoeng'], [40 - 2 * 5, '%'], [2 * 3 * 5 / 30, 'prosentpoeng']],
      [[12.8 - 14, 'mA'], [26 - 17, 's']],
    ],
  };
  for (const [module, answers] of Object.entries(expected)) {
    await page.goto('/Autolab/' + module + '.html');
    const chapters = await page.evaluate(name => name === 'frekvens' ? DriveLessons : ProcessLessons, module);
    for (const [index, pairs] of answers.entries()) {
      const chapter = chapters.find(item => item.number === index + 1);
      const kept = module === 'frekvens' && [2, 3, 7].includes(chapter.number) ? 4 : 3;
      const numeric = chapter.questions.slice(kept).filter(q => !q.choices);
      expect(numeric, chapter.title).toHaveLength(pairs.length);
      for (const [i, [answer, unit]] of pairs.entries()) {
        expect(numeric[i].prompt, numeric[i].id).toContain('\n\n');
        expect(numeric[i].answer, numeric[i].id).toBeCloseTo(answer, 2);
        expect(numeric[i].unit, numeric[i].id).toBe(unit);
      }
    }
  }
});

test('Minustast før og etter tallet i alle fagmoduler', async ({page, isMobile}) => {
  test.slow();
  await page.addInitScript(() => { Math.random = () => .9999; });
  await page.goto('/Autolab/');
  await login(page);
  for (const [module,chapter,tab] of [
    ['maaleteknikk','#chapters button','tab'], ['motorvern','#chapterList button','mode'],
    ['prosess','[data-chapter="1"]','view'], ['frekvens','[data-chapter="8"]','view'],
    ['systemer','[data-chapter="1"]','view'],
  ]) {
    await page.goto('/Autolab/' + module + '.html');
    await page.locator(chapter).first().click();
    await page.locator('[data-' + tab + '="practice"]').click();
    const input = page.locator('#quiz input[inputmode=decimal]');
    const sign = page.locator('#quiz').getByRole('button',{name:'Bytt fortegn'});
    for (let i=0; i<12 && !await input.isVisible(); i++) {
      await expect(sign).toBeHidden();
      await page.locator('#next').click();
    }
    await expect(sign).toHaveText('−');
    if (isMobile) await sign.tap();
    else await sign.press('Enter');
    await expect(input).toBeFocused();
    await page.keyboard.insertText('0,2');
    await expect(input).toHaveValue('-0,2');
    await sign.click();
    await expect(input).toHaveValue('0,2');
    await sign.click();
    await expect(input).toHaveValue('-0,2');
    await expectNoOverflow(page);
    await expect(page.locator('#feedback')).toBeEmpty();
  }
});

test('Negativ målefeil kan besvares med komma og minustast', async ({page}, testInfo) => {
  await page.goto('/Autolab/maaleteknikk.html');
  await login(page);
  await page.locator('#chapters button').nth(5).click();
  await page.locator('[data-tab="practice"]').click();
  for (let i=0; i<20 && !(await page.locator('#prompt').textContent()).includes('vist 9,8 bar'); i++) {
    await page.locator('#next').click();
  }
  await expect(page.locator('#prompt')).toContainText('vist 9,8 bar');
  const sign = page.getByRole('button',{name:'Bytt fortegn'});
  await page.locator('#answer').fill('0,2');
  await sign.click();
  await testInfo.attach('minus', {body:await page.locator('#quiz').screenshot(),contentType:'image/png'});
  await page.keyboard.press('Enter');
  await expect(page.locator('#answer')).toHaveClass('answer-correct');
  await expect(sign).toBeHidden();
});
