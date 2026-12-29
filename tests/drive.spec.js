const { expect, expectNoOverflow, test } = require('./flow');

const route = '/Autolab/frekvens.html';
const open = (page, chapter) => page.goto(route + '?arbeid=1#kapittel-' + chapter);
const pickChapter = (page, n) => page.locator('[data-chapter="' + n + '"]').click();
const slider = (page, name) => page.getByRole('slider', { name, exact: true });
const button = (page, name) => page.getByRole('button', { name, exact: true });

test('Prosesskrav, EMC og merkeskilt gir forklarende respons', async ({ page }) => {
  await open(page, 1);
  await page.getByLabel('Prosess', { exact: true }).selectOption('lift');
  await expect(page.locator('#applicationResult')).toHaveText('Undersøk hovedbehovet');
  await page.getByLabel('Tiltak', { exact: true }).selectOption('hold');
  await expect(page.locator('#applicationResult')).toHaveText('Treffer hovedbehovet');
  await expect(page.locator('.lab-status')).toContainText('Brems, laststyring og sikkerhet');

  await pickChapter(page, 5);
  await expect(page.locator('#emcRisk')).toHaveText('To mulige støykilder');
  await page.getByLabel('Kabelføring', { exact: true }).selectOption('split');
  await expect(page.locator('#emcRisk')).toHaveText('Én årsak gjenstår');
  await page.getByLabel('Skjerm i øvingsoppsettet').selectOption('good');
  await expect(page.locator('.lab-status')).toContainText('PE er fortsatt');

  await pickChapter(page, 6);
  await expect(page.locator('#plateResult')).toHaveText('Kontroller innstillingene');
  await page.getByLabel('Valgt merkeskiltlinje').selectOption('star');
  await page.getByLabel('Antall poler', { exact: true }).selectOption('4');
  await expect(page.locator('#plateResult')).toHaveText('Samsvarer med øvingsskiltet');
  await expect(page.locator('#plateSpeed')).toHaveText('1 500 o/min');
  await page.getByLabel('Grunnfrekvens for motoren').selectOption('60');
  await expect(page.locator('#plateResult')).toHaveText('Kontroller innstillingene');
  await expectNoOverflow(page);
});

test('U/f har spenningsgrense, og effekt og energibruk stemmer med uavhengige verdier', async ({ page }) => {
  await open(page, 4);
  await expect(page.locator('#ufVoltage')).toHaveText('200 V');
  await expect(page.locator('#ufRatio')).toHaveText('8 V/Hz');
  await expect(page.locator('#ufPower')).toHaveText('1,13 kW');
  await slider(page, 'Frekvens').fill('60');
  await expect(page.locator('#ufVoltage')).toHaveText('400 V');
  await expect(page.locator('#ufRatio')).toHaveText('6,67 V/Hz');
  await expect(page.getByRole('img', { name: /U\/f-kurve/ })).toHaveAccessibleName(/60 Hz/);
  await slider(page, 'Frekvens').press('Home');
  await expect(page.locator('#ufRatio')).toHaveText('Udefinert ved 0 Hz');
  await expect(page.locator('#ufPower')).toHaveText('0 kW');

  await pickChapter(page, 9);
  await expect(page.locator('#energyUse')).toHaveText('20,48 kWh');
  await expect(page.locator('#energyFull')).toHaveText('40 kWh');
  await page.getByLabel('Lasttype', { exact: true }).selectOption('belt');
  await expect(page.locator('#energyUse')).toHaveText('32 kWh');
  await slider(page, 'Relativt turtall').press('End');
  await expect(page.locator('#energyUse')).toHaveText('40 kWh');
  await slider(page, 'Driftstid').press('Home');
  await expect(page.locator('#energyUse')).toHaveText('5 kWh');
  await expectNoOverflow(page);
});

test('PLS og omformer skiller signal, start, rampetid og gjenvinning etter feil', async ({ page }) => {
  await open(page, 8);
  await slider(page, 'Strømsignal').fill('12');
  await expect(page.locator('#plcReference')).toHaveText('25 Hz');
  await expect(page.locator('#plcOutput')).toHaveText('0 Hz');
  await button(page, 'Digital start').click();
  for (const frequency of [10, 20, 25]) {
    await button(page, 'Gå 1 s frem').click();
    await expect(page.locator('#plcOutput')).toHaveText(frequency + ' Hz');
  }
  await expect(page.locator('#plcMotor')).toHaveText('720 o/min');
  await slider(page, 'Strømsignal').fill('0');
  await expect(page.locator('#plcReference')).toHaveText('Utenfor øvingsområdet');
  await button(page, 'Gå 1 s frem').click();
  await expect(page.locator('#plcOutput')).toHaveText('15 Hz');
  await slider(page, 'Strømsignal').fill('16');
  await expect(page.locator('#plcReference')).toHaveText('37,5 Hz');
  await button(page, 'Gå 1 s frem').click();
  await expect(page.locator('#plcOutput')).toHaveText('5 Hz');
  await page.getByLabel('Referansesignal').selectOption('voltage');
  await expect(page.locator('#plcReference')).toHaveText('0 Hz');
  await slider(page, 'Spenningssignal').fill('10');
  await expect(page.locator('#plcReference')).toHaveText('50 Hz');
  await button(page, 'Gå 1 s frem').click();
  await expect(page.locator('#plcOutput')).toHaveText('0 Hz');
  await expectNoOverflow(page);
});

test('Arbeidsordren krever drift, signalfeil og dokumentert gjenvinning', async ({ page }) => {
  await open(page, 12);
  await button(page, 'Kontroller arbeidsordren').click();
  await expect(page.locator('.lab-status')).toContainText('Dokumenter drift');
  await slider(page, 'Strømsignal').fill('12');
  await button(page, 'Digital start').click();
  const advance = button(page, 'Gå 1 s frem');
  for (let i = 0; i < 3; i++) await advance.click();
  await expect(page.locator('#plcOutput')).toHaveText('25 Hz');
  await slider(page, 'Strømsignal').fill('21');
  for (let i = 0; i < 3; i++) await advance.click();
  await slider(page, 'Strømsignal').fill('12');
  await button(page, 'Kontroller arbeidsordren').click();
  await expect(page.locator('.lab-status')).toContainText('signal under 4 mA');
  await button(page, 'Nullstill modell').click();
  await slider(page, 'Strømsignal').fill('12');
  await button(page, 'Digital start').click();
  for (let i = 0; i < 3; i++) await advance.click();
  await slider(page, 'Strømsignal').fill('3');
  for (let i = 0; i < 3; i++) await advance.click();
  await expect(page.locator('#plcOutput')).toHaveText('0 Hz');
  await button(page, 'Kontroller arbeidsordren').click();
  await expect(page.locator('.lab-status')).toContainText('gjenopprettet signal');
  await slider(page, 'Strømsignal').fill('12');
  await expect(page.locator('#plcOutput')).toHaveText('0 Hz');
  await button(page, 'Kontroller arbeidsordren').click();
  await expect(page.locator('.lab-status')).toContainText('gjennomført');
  await expect(page.locator('.lab-log li')).toHaveCount(9);
  await expect(page.locator('.lab-log')).toContainText('Signal falt under 4 mA');
  await expect(page.locator('.lab-log')).toContainText('12 mA tilbake uten ny start');
  await button(page, 'Nullstill modell').click();
  await expect(page.locator('.lab-log li')).toHaveCount(0);
  await expect(page.locator('#plcTime')).toHaveText('0 s');
});

test('Sikkerhetsmodellen og feilbildene krever riktig observasjon', async ({ page }) => {
  await open(page, 10);
  await page.getByLabel('Spenningstilstand').selectOption('checked');
  await expect(page.locator('#safetyResult')).toHaveText('Stans er en driftsfunksjon');
  await page.getByLabel('Hendelse i modellen').selectOption('sto');
  await expect(page.locator('#safetyResult')).toHaveText('Momentfunksjonen er sperret');
  await page.getByLabel('Hendelse i modellen').selectOption('isolated');
  await expect(page.locator('#safetyResult')).toHaveText('Spenningstilstanden må avklares');

  await pickChapter(page, 11);
  await button(page, 'Prøv hypotesen').click();
  await expect(page.locator('.lab-status')).toContainText('hele signalkjeden');
  for (let i = 0; i < 4; i++) await button(page, 'Les neste observasjon').click();
  await expect(button(page, 'Les neste observasjon')).toBeDisabled();
  await button(page, 'Prøv hypotesen').click();
  await expect(page.locator('.lab-status')).toContainText('først skiller lag');
  await page.getByLabel('Første hypotese').selectOption('source');
  await button(page, 'Prøv hypotesen').click();
  await expect(page.locator('.lab-status')).toContainText('passer med observasjonene');
  await page.getByLabel('Symptomscenario').selectOption('shaft');
  await expect(page.locator('.lab-log li')).toHaveCount(0);
  await expectNoOverflow(page);
});

test('MX2 styrer rotasjonsvalg via F004 og viser d003 under drift', async ({ page }) => {
  await page.clock.install();
  await open(page, 7);
  const panel = page.getByRole('group', { name: 'Virtuelt betjeningspanel' });
  const press = name => panel.getByRole('button', { name, exact: true }).click();
  const display = page.locator('#mx2Display');
  await page.getByLabel('Øvingsmodus').selectOption('free');
  await press('CYCLE');
  await press('CYCLE');
  for (let i = 0; i < 3; i++) await press('Øk');
  await expect(display).toHaveText('F004');
  await press('SET');
  await expect(display).toHaveText('00');
  await press('Øk');
  await expect(display).toHaveText('01');
  await press('SET');
  await press('RUN');
  await page.clock.runFor(500);
  await press('SET');
  await press('Reduser');
  await expect(display).toHaveText('01');
  await expect(page.locator('.mx2-message')).toContainText('Stans omformeren');
  await button(page, 'Vis d001 (langt CYCLE)').click();
  await press('CYCLE');
  await press('Øk');
  await expect(display).toHaveText('d003');
  await press('SET');
  await expect(display).toHaveText('REV');
  await press('STOP/RESET');
  await page.clock.runFor(2000);
  await expect(display).toHaveText('STOP');
  await page.reload();
  await page.getByLabel('Øvingsmodus').selectOption('free');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('autolab.frekvens.mx2.v01')));
  expect(saved.F004).toBe(1);
});

test('Pilotresultater beholdes etter lagring av et nytt kapittel', async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => .9999;
    if (!localStorage.getItem('autolab.frekvens.v01')) localStorage.setItem('autolab.frekvens.v01', JSON.stringify([
      { last: 50, best: 75, tests: 2 }, { last: null, best: null, tests: 0 }, { last: 25, best: 25, tests: 1 },
    ]));
  });
  await open(page, 2);
  await expect(page.locator('#progress')).toContainText('Siste test 50 % · Beste 75 %');
  await pickChapter(page, 4);
  await button(page, 'Start mestringstest').click();
  for (const answer of ['Spenningen flater ut og U/f synker.', 'Den dobles.']) {
    await expect(page.locator('#hint')).toBeHidden();
    await page.getByRole('radio', { name: answer, exact: true }).check();
    await button(page, 'Svar og fortsett').click();
  }
  await page.locator('#driveAnswer').fill('628,32');
  await button(page, 'Svar og fortsett').click();
  for (const answer of ['8', '400', 'Om motoren fortsatt kan levere lastens nødvendige moment.', '376,99', '0', 'Omtrent konstant magnetisk fluks.', '2']) {
    if (/^\d/.test(answer)) await page.locator('#driveAnswer').fill(answer);
    else await page.getByRole('radio', { name: answer, exact: true }).check();
    await button(page, 'Svar og fortsett').click();
  }
  await expect(page.locator('#resultTitle')).toHaveText('100 % – God mestring');
  await page.reload();
  await expect(page.locator('#progress')).toContainText('Siste test 100 %');
  await pickChapter(page, 7);
  await expect(page.locator('#progress')).toContainText('Siste test 25 %');
  await pickChapter(page, 2);
  await expect(page.locator('#progress')).toContainText('Beste 75 %');
});
