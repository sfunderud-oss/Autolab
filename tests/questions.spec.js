const { expect, test } = require('./flow');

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
