const { expect, expectAtStart, expectNoOverflow, test } = require('./flow');

const route = '/Autolab/frekvens.html';
const chapter = (page, number) => page.locator('[data-chapter="' + number + '"]');
const display = page => page.locator('#mx2Display');
const key = (page, name) => page.getByRole('group', { name: 'Virtuelt betjeningspanel' }).getByRole('button', { name, exact: true });
const press = (page, name) => key(page, name).click();

async function openPilot(page, number) {
  await page.goto(route + (number ? '#kapittel-' + number : ''));
  await expect(page.getByRole('heading', { level: 1, name: 'Frekvensomformere' })).toBeVisible();
}

async function setValue(page, code, increments, expected, save = true) {
  await expect(display(page)).toHaveText(code);
  await press(page, 'SET');
  for (let index = 0; index < Math.abs(increments); index++) await press(page, increments < 0 ? 'Reduser' : 'Øk');
  await expect(display(page)).toHaveText(expected);
  if (save) {
    await press(page, 'SET');
    await expect(display(page)).toHaveText(code);
  }
}

async function openGroup(page, target) {
  await page.getByRole('button', { name: 'Vis d001 (langt CYCLE)' }).click();
  await press(page, 'CYCLE');
  await press(page, 'CYCLE');
  if (target === 'A001') await press(page, 'CYCLE');
  await expect(display(page)).toHaveText(target);
}

test('Forsiden åpner alle kapitlene, med tastatur og kilder sist', async ({ page, isMobile }) => {
  await page.goto('/Autolab/');
  await page.getByRole('link', { name: 'Åpne frekvensomformere →' }).press('Enter');
  await expect(page).toHaveURL(route);
  if (isMobile) await page.setViewportSize({ width: 320, height: 640 });
  await expectNoOverflow(page);
  await expect(page.locator('[data-chapter]')).toHaveCount(12);
  await expect(chapter(page, 1)).toHaveAttribute('aria-pressed', 'true');
  for (const number of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1]) {
    await chapter(page, number).press('Enter');
    await expect(chapter(page, number)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#learn > h2')).toHaveText(new RegExp('Kapittel ' + number));
    await expectAtStart(page.locator('#learn'));
    await expect(page.locator('#learn > section').last()).toHaveAttribute('aria-label', 'Kilder og avgrensninger');
    await expect(page.getByRole('link', { name: /Omron 3G3MX2 User’s Manual/ }).first()).toHaveAttribute('href', /files\.omron\.eu/);
    await expectNoOverflow(page);
  }
  await page.evaluate(() => { location.hash = '#kapittel-3'; });
  await expect(chapter(page, 3)).toHaveAttribute('aria-pressed', 'true');
  await expectAtStart(page.locator('#learn'));
  await page.getByRole('link', { name: '← AutoLab' }).press('Enter');
  await expect(page).toHaveURL('/Autolab/');
});

test('Motoren følger frekvens, poltall og sakking, inkludert modellgrensene', async ({ page }) => {
  await openPilot(page, 2);
  const frequency = page.getByRole('slider', { name: 'Frekvens', exact: true });
  const slip = page.getByRole('slider', { name: 'Sakking', exact: true });
  const poles = page.getByLabel('Poltall', { exact: true });
  const synchronous = page.locator('#motorSync');
  const rotor = page.locator('#motorSpeed');
  await expect(synchronous).toHaveText('1 500 o/min');
  await expect(rotor).toHaveText('1 440 o/min');
  await expect(page.locator('#motorGap')).toHaveText('60 o/min');

  await frequency.fill('25');
  await expect(synchronous).toHaveText('750 o/min');
  await expect(rotor).toHaveText('720 o/min');
  await poles.selectOption('8');
  await expect(synchronous).toHaveText('375 o/min');
  await slip.press('Home');
  await expect(rotor).toHaveText('375 o/min');
  await slip.press('End');
  await expect(rotor).toHaveText('330 o/min');

  await frequency.press('Home');
  await expect(synchronous).toHaveText('0 o/min');
  await expect(rotor).toHaveText('0 o/min');
  await expect(page.locator('.motor-visual')).toHaveAttribute('data-stopped', 'true');
  await frequency.press('End');
  await poles.selectOption('2');
  await expect(synchronous).toHaveText('3 600 o/min');
  await expect(rotor).toHaveText('3 168 o/min');
  await expect(page.locator('#learn .technical-symbol sub').first()).toHaveText('s');
  await expectNoOverflow(page);
});

test('Blokkmodellen skiller nettfrekvens, likerettet spenning, DC, PWM og strøm', async ({ page, isMobile }) => {
  await openPilot(page, 3);
  const chain = page.getByRole('group', { name: 'Trinn i energiflyten' });
  await expect(page.getByRole('img', { name: /Vekselspenning, 50 Hz/ })).toBeVisible();
  await expect(page.locator('#busVoltage')).toHaveText('ca. 566 V');
  await page.getByLabel('Inngang, linjespenning').selectOption('230');
  await expect(page.locator('#busVoltage')).toHaveText('ca. 325 V');
  await chain.getByRole('button', { name: 'Likeretter', exact: true }).press('Enter');
  await expect(page.getByRole('img', { name: /Sekspulset likerettet spenning/ })).toBeVisible();
  await chain.getByRole('button', { name: 'DC-mellomkrets' }).click();
  await expect(page.getByRole('img', { name: /Jevnere DC-spenning med rippel/ })).toBeVisible();

  const pwm = chain.getByRole('button', { name: 'Vekselretter og PWM' });
  if (isMobile) await pwm.tap();
  else await pwm.press('Enter');
  await expect(pwm).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('img', { name: /PWM-utgang, pulsformet linjespenning/ })).toBeVisible();
  await expect(page.getByRole('img', { name: /Glatt spenningsgrunnkomponent, 25 Hz/ })).toBeVisible();
  const slider = page.getByRole('slider', { name: 'Utgangsfrekvens' });
  await slider.press('Home');
  await expect(page.getByRole('img', { name: /motorstrøm med liten svitsjerippel, 10 Hz/ })).toBeVisible();
  await slider.press('End');
  await expect(page.getByRole('img', { name: /motorstrøm med liten svitsjerippel, 60 Hz/ })).toBeVisible();
  await expect(page.locator('#gridFrequency')).toHaveText('50 Hz');
  await expect(page.locator('#driveFrequency')).toHaveText('60 Hz');
  await expect(page.locator('.model-explanation')).toContainText('induktans');
  await expectNoOverflow(page);
});

test('MX2 veileder lokal start, SET, CYCLE og utgangsfrekvens med rampene fra manualen', async ({ page }) => {
  await page.clock.install();
  await openPilot(page, 7);
  await expect(page.getByText(/Kontroll mot skolens komplette modellnummer og panel er foreløpig/)).toBeVisible();
  await expect(display(page)).toHaveText('0.00');
  await press(page, 'RUN');
  await expect(page.getByRole('status', { name: '' }).filter({ hasText: 'RUN-tasten er av' })).toBeVisible();

  await openGroup(page, 'A001');
  await setValue(page, 'A001', 1, '02');
  await expect(page.getByLabel('RUN-tast av', { exact: true })).toBeVisible();
  await press(page, 'Øk');
  await setValue(page, 'A002', 1, '02');
  await expect(page.getByLabel('RUN-tast på', { exact: true })).toBeVisible();

  await openGroup(page, 'F001');
  await setValue(page, 'F001', 5, '25.00');
  await key(page, 'CYCLE').focus();
  await page.keyboard.down('Space');
  await page.clock.runFor(1050);
  await page.keyboard.up('Space');
  await expect(display(page)).toHaveText('0.00');

  await press(page, 'RUN');
  await page.clock.runFor(1200);
  await expect.poll(async () => Number(await display(page).textContent())).toBeGreaterThan(0);
  await expect.poll(async () => Number(await display(page).textContent())).toBeLessThan(25);
  await page.clock.runFor(1500);
  await expect(display(page)).toHaveText('25.00');
  await press(page, 'STOP/RESET');
  await page.clock.runFor(1300);
  await expect.poll(async () => Number(await display(page).textContent())).toBeGreaterThan(0);
  await page.clock.runFor(3000);
  await expect(display(page)).toHaveText('0.00');
  await page.getByRole('button', { name: 'Kontroller arbeidsoppdrag' }).click();
  await expect(page.locator('.mx2-message')).toContainText('Oppdraget er gjennomført');
  await expectNoOverflow(page);
});

test('Fri MX2-øving skiller lagret, aktiv og avbrutt innstilling ved omstart og omlasting', async ({ page }) => {
  await openPilot(page, 7);
  await page.getByLabel('Øvingsmodus').selectOption('free');
  await openGroup(page, 'F001');
  await setValue(page, 'F001', 1, '21.00', false);
  await expect(page.locator('#mx2-reference')).toHaveText('21 Hz fra F001');
  await press(page, 'CYCLE');
  await expect(page.locator('.mx2-message')).toContainText('ikke lagret');
  await page.getByRole('button', { name: 'Simulert omstart' }).click();
  await expect(page.locator('#mx2-reference')).toHaveText('20 Hz fra F001');
  await openGroup(page, 'F001');
  await setValue(page, 'F001', 2, '22.00');
  await expect(page.locator('#mx2-storage')).toHaveText('F001 = 22 Hz');

  await openGroup(page, 'A001');
  await setValue(page, 'A001', -1, '01', false);
  await expect(page.locator('#mx2-reference')).toHaveText('22 Hz fra F001');
  await press(page, 'CYCLE');
  await page.reload();
  await page.getByLabel('Øvingsmodus').selectOption('free');
  await expect(page.locator('#mx2-reference')).toHaveText('22 Hz fra F001');
  await expect(display(page)).toHaveText('0.00');

  await openGroup(page, 'A001');
  await setValue(page, 'A001', -1, '01');
  await press(page, 'RUN');
  await expect(page.locator('#mx2-runMode')).toHaveText('Startkommando · 0 Hz');
  await expect(page.getByLabel('RUN av', { exact: true })).toBeVisible();
  await expect(page.locator('#mx2Output')).toHaveText('0 Hz ut');
});

test('Selvstendig MX2-oppdrag krever lagrede kilder og ramper, kjøring og omstart', async ({ page }) => {
  await page.clock.install();
  await openPilot(page, 7);
  await page.getByLabel('Øvingsmodus').selectOption('independent');
  const verify = page.getByRole('button', { name: 'Kontroller arbeidsoppdrag' });
  await verify.click();
  await expect(page.locator('.mx2-message')).toContainText('valgt og lagret');
  await openGroup(page, 'A001');
  await setValue(page, 'A001', 1, '02');
  await press(page, 'Øk');
  await setValue(page, 'A002', 1, '02');
  await openGroup(page, 'F001');
  await setValue(page, 'F001', 15, '30.00');
  await press(page, 'Øk');
  await setValue(page, 'F002', 1, '6.00');
  await press(page, 'Øk');
  await setValue(page, 'F003', -1, '4.00');
  await page.getByRole('button', { name: 'Vis d001 (langt CYCLE)' }).click();
  await press(page, 'RUN');
  await page.clock.runFor(3800);
  await expect(display(page)).toHaveText('30.00');
  await press(page, 'STOP/RESET');
  await page.clock.runFor(2600);
  await expect(display(page)).toHaveText('0.00');
  await verify.click();
  await expect(page.locator('.mx2-message')).toContainText('simulert omstart');
  await page.getByRole('button', { name: 'Simulert omstart' }).click();
  await verify.click();
  await expect(page.locator('.mx2-message')).toContainText('Oppdraget er gjennomført');
});

test('Øving viser oppgavespesifikt hint, feil og løsning før neste oppgave', async ({ page }) => {
  await openPilot(page, 2);
  await page.getByRole('button', { name: 'Øv', exact: true }).click();
  await expectAtStart(page.locator('#quiz'));
  await page.getByRole('button', { name: 'Hint', exact: true }).click();
  await expect(page.locator('#feedback')).toContainText('er p antall poler');
  await expect(page.locator('#feedback')).not.toContainText('800');
  await page.locator('#driveAnswer').fill('400');
  await page.locator('#driveAnswer').press('Enter');
  await expect(page.locator('#feedback')).toHaveAttribute('data-state', 'wrong');
  await page.locator('#driveAnswer').fill('800');
  await page.locator('#driveAnswer').press('Enter');
  await expect(page.locator('#feedback')).toContainText('Riktig svar!');
  await expect(page.getByRole('button', { name: 'Neste oppgave →' })).toBeInViewport();
  await page.getByRole('button', { name: 'Neste oppgave →' }).click();
  await expectAtStart(page.locator('#quiz'));
  await page.getByRole('button', { name: 'Vis løsning' }).click();
  await expect(page.locator('#feedback')).toContainText('1 425 o/min');
});

const tests = [
  { number: 2, answers: ['1000', '720', 'Akselturtallet synker litt og sakkingen øker.', 'Det faktiske akselturtallet.',
    '40', '4', 'Det halveres.', '6', 'Relativ bevegelse induserer strøm i rotoren.', '873'] },
  { number: 3, answers: ['Den lagrer energi og gjør likespenningen jevnere.', '2', 'PWM-spenningen har raske pulser.', 'Den forblir 50 Hz.',
    'Likeretter → mellomkrets → vekselretter.', '20', 'Andelen av perioden med innkoblet spenning.', 'Induktansen i viklingene motvirker raske strømendringer.', '566', 'Grunnfrekvensen til motorspenningen.'] },
  { number: 7, answers: ['d001', 'Frekvensreferansen, mens startkommandoen kommer fra terminal.', '2,4', 'Displayverdien gir ingen bekreftelse på elektrisk frakobling.',
    'A001 = 02 og A002 = 02.', 'SET.', 'd003.', '6', '12,5', 'Hvilken frekvenskilde A001 velger.'] },
];

for (const { number, answers } of tests) {
  test('Kapittel ' + number + ' gjennomfører og lagrer en mestringstest fra læringsmotoren', async ({ page }) => {
    await page.addInitScript(() => { Math.random = () => .9999; });
    await openPilot(page, number);
    await page.getByRole('button', { name: 'Start mestringstest', exact: true }).click();
    await expect(page.locator('#counter')).toHaveText('Spørsmål 1 av 10');
    const cancel = page.waitForEvent('dialog').then(dialog => dialog.dismiss());
    await chapter(page, number === 2 ? 3 : 2).click();
    await cancel;
    await expect(page.locator('#counter')).toHaveText('Spørsmål 1 av 10');
    for (const [index, answer] of answers.entries()) {
      await expect(page.locator('#counter')).toHaveText('Spørsmål ' + (index + 1) + ' av 10');
      for (const id of ['#hint', '#solution', '#next', '#feedback', '#review']) {
        await expect(page.locator(id)).toBeHidden();
      }
      if (/^\d/.test(answer)) await page.locator('#driveAnswer').fill(answer);
      else await page.getByRole('radio', { name: answer }).check();
      await page.getByRole('button', { name: 'Svar og fortsett' }).click();
    }
    await expect(page.locator('#resultTitle')).toHaveText('100 % – God mestring');
    await expect(page.locator('#review li')).toHaveCount(10);
    await expect(page.locator('#review li').first()).toContainText('Fasit:');
    await page.reload();
    await expect(page.locator('#progress')).toContainText('Siste test 100 % · Beste 100 %');
    await chapter(page, number === 2 ? 3 : 2).click();
    await expect(page.locator('#progress')).toContainText('Ingen fullført test');
  });
}
