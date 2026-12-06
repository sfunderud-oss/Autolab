const { expect, expectNoOverflow, test } = require('./flow');

test('Læringsblokker støtter innebygd modell, arbeidsoppdrag og felles mestringstest', async ({ page }) => {
  await page.goto('/Autolab/');
  await page.addStyleTag({ url: '/Autolab/learn.css' });
  await page.addStyleTag({ url: '/Autolab/feedback.css' });
  for (const name of ['learn-ui', 'learn-questions', 'learn-quiz', 'learn-lesson']) {
    await page.addScriptTag({ url: '/Autolab/' + name + '.js' });
  }
  await page.evaluate(() => {
    const main = document.createElement('main');
    document.body.replaceChildren(main);
    const status = document.createElement('p');
    status.id = 'lesson-test-status';
    const root = document.createElement('article');
    main.append(root, status);
    const runtime = { updates: 0, cleanups: 0, inputs: [] };
    const question = AutoLabQuestions.defineQuestion({
      id: 'modell:1', topic: 'Modell', level: 'grunnnivå', prompt: 'Hva er øvre verdi?',
      answer: 100, unit: '%', explanation: 'Skalaen går til 100 %.',
    });
    const chapter = {
      title: 'En interaktiv øvingsmodell',
      objectives: ['Forklar hvordan en innstilling påvirker resultatet.'],
      introduction: 'En tenkt prosess skal reguleres.',
      blocks: [
        { type: 'text', title: 'Virkemåte', paragraphs: ['Modellen viser en tenkt størrelse X_ref.'] },
        { type: 'safety', paragraphs: ['Dette er en øvingsmodell.'] },
        {
          type: 'figure', title: 'Illustrasjon', alt: 'Et illustrert signal',
          src: 'data:image/gif;base64,R0lGODlhAQABAPAAAP///wAAACH5BAAAAAAALAAAAAABAAEAAAICRAEAOw==',
          caption: 'Forenklet fremstilling.',
        },
        {
          type: 'activity', title: 'Veiledet modell', activity: 'range', mode: 'guided',
          instructions: ['Endre innstillingen og les av resultatet.'], config: { value: 25 },
          prompts: { predict: 'Hva forventer du?', observe: 'Hva viste modellen?', explain: 'Hvorfor?' },
        },
        {
          type: 'activity', title: 'Fri utforsking', activity: 'range', mode: 'free',
          config: { value: 40 },
        },
        {
          type: 'task', title: 'Selvstendig arbeidsoppdrag', instructions: ['Finn en egnet verdi.'],
          prompts: { apply: 'Begrunn valget.' },
        },
      ],
      questions: [question],
      sources: [{ title: 'Syntetisk fagkilde', url: '/Autolab/', reference: 'Avsnitt 1' }],
    };
    AutoLabLesson.renderLesson(root, chapter, {
      write: AutoLabUI.textRenderer({ X_ref: ['X', 'ref'] }),
      startAssessment(questions) {
        const test = AutoLabQuiz.createMastery(questions, item => String(item.answer));
        status.textContent = 'Spørsmål ' + test.position.number + ' av ' + test.position.size;
      },
      activities: {
        range(host, { signal, mode, config, readResponses }) {
          const label = document.createElement('label');
          label.textContent = mode === 'guided' ? 'Veiledet innstilling' : 'Fri innstilling';
          const input = document.createElement('input');
          input.type = 'range';
          input.value = config.value;
          const output = document.createElement('output');
          output.textContent = input.value + ' %';
          label.append(input);
          host.append(label, output);
          runtime.inputs.push(input);
          input.addEventListener('input', () => {
            runtime.updates++;
            output.textContent = input.value + ' %';
            status.textContent = readResponses().predict ?? '';
          }, { signal });
          return () => { runtime.cleanups++; };
        },
      },
    });
    window.lessonTest = {
      replace() {
        const oldUpdates = runtime.updates;
        AutoLabLesson.renderLesson(root, { title: 'Neste kapittel' });
        for (const input of runtime.inputs) input.dispatchEvent(new Event('input'));
        return { cleanups: runtime.cleanups, extraUpdates: runtime.updates - oldUpdates };
      },
    };
  });

  await expect(page.locator('article').getByRole('heading')).toHaveText([
    'En interaktiv øvingsmodell', 'Læringsmål', 'Virkemåte', 'Sikkerhet', 'Illustrasjon',
    'Veiledet modell', 'Fri utforsking', 'Selvstendig arbeidsoppdrag', 'Mestringstest',
    'Kilder og avgrensninger',
  ]);
  await expect(page.getByRole('img', { name: 'Et illustrert signal' })).toBeVisible();
  await expect(page.locator('sub')).toHaveText('ref');

  const guided = page.getByRole('region', { name: 'Veiledet modell' });
  await guided.getByLabel(/Forutsi/).fill('Resultatet øker.');
  const slider = guided.getByRole('slider');
  await slider.press('End');
  await expect(guided.getByRole('status')).toHaveText('100 %');
  await expect(page.locator('#lesson-test-status')).toHaveText('Resultatet øker.');
  await slider.press('Home');
  await expect(guided.getByRole('status')).toHaveText('0 %');
  await guided.getByLabel(/Observer/).fill('Modellen viste 0 %.');

  await expect(page.getByRole('slider', { name: 'Fri innstilling' })).toHaveValue('40');
  await page.getByLabel(/Anvend/).fill('Jeg begrunner valget mitt.');
  await expect(page.getByRole('link', { name: 'Syntetisk fagkilde' })).toHaveAttribute('href', '/Autolab/');
  await expectNoOverflow(page);

  await page.getByRole('button', { name: 'Start mestringstest' }).press('Enter');
  await expect(page.locator('#lesson-test-status')).toHaveText('Spørsmål 1 av 1');
  expect(await page.evaluate(() => window.lessonTest.replace())).toEqual({ cleanups: 2, extraUpdates: 0 });
  await expect(page.getByRole('heading', { name: 'Neste kapittel' })).toBeVisible();
  await expect(page.getByRole('slider')).toHaveCount(0);
});
