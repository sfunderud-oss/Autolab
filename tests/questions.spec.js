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
    id: 'test:1:variant:Finn måleverdien.', answer: -2.5, unit: 'V', choices: null,
  });
  expect(sample.authored.source).toEqual({ title: 'Syntetisk referanse', reference: 'Avsnitt 1' });
});
