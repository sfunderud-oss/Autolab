const { expect, expectNoOverflow, test } = require('./flow');

test('Prosessmodellene gir etterprøvbare verdier for signal, tank, P og PI', async ({ page }) => {
  await page.goto('/Autolab/');
  await page.getByRole('link', { name: 'Åpne prosessinstrumentering →' }).click();
  const chapter = i => page.locator('[data-chapter="' + i + '"]').click();
  const step = () => page.getByRole('button', { name: 'Gå 1 s frem' }).click();
  await chapter(1);
  await expect(page.locator('#processCurrent')).toHaveText('12 mA');
  await expect(page.locator('#processDisplay')).toHaveText('2 m');
  await page.getByRole('combobox', { name: 'PLS-område', exact: true }).selectOption('8');
  await expect(page.locator('#processDisplay')).toHaveText('4 m');
  await page.getByRole('combobox', { name: 'Målesløyfe', exact: true }).selectOption('open');
  await expect(page.locator('#processDisplay')).toHaveText('Signalavvik');
  await expectNoOverflow(page);
  await chapter(2);
  await step();
  await step();
  await step();
  await expect(page.locator('#tankHeight')).toHaveText('1,3 m');
  await page.getByRole('slider', { name: 'Utløp' }).fill('3');
  await step();
  await expect(page.locator('#tankHeight')).toHaveText('1,3 m');
  await expectNoOverflow(page);
  await chapter(3);
  await step();
  await expect(page.locator('#controlMeasured')).toHaveText('38 %');
  await page.getByRole('combobox', { name: 'Reguleringsmodus', exact: true }).selectOption('p');
  await step();
  await expect(page.locator('#controlEffort')).toHaveText('84 %');
  await expect(page.locator('#controlMeasured')).toHaveText('45,2 %');
  await page.getByRole('combobox', { name: 'Reguleringsmodus', exact: true }).selectOption('pi');
  await step();
  await expect(page.locator('#controlEffort')).toHaveText('72,56 %');
  await expectNoOverflow(page);
  await chapter(4);
  await page.getByRole('button', { name: 'Kontroller hypotesen' }).click();
  await expect(page.getByRole('status').last()).toContainText('Se etter første avvik');
  await page.getByRole('combobox', { name: 'Undersøk først', exact: true }).selectOption('scale');
  await page.getByRole('button', { name: 'Kontroller hypotesen' }).click();
  await expect(page.getByRole('status').last()).toContainText('Hypotesen passer');
  await expect(page.getByRole('heading', { name: 'Kilder og avgrensninger' })).toBeVisible();
  await expectNoOverflow(page);
});

const processPage = '/Autolab/prosess.html';

test('Tretten kapitler har sammenhengende læringsrekkefølge, kilder og stabile lenker', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  if (page.viewportSize().width < 500) await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(processPage);
  const ids = [2, 5, 6, 7, 8, 1, 9, 10, 11, 3, 12, 4, 13];
  const navigation = page.locator('[data-chapter]');
  await expect(navigation).toHaveCount(ids.length);
  expect(await navigation.evaluateAll(buttons => buttons.map(button => Number(button.dataset.chapter)))).toEqual(ids);
  for (const [index, id] of ids.entries()) {
    if (index) await page.getByRole('link', { name: /^Neste kapittel/ }).click();
    await expect(page.locator('#learn > h2')).toContainText('Kapittel ' + (index + 1) + ' –');
    await expect(page.locator('[data-chapter="' + id + '"]')).toHaveAttribute('aria-pressed', 'true');
    const activity = page.locator('.lesson-activity');
    await expect(activity).toHaveCount(1);
    const order = await activity.evaluate(element => [
      element.previousElementSibling.querySelector('textarea').name,
      element.nextElementSibling.querySelector('textarea').name,
      element.nextElementSibling.nextElementSibling.querySelector('textarea').name,
    ]);
    expect(order).toEqual(['predict', 'observe', 'explain']);
    await expect(page.locator('#learn textarea[name="apply"]')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Kilder og avgrensninger' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Udir · VG2 automatisering' })).toBeVisible();
    await expectNoOverflow(page);
  }
  await expect(page.getByRole('link', { name: /^Neste kapittel/ })).toHaveCount(0);
  await page.goto(processPage + '#kapittel-1');
  await expect(page.locator('#learn > h2')).toHaveText('Kapittel 6 – Transmittere og 4–20 mA');
  await expect(page.locator('#processCurrent')).toHaveText('12 mA');
  expect(errors).toEqual([]);
});

test('Temperatur, trykk og nivå gir beregnede verdier ved endret montering, referanse og tetthet', async ({ page }) => {
  await page.goto(processPage + '#kapittel-5');
  const select = (name, option) => page.getByRole('combobox', { name, exact: true }).selectOption(option);
  const press = name => page.getByRole('button', { name, exact: true }).press('Enter');
  const show = (id, expected) => expect(page.locator('#' + id)).toHaveText(expected);
  await page.getByText('Åpne oppslagstabellen', { exact: true }).press('Enter');
  await expect(page.getByRole('table', { name: 'Pt100 · lineær øvingsmodell' })).toContainText('119,25');
  await show('sensorResistance', '107,7 Ω');
  await press('Gå 5 s frem');
  await show('sensorTemperature', '57,93 °C'); // 20 + 60 × (1 − 1/e)
  await show('sensorResistance', '122,3 Ω');
  await select('Montering', 'wall');
  await press('Nullstill føleren');
  await press('Gå 5 s frem');
  await show('sensorTemperature', '33,61 °C'); // 20 + 48 × (1 − exp(−1/3))
  await page.locator('[data-chapter="6"]').click();
  await show('pressureReading', '148,7 kPa(g)');
  await select('Trykkreferanse', 'abs');
  await show('pressureReading', '250 kPa abs');
  await select('Trykkreferanse', 'dp');
  await show('pressureReading', '50 kPa Δp');
  await page.getByRole('slider', { name: 'Trykk ved prosessuttak B' }).fill('270');
  await show('pressureReading', '−20 kPa Δp');
  await select('Trykkreferanse', 'gauge');
  await page.getByRole('slider', { name: 'Trykk ved prosessuttak A' }).fill('80');
  await show('pressureReading', '−21,3 kPa(g)');
  await page.locator('[data-chapter="7"]').click();
  await show('levelBottom', '19,62 kPa(g)');
  await select('Tank', 'closed');
  await show('levelBottom', '49,62 kPa(g)');
  await show('levelDP', '19,62 kPa Δp');
  await select('Væske', '800');
  await show('levelDP', '15,7 kPa Δp');
  await show('levelDecoded', '1,6 m');
  await page.getByRole('slider', { name: 'Væskenivå' }).fill('0');
  await show('levelBottom', '30 kPa(g)');
  await show('levelDP', '0 kPa Δp');
});

test('Volumstrøm, sløyfekalibrering og reguleringsventil kan kontrolleres i flere driftspunkter', async ({ page }) => {
  await page.goto(processPage + '#kapittel-8');
  const slide = (name, value) => page.getByRole('slider', { name, exact: true }).fill(value);
  const select = (name, option) => page.getByRole('combobox', { name, exact: true }).selectOption(option);
  const show = (id, expected) => expect(page.locator('#' + id)).toHaveText(expected);
  await show('flowReading', '20 m³/h');
  await select('Skalering i beregningen', 'linear');
  await show('flowReading', '10 m³/h');
  await slide('Differansetrykk over måleblende', '100');
  await show('flowReading', '40 m³/h');
  await select('Skalering i beregningen', 'root');
  await slide('Differansetrykk over måleblende', '56.25');
  await show('flowReading', '30 m³/h');
  await slide('Differansetrykk over måleblende', '0');
  await show('flowReading', '0 m³/h');
  await page.locator('[data-chapter="9"]').click();
  await show('calExpected', '12 mA');
  await show('calActual', '12,48 mA');
  await show('calTolerance', 'Utenfor');
  await slide('Nulljustering', '-0.32');
  await slide('Temperaturreferanse', '80');
  await show('calActual', '20,32 mA');
  await slide('Spennjustering', '-0.16');
  await show('calTolerance', 'Innenfor'); // inklusive toleransegrensen
  await slide('Spennjustering', '-0.32');
  for (const [reference, current] of [['-20', 4], ['5', 8], ['30', 12], ['55', 16], ['80', 20]]) {
    await slide('Temperaturreferanse', reference);
    await show('calActual', current + ' mA');
    await show('calError', '0 mA');
  }
  await page.getByRole('button', { name: 'Tilbakestill benken' }).click();
  await show('calError', '0,48 mA');
  await page.locator('[data-chapter="12"]').click();
  await show('valveFlow', '30 m³/h');
  await slide('Trykkfall over ventilen', '25');
  await show('valveFlow', '15 m³/h');
  await select('Ventilkarakteristikk', 'equal');
  await show('valveFlow', '5 m³/h');
  await select('Instrumentluft', 'lost');
  await show('valvePosition', '0 %');
  await show('valveFlow', '0 m³/h');
  await select('Feilstilling ved luftbortfall', '100');
  await show('valvePosition', '100 %');
  await show('valveFlow', '30 m³/h');
  await slide('Trykkfall over ventilen', '0');
  await show('valveFlow', '0 m³/h');
});

test('P&ID skiller vann og signal. Lukket sløyfe korrigerer og D-leddet bruker endring i målingen', async ({ page }) => {
  await page.goto(processPage + '#kapittel-10');
  const select = (name, option) => page.getByRole('combobox', { name, exact: true }).selectOption(option);
  const step = () => page.getByRole('button', { name: 'Gå 1 s frem' }).click();
  const show = (id, expected) => expect(page.locator('#' + id)).toHaveText(expected);
  await expect(page.getByRole('list', { name: 'Prosessrør · heltrukken linje' })).toContainText('Forbrukere');
  if (page.viewportSize().width <= 520) {
    const nodes = await page.locator('.process-path.pipe li').evaluateAll(items =>
      items.map(item => item.getBoundingClientRect().toJSON()));
    expect(nodes[1].top - nodes[0].bottom).toBeGreaterThanOrEqual(20);
  }
  await select('Utforsk instrument eller utstyr', 'LV-101');
  await expect(page.locator('[data-tag="LV-101"].selected')).toHaveCount(2);
  await expect(page.locator('.lesson-activity [role="status"]')).toContainText('endrer vanntilførselen');
  await page.locator('[data-chapter="11"]').click();
  await step();
  await show('controlMeasured', '38 %');
  await show('controlEffort', '40 %');
  await select('Reguleringsmodus', 'p');
  await step();
  await show('controlEffort', '84 %');
  await show('controlMeasured', '45,2 %');
  await page.locator('[data-chapter="3"]').click();
  await select('Reguleringsmodus', 'pid');
  await step();
  await show('controlDerivative', '0 prosentpoeng');
  await show('controlMeasured', '46,8 %');
  await page.getByRole('slider', { name: 'Børverdi' }).fill('62');
  await step();
  await show('controlDerivative', '−6,8 prosentpoeng'); // D ser måleendringen 46,8 − 40
  await show('controlEffort', '70,64 %');
  await select('Målestøy', 'on');
  await step();
  await step();
  const derivative = await page.locator('#controlDerivative').textContent();
  expect(derivative).not.toBe('0 prosentpoeng');
  await page.getByRole('button', { name: 'Nullstill reguleringen' }).click();
  await show('controlMeasured', '40 %');
  await expect(page.locator('#controlDerivative')).toBeHidden();
});

test('Arbeidsordren krever tre verifiserte I/O-punkter og drift ved to laster', async ({ page }) => {
  await page.goto(processPage + '#kapittel-13');
  const select = (name, option) => page.getByRole('combobox', { name, exact: true }).selectOption(option);
  const io = () => page.getByRole('button', { name: 'Loggfør I/O-punkt' }).click();
  const step = () => page.getByRole('button', { name: 'Kjør 5 s drift' }).click();
  const status = page.locator('.lesson-activity [role="status"]');
  const count = page.locator('.lesson-activity .model-note');
  await expect(page.locator('#industryCurrent')).toHaveText('12 mA');
  await expect(page.locator('#industryHmi')).toHaveText('4 m');
  await io();
  await expect(page.locator('.lesson-activity .lab-log')).toContainText('Avvik');
  await expect(count).toContainText('0 av 3');
  await select('PLS-område for LT-101', '4');
  for (const ref of ['0', '2', '4']) {
    await select('Referansenivå ved I/O-prøve', ref);
    await io();
  }
  await expect(count).toContainText('3 av 3');
  await select('Utløp til forbrukere', '6');
  await step(); // ved fast 40 %, netto −2 L/s i fem sekunder, 100 L per meter
  await expect(page.locator('#industryLevel')).toHaveText('1,9 m');
  await step();
  await expect(page.locator('#industryLevel')).toHaveText('1,8 m');
  await step();
  await expect(page.locator('#industryLevel')).toHaveText('1,7 m');
  await expect(count).toContainText('0 av 2');
  await select('Nivåregulering', 'pi');
  await select('Utløp til forbrukere', '4');
  for (let i = 0; i < 8; i++) await step();
  await expect(count).toContainText('1 av 2');
  await expect(status).not.toContainText('Akseptkriteriene er oppfylt');
  await select('Utløp til forbrukere', '6');
  for (let i = 0; i < 10; i++) await step();
  await expect(status).toContainText('Akseptkriteriene er oppfylt');
  await page.getByRole('button', { name: 'Nullstill arbeidsordren' }).click();
  await expect(count).toContainText('0 av 3');
  await expect(count).toContainText('0 av 2');
  await expect(page.locator('#industryHmi')).toHaveText('4 m');
  await expect(page.locator('.lesson-activity .lab-log li')).toHaveCount(0);
});

test('Nye mestringsresultater lagres lokalt uten å flytte pilotens resultater', async ({ page }) => {
  await page.addInitScript(() => {
    const key = 'autolab.prosess.v02';
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key, JSON.stringify({
        1: { last: 33, best: 67, tests: 4 },
        2: { last: 100, best: 100, tests: 2 },
        3: { last: 67, best: 100, tests: 1 },
        4: { last: 67, best: 67, tests: 2 },
      }));
    }
  });
  await page.goto(processPage);
  await expect(page.locator('#progress')).toContainText('Siste test 100 %');
  await page.locator('[data-chapter="1"]').click();
  await expect(page.locator('#progress')).toContainText('Siste test 33 %');
  await page.locator('[data-chapter="5"]').click();
  await expect(page.locator('#progress')).toContainText('Ingen fullført test');
  await page.getByRole('button', { name: 'Øv', exact: true }).click();
  await page.getByRole('button', { name: 'Hint', exact: true }).click();
  await expect(page.locator('#feedback')).toContainText('Hva betyr symbolene?');
  await expect(page.locator('#feedback sub')).toHaveCount(2);
  await page.locator('#driveAnswer').fill('70');
  await page.locator('#submit').click();
  await expect(page.locator('#feedback')).toContainText('Ikke helt riktig');
  await page.locator('#driveAnswer').fill('80,0');
  await page.locator('#submit').click();
  await expect(page.locator('#feedback')).toContainText('Riktig svar');
  await page.getByRole('button', { name: 'Neste oppgave' }).click();
  await page.getByRole('button', { name: 'Vis løsning' }).click();
  await expect(page.locator('#feedback')).toContainText('Løsning');
  await page.getByRole('button', { name: 'Mestringstest', exact: true }).click();
  await expect(page.locator('#testInfo')).toContainText('10 spørsmål');
  await page.locator('#startTest').click();
  for (let i = 0; i < 10; i++) {
    await expect(page.locator('#practiceActions')).toBeHidden();
    await expect(page.locator('#feedback')).toHaveText('');
    if (await page.locator('#driveAnswer').isVisible()) await page.locator('#driveAnswer').fill('0');
    else await page.locator('#choices label').first().click();
    await page.locator('#submit').click();
  }
  await expect(page.locator('#review li')).toHaveCount(10);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('autolab.prosess.v02')));
  expect(saved['1']).toEqual({ last: 33, best: 67, tests: 4 });
  expect(saved['5'].tests).toBe(1);
  await page.getByRole('button', { name: 'Ta ny mestringstest' }).click();
  await expect(page.locator('#startTest')).toBeVisible();
  await page.reload();
  await expect(page.locator('#learn > h2')).toContainText('Temperaturmåling');
  await expect(page.locator('#progress')).toContainText('Siste test ' + saved['5'].last + ' %');
});

test('PID i sanntid deler tidssteg, støtter sammenligning og stopper ved navigasjon', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-08T11:59:59Z') });
  await page.clock.pauseAt(new Date('2026-12-08T12:00:00Z'));
  await page.goto(processPage + '#kapittel-3');
  const button = name => page.getByRole('button', { name, exact: true });
  const time = page.locator('#controlTime');
  const mode = page.getByRole('combobox', { name: 'Reguleringsmodus' });
  await expect(page.getByRole('img', { name: /^Trend i prosent/ })).toBeVisible();
  await button('Start sanntid').press('Enter');
  await expect(button('Gå 1 s frem')).toBeDisabled();
  await page.clock.runFor(2000);
  await expect(time).toHaveText('2 s');
  await expect(page.locator('#controlMeasured')).toHaveText('36,4 %');
  await button('Pause sanntid').click();
  await page.clock.runFor(1200);
  await expect(time).toHaveText('2 s');
  await button('Lagre som referanse').click();
  await expect(page.getByText(/Referanse \(2 s\): Snittavvik 22,8 prosentpoeng/)).toBeVisible();
  await button('Start nytt forsøk').click();
  await expect(time).toHaveText('0 s');
  await mode.selectOption('pid');
  await button('Gå 1 s frem').click();
  await expect(page.locator('#controlMeasured')).toHaveText('46,8 %');
  await button('Gå 1 s frem').click();
  await expect(page.getByText(/Forsøkene har samme startverdi/)).toBeVisible();
  await button('Start sanntid').click();
  await page.getByRole('slider', { name: 'Derivatforsterkning' }).fill('3');
  await page.clock.runFor(1000);
  await button('Pause sanntid').click();
  await expect(button('Lagre som referanse')).toBeDisabled();
  await button('Start sanntid').click();
  await page.getByRole('button', { name: 'Øv', exact: true }).click();
  await page.clock.runFor(1000);
  await page.getByRole('button', { name: 'Lær og utforsk', exact: true }).click();
  await expect(button('Start sanntid')).toBeVisible();
  await button('Start sanntid').click();
  await page.locator('[data-chapter="11"]').click();
  await page.clock.runFor(2000);
  await expect(time).toHaveText('0 s');
  await expect(button('Start sanntid')).toHaveCount(0);
  await page.locator('[data-chapter="3"]').click();
  await expect(time).toHaveText('0 s');
  await expectNoOverflow(page);
});

test('PID-laben gjentar et lastsprang og stopper ved valgt tid', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-08T11:59:59Z') });
  await page.clock.pauseAt(new Date('2026-12-08T12:00:00Z'));
  await page.goto(processPage + '#kapittel-3');
  const button = name => page.getByRole('button', { name, exact: true });
  const select = name => page.getByRole('combobox', { name, exact: true });
  const time = page.locator('#controlTime');
  const load = page.locator('#controlLoad');
  await select('Regulatoroppsett').selectOption('pi');
  await expect(select('Reguleringsmodus')).toHaveValue('pi');
  await expect(page.getByRole('slider', { name: 'Proporsjonalforsterkning' })).toHaveValue('1.2');
  await select('Forsøkstype').selectOption('step');
  await select('Forsøkslengde').selectOption('30');
  await select('Avspillingsfart').selectOption('5');
  await button('Start sanntid').click();
  await page.clock.runFor(1800);
  await expect(time).toHaveText('9 s');
  await expect(load).toHaveText('10 %');
  await page.clock.runFor(200);
  await expect(time).toHaveText('10 s');
  await expect(load).toHaveText('20 %');
  await page.clock.runFor(4500);
  await expect(time).toHaveText('30 s');
  await expect(button('Start sanntid')).toBeDisabled();
  await expect(button('Gå 1 s frem')).toBeDisabled();
  await button('Lagre som referanse').click();
  await expect(page.getByText('Referansekurve', { exact: true })).toBeVisible();
  await button('Start nytt forsøk').click();
  await expect(time).toHaveText('0 s');
  await expect(load).toHaveText('10 %');
  await expect(page.getByText('Referansekurve', { exact: true })).toBeVisible();
  await select('Regulatoroppsett').selectOption('pid');
  await button('Start sanntid').click();
  await page.clock.runFor(6500);
  await expect(time).toHaveText('30 s');
  await expect(page.getByText(/Forsøkene har samme startverdi/)).toBeVisible();
  await expectNoOverflow(page);
});

test('PID-grafen oppdateres mellom målepunkt og står stille ved pause', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-08T11:59:59Z') });
  await page.clock.pauseAt(new Date('2026-12-08T12:00:00Z'));
  await page.goto(processPage + '#kapittel-3');
  const button = name => page.getByRole('button', { name, exact: true });
  const chart = page.locator('.pid-plot canvas');
  const frame = () => chart.evaluate(canvas => canvas.toDataURL());
  const time = page.locator('#controlTime');
  await button('Start sanntid').click();
  await page.clock.runFor(200);
  const early = await frame();
  await page.clock.runFor(500);
  const middle = await frame();
  expect(middle).not.toBe(early);
  await expect(time).toHaveText('0 s');
  await expect(page.locator('#controlMeasured')).toHaveText('40 %');
  await button('Pause sanntid').click();
  await page.clock.runFor(1500);
  expect(await frame()).toBe(middle);
  await button('Start sanntid').click();
  await page.clock.runFor(300);
  await expect(time).toHaveText('1 s');
  await expect(page.locator('#controlMeasured')).toHaveText('38 %');
});

test('PID-grafen ruller med samme fart på hver side av hele sekunder', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-08T11:59:59Z') });
  await page.clock.pauseAt(new Date('2026-12-08T12:00:00Z'));
  await page.goto(processPage + '#kapittel-3');
  const chart = page.locator('.pid-plot canvas');
  await chart.evaluate(canvas => {
    const ctx = canvas.getContext('2d');
    const fillText = ctx.fillText;
    ctx.fillText = function (label, x, ...rest) {
      if (label === '20 s') canvas.dataset.tickX = x;
      return fillText.call(this, label, x, ...rest);
    };
  });
  const tickX = async () => Number(await chart.getAttribute('data-tick-x'));
  await page.getByRole('button', { name: 'Start sanntid', exact: true }).click();
  await page.clock.runFor(30000);
  const atEdge = await tickX();
  await page.clock.runFor(100);
  const pastEdge = await tickX();
  await page.clock.runFor(800);
  const beforeSecond = await tickX();
  await page.clock.runFor(100);
  const atSecond = await tickX();
  await page.clock.runFor(100);
  const afterSecond = await tickX();
  const distance = atEdge - pastEdge;
  expect(distance).toBeGreaterThan(0);
  expect(beforeSecond - atSecond).toBeCloseTo(distance, 6);
  expect(atSecond - afterSecond).toBeCloseTo(distance, 6);
});

test('PID-kapitlet forklarer regulatorvalget før forsøket og gir hjelp ved innstillingene', async ({ page }) => {
  await page.goto(processPage + '#kapittel-3');
  const intro = page.getByRole('heading', { name: 'Slik virker P, I og D' });
  await expect(intro).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Når velger vi P, PI eller PID?' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Målestøy og lastendring' })).toBeVisible();
  expect(await intro.evaluate(heading => Boolean(
    heading.compareDocumentPosition(document.querySelector('.pid-lab')) & Node.DOCUMENT_POSITION_FOLLOWING
  ))).toBe(true);

  const settings = page.locator('.pid-panel').locator('input, select');
  await expect(settings).toHaveCount(12);
  expect(await settings.evaluateAll(fields => fields.every(field => {
    const help = document.getElementById(field.getAttribute('aria-describedby'));
    return help?.classList.contains('pid-parameter-help') && help.textContent.length > 10;
  }))).toBe(true);

  const mode = page.getByRole('combobox', { name: 'Reguleringsmodus', exact: true });
  const p = page.getByRole('slider', { name: 'Proporsjonalforsterkning' });
  const i = page.getByRole('slider', { name: 'Integralleddets forsterkning' });
  const d = page.getByRole('slider', { name: 'Derivatforsterkning' });
  await expect(page.getByRole('slider', { name: 'Manuelt pådrag' })).toHaveAccessibleDescription(/Bestemmer pådraget direkte/);
  await mode.selectOption('p');
  await expect(p).toHaveAccessibleDescription(/Kp avgjør/);
  await expect(i).toBeHidden();
  await mode.selectOption('pi');
  await expect(i).toHaveAccessibleDescription(/Ki avgjør/);
  await expect(d).toBeHidden();
  await mode.selectOption('pid');
  await expect(d).toHaveAccessibleDescription(/Kd avgjør/);
  const noise = page.getByRole('combobox', { name: 'Målestøy', exact: true });
  await expect(noise).toHaveAccessibleDescription(/±2 prosentpoeng på målingen/);
  await noise.selectOption('on');
  await expect(page.locator('#controlMeasured')).toHaveText('38 %');
  await expect(page.locator('#controlPhysical')).toHaveText('40 %');
  await expectNoOverflow(page);
});

test('PID kan finjusteres mens grafen er synlig og simuleringen kjører', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-08T11:59:59Z') });
  await page.clock.pauseAt(new Date('2026-12-08T12:00:00Z'));
  await page.goto(processPage + '#kapittel-3');
  const mode = page.getByRole('combobox', { name: 'Reguleringsmodus', exact: true });
  const button = name => page.getByRole('button', { name, exact: true });
  const p = page.getByRole('slider', { name: 'Proporsjonalforsterkning' });
  const i = page.getByRole('slider', { name: 'Integralleddets forsterkning' });
  const d = page.getByRole('slider', { name: 'Derivatforsterkning' });
  await mode.selectOption('p');
  await expect(button('Øk P')).toBeVisible();
  await expect(button('Øk I')).toBeHidden();
  await mode.selectOption('pi');
  await expect(button('Øk I')).toBeVisible();
  await expect(button('Øk D')).toBeHidden();
  await mode.selectOption('pid');

  await page.locator('.pid-lab').evaluate(lab => lab.scrollIntoView({ block: 'start', behavior: 'instant' }));
  const canvas = page.locator('.pid-plot canvas');
  await expect(canvas).toBeInViewport({ ratio: 1 });
  await expect(button('Start sanntid')).toBeInViewport({ ratio: 1 });
  await expect(button('Øk D')).toBeInViewport({ ratio: 1 });
  await button('Start sanntid').click();
  await button('Øk P').click();
  await button('Senk I').press('Enter');
  await button('Øk D').click();
  await expect(p).toHaveValue('2.1');
  await expect(i).toHaveValue('0.1');
  await expect(d).toHaveValue('1.1');
  await expect(button('Pause sanntid')).toBeVisible();
  await page.clock.runFor(1000);
  await expect(page.locator('#controlTime')).toHaveText('1 s');
  await expect(canvas).toBeInViewport({ ratio: 1 });
  await page.getByText('Hjelp', { exact: true }).last().click();
  await expect(page.getByText(/Kd avgjør/)).toBeVisible();
  await expectNoOverflow(page);
});

test('Børverdi ligger på samme rad som P, I og D, og variabel last kan gjentas', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-08T11:59:59Z') });
  await page.clock.pauseAt(new Date('2026-12-08T12:00:00Z'));
  await page.goto(processPage + '#kapittel-3');
  const button = name => page.getByRole('button', { name, exact: true });
  const mode = page.getByRole('combobox', { name: 'Reguleringsmodus', exact: true });
  const setpoint = page.getByRole('slider', { name: 'Børverdi', exact: true });
  await mode.selectOption('pid');
  await page.locator('.pid-lab').evaluate(lab => lab.scrollIntoView({ block: 'start', behavior: 'instant' }));
  const group = page.locator('.pid-gains');
  const positions = await group.locator('input').evaluateAll(sliders => sliders.map(slider => {
    const { top, left } = slider.closest('.pid-gain').getBoundingClientRect();
    return { top, left };
  }));
  expect(positions).toHaveLength(4);
  expect(new Set(positions.map(({ top }) => top)).size).toBe(1);
  expect(positions.map(({ left }) => left)).toEqual(positions.map(({ left }) => left).sort((a, b) => a - b));
  await expect(button('Øk Børverdi')).toBeInViewport({ ratio: 1 });
  await button('Øk Børverdi').click();
  await expect(setpoint).toHaveValue('61');

  await mode.selectOption('manual');
  await page.getByRole('combobox', { name: 'Forsøkstype', exact: true }).selectOption('varying');
  const load = page.locator('.pid-plot #controlLoad');
  await expect(load).toHaveText('10 %');
  await button('Start sanntid').click();
  await page.clock.runFor(2000);
  await expect(page.locator('#controlMeasured')).toHaveText('35,91 %');
  await page.clock.runFor(3000);
  await expect(load).toHaveText('18 %');
  await page.clock.runFor(5000);
  await expect(load).toHaveText('10 %');
  await page.clock.runFor(5000);
  await expect(load).toHaveText('2 %');
  await button('Start nytt forsøk').click();
  await expect(load).toHaveText('10 %');
  await button('Start sanntid').click();
  await page.clock.runFor(5000);
  await expect(load).toHaveText('18 %');
  await expect(setpoint).toHaveValue('61');
  await expectNoOverflow(page);
});

test('Fortegn kan endres uten minustast, også i mestringstesten', async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => .9999; });
  await page.goto('/Autolab/prosess.html#kapittel-3');
  await page.getByRole('button', { name: 'Mestringstest', exact: true }).click();
  await page.locator('#startTest').click();
  const field = page.locator('#driveAnswer');
  const sign = page.getByRole('button', { name: 'Bytt fortegn' });
  for (let i = 1; i <= 10; i++) {
    if (await field.isVisible()) {
      await expect(sign).toBeVisible();
      await field.fill(i === 4 ? '7' : '0');
      if (i === 4) {
        await expect(page.locator('.question-task')).toContainText('med fortegn');
        await sign.click();
        await expect(field).toHaveValue('-7');
        await sign.click();
        await expect(field).toHaveValue('7');
        await sign.click();
        await expectNoOverflow(page);
      }
    } else {
      await expect(sign).toBeHidden();
      await page.locator('#choices label').first().click();
    }
    await page.locator('#submit').click();
  }
  await expect(page.locator('#review li').nth(3)).toHaveClass('review-correct');
  expect(await page.evaluate(() => AutoLabUI.parseNumber('−1,2'))).toBe(-1.2);
});
