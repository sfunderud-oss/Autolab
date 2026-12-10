const { expect, expectNoOverflow, login, test } = require('./flow');
const { listening, teacherKey } = require('../server-tests/fixture');

const route = '/Autolab/systemer.html';
const read = '#quiz #prompt';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const go = (page, chapter) => page.goto(route + '#kapittel-' + chapter);
const result = page => page.locator('.network-panel .net-result');
const clickChapter = (page, number) => page.locator('[data-chapter="' + number + '"]').click();

test('Ni kapitler åpner lærestoff, simulator, arbeidsoppdrag og bokkilder', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 680 });
  await go(page, 1);
  await expect(page.locator('.chapter-nav button')).toHaveCount(9);
  for (let number = 1; number <= 9; number++) {
    if (number !== 1) await page.getByRole('link', { name: /^Neste kapittel/ }).press('Enter');
    await expect(page).toHaveURL(route + '#kapittel-' + number);
    await expect(page.locator('#learn > h2')).toContainText('Kapittel ' + number + ' –');
    await expect(page.getByRole('heading', { name: 'Læringsmål' })).toBeVisible();
    await expect(page.locator('#learn .lesson-activity')).toHaveCount(1);
    await expect(page.locator('#learn textarea[name=predict]')).toBeVisible();
    await expect(page.locator('#learn textarea[name=observe]')).toBeVisible();
    await expect(page.locator('#learn textarea[name=explain]')).toBeVisible();
    await expect(page.locator('#learn textarea[name=apply]')).toBeVisible();
    const references = page.locator('#learn > section').last();
    await expect(references).toContainText('trykte sider');
    await expect(references).toContainText('Darre og Skaraas');
    await expectNoOverflow(page);
  }
  await page.reload();
  await expect(page.locator('#learn > h2')).toContainText('Idriftsett');
});

test('Banken har stabile ID-er, forklarte svar, måledata og uavhengig kontrollerte regnefasiter', async ({ page }) => {
  await go(page, 1);
  const chapters = await page.evaluate(() => SystemLessons);
  const answers = {
    '1:oving:4': 55 - 40, '1:test:anvend-1': 65 - 58,
    '3:oving:2': 64, '3:oving:3': 255, '3:test:anvend-1': 192, '3:test:anvend-2': 63, '3:test:anvend-3': 128 - 2,
    '4:oving:3': 370 / 10, '4:test:anvend-1': 265 / 10, '4:test:anvend-2': 32.5 * 10, '4:test:anvend-3': 40008 - 40001,
    '5:oving:3': 4 * 11, '5:test:anvend-1': 9.17, '5:test:anvend-2': 4.58, '5:test:anvend-3': 6 * 11,
    '9:oving:3': 37 / 370, '9:test:anvend-1': 41.5, '9:test:anvend-2': 0,
  };
  const verified = new Set();
  const ids = new Set();
  const texts = new Set();
  for (const chapter of chapters) {
    expect(chapter.practice).toHaveLength(6);
    expect(chapter.questions).toHaveLength(15);
    expect(chapter.groups.map(group => group.length)).toEqual([3, 3, 3, 3, 3]);
    expect(chapter.groups.at(-1).every(question => question.evidence)).toBe(true);
    for (const question of [...chapter.practice, ...chapter.questions]) {
      expect(question.id).toMatch(new RegExp('^systemer:' + chapter.number + ':(oving|test):'));
      expect(ids.has(question.id)).toBe(false);
      expect(texts.has(question.prompt)).toBe(false);
      ids.add(question.id);
      texts.add(question.prompt);
      expect(question.explanation.length).toBeGreaterThan(18);
      expect(question.hint.text.length).toBeGreaterThan(14);
      expect(question.source.reference).toContain('kap. 18');
      if (question.choices) {
        expect(new Set(question.choices).size).toBe(3);
        expect(question.choices[question.answer]).toBeTruthy();
      } else {
        const id = question.id.replace('systemer:', '');
        expect(question.answer, id).toBe(answers[id]);
        expect(question.unit.trim()).toBeTruthy();
        verified.add(id);
      }
      if (question.evidence) {
        expect(question.evidence.rows.every(row => row.length === question.evidence.columns.length)).toBe(true);
      }
    }
  }
  expect([...verified].sort()).toEqual(Object.keys(answers).sort());
  expect(ids.size).toBe(189);
});

test('Mestring trekker ti fra fem faggrupper og lagrer kun lokalt for aktiv profil', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 680 });
  const requests = [];
  page.on('request', request => {
    if (request.url().includes('/api/') || request.method() !== 'GET') requests.push(request.url());
  });
  await page.addInitScript(() => {
    let seed = 246;
    Math.random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
  });
  await go(page, 4);
  await login(page);
  const key = await page.evaluate(() => 'autolab.systemer.v01.profil.' + AutoLabProfile.current().id);
  await button(page, 'Gå til øving').press('Enter');
  await expect(page.locator('#counter')).toHaveText('Øvingsoppgave 1 av 6');
  await button(page, 'Sjekk svar').click();
  await expect(page.locator('#feedback')).toContainText('Mangler svar');
  await page.getByRole('radio', { name: '40001.', exact: true }).check();
  await button(page, 'Sjekk svar').click();
  await expect(page.locator('#feedback')).toContainText('Skill visningsnummer');
  await button(page, 'Hint').click();
  await expect(page.locator('#feedback')).toContainText('Slik kommer du videre');
  await page.getByRole('radio', { name: '0.', exact: true }).check();
  await button(page, 'Sjekk svar').click();
  await expect(page.locator('#feedback')).toContainText('Riktig svar!');
  await button(page, 'Neste oppgave →').click();
  await button(page, 'Vis løsning').click();
  await expect(page.locator('#feedback')).toContainText('04 leser input-register');
  const chapter = await page.evaluate(() => SystemLessons[3]);
  await button(page, 'Mestringstest').click();
  await button(page, 'Start mestringstest').click();
  const used = new Set();
  let wrong = false;
  for (let i = 1; i <= 10; i++) {
    await expect(page.locator('#counter')).toHaveText('Spørsmål ' + i + ' av 10');
    await expect(page.locator('#practiceActions')).toBeHidden();
    await expect(page.locator('#feedback')).toBeEmpty();
    const id = await page.locator(read).getAttribute('data-question-id');
    const question = chapter.questions.find(entry => entry.id === id);
    expect(question).toBeDefined();
    used.add(id);
    if (question.evidence?.stepwise) {
      const step = button(page, 'Vis neste målepunkt');
      for (let row = 1; row < question.evidence.rows.length; row++) await step.press('Enter');
      await expect(step).toBeDisabled();
      await expectNoOverflow(page);
    }
    if (question.choices) await page.getByRole('radio', { name: question.choices[question.answer], exact: true }).check();
    else {
      await page.locator('#driveAnswer').fill(wrong ? String(question.answer).replace('.', ',') : '999');
      wrong = true;
    }
    await button(page, 'Svar og fortsett').click();
  }
  expect(used.size).toBe(10);
  for (const group of chapter.groups) expect(group.filter(q => used.has(q.id))).toHaveLength(2);
  await expect(page.locator('#resultTitle')).toContainText('90 %');
  await expect(page.locator('#review > li')).toHaveCount(10);
  await expect(page.locator('#review table')).toHaveCount(2);
  await page.reload();
  await expect(page.locator('#progress')).toContainText('Siste test 90 % · Beste 90 %');
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key))['4'], key)).toEqual({ last: 90, best: 90, tests: 1 });
  await button(page, 'Mestringstest').click();
  await button(page, 'Start mestringstest').click();
  page.once('dialog', dialog => dialog.dismiss());
  await clickChapter(page, 5);
  await expect(page.locator('#counter')).toHaveText('Spørsmål 1 av 10');
  page.once('dialog', dialog => dialog.accept());
  await clickChapter(page, 5);
  await expect(page.locator('#learn > h2')).toBeFocused();
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key))['4'].tests, key)).toBe(1);
  expect(await page.evaluate(() => Object.keys(localStorage).filter(key => /^autolab\.(test|central)\.queue\./.test(key)))).toEqual([]);
  expect(requests).toEqual([]);
});

test('Signaler, fysisk topologi og IPv4 skiller lokal styring fra linje- og adressefeil', async ({ page }) => {
  await go(page, 1);
  await button(page, 'Kjør ett styresteg').click();
  await expect(result(page)).toContainText('DI: 1');
  await page.getByLabel('HMI-lenke', { exact: true }).selectOption('off');
  await button(page, 'Kjør ett styresteg').click();
  await expect(result(page)).toContainText('PLS beregner: Tappeventil på');
  await expect(result(page)).toContainText('foreldet');
  await page.getByLabel('Teori i praksis').selectOption('level');
  await button(page, 'Kjør ett styresteg').click();
  await expect(result(page)).toContainText('Ventilkommando 60 %');

  await clickChapter(page, 2);
  const connections = ['io', 'eth', 'eth', 'eth', 'serial', 'io'];
  for (const [i, medium] of connections.entries()) await page.locator('.model-controls select').nth(i).selectOption(medium);
  await button(page, 'Kontroller forbindelsene').click();
  await expect(result(page)).toContainText('Sensorverdi framme i PLS: ja');
  await page.getByLabel('Kabelbrudd i øvingsanlegget').selectOption('3');
  await button(page, 'Kontroller forbindelsene').click();
  await expect(result(page)).toContainText('HMI når PLS: nei · PLS-lenke til omformer: ja');
  await expect(page.getByRole('table')).toContainText('Kabelbrudd simulert');
  await page.getByLabel('HMI → svitsj', { exact: true }).selectOption('serial');
  await button(page, 'Kontroller forbindelsene').click();
  await expect(page.getByRole('table')).toContainText('Feil medium');

  await clickChapter(page, 3);
  await button(page, 'Prøv adresseplanen').click();
  await expect(result(page)).toContainText('Direkte IP-kommunikasjon er mulig');
  await page.getByLabel('PLS · prefiks (uten /)').fill('26');
  await page.getByLabel('HMI · prefiks (uten /)').fill('26');
  await page.getByLabel('HMI · IPv4-adresse').fill('192.168.10.70');
  await button(page, 'Prøv adresseplanen').click();
  await expect(result(page)).toContainText('utenfor sitt subnett');
  await expect(page.getByRole('table')).toContainText('192.168.10.127');
  await page.getByLabel('HMI · IPv4-adresse').fill('192.168.10.20');
  await button(page, 'Prøv adresseplanen').click();
  await expect(result(page)).toContainText('samme IP-adresse');
  const boundaries = await page.evaluate(() => {
    const { linkIpv4, dotted, subnet } = SystemModels;
    const n = subnet('172.22.255.253', 30);
    return [
      dotted(n.mask), dotted(n.network), dotted(n.broadcast),
      linkIpv4('192.168.10.20', 24, '192.168.10.64', 26).code,
      linkIpv4('192.168.10.20', 24, '192.168.10.70', 26).code,
      linkIpv4('192.168.10.256', 24, '192.168.10.70', 24).code,
      linkIpv4('192.168.10.20', 24, '192.168.10.70', 31).code,
      linkIpv4('192.168.10.20', 24, '192.168.10.70', 24, false).code,
    ];
  });
  expect(boundaries).toEqual(['255.255.255.252', '172.22.255.252', '172.22.255.255', 'reserved', 'subnet', 'invalid', 'invalid', 'link']);
  await expectNoOverflow(page);
});

test('Modbus TCP leser og skriver lokalt, RTU skiller ID-, tegnformat- og kabelavvik', async ({ page }) => {
  await go(page, 4);
  const send = () => button(page, 'Send forespørsel').click();
  const choose = value => page.getByLabel('Modbus-funksjon', { exact: true }).selectOption(value);
  const offset = page.getByLabel('Registernummer i meldingen (offset)');
  await choose('04');
  await send();
  await expect(result(page)).toContainText('370 · lesesvar · frekvensverdi 37 Hz');
  await expect(page.getByRole('table', { name: 'Forespørsel og svar' })).toContainText('MBAP · transaksjons-ID 1');
  await choose('06');
  await page.getByLabel('Råverdi ved skriving (teller)').fill('325');
  await send();
  await expect(result(page)).toContainText('325 · skrivekvittering');
  await choose('03');
  await send();
  await expect(result(page)).toContainText('325 · lesesvar · frekvensverdi 32,5 Hz');
  await choose('06');
  await page.getByLabel('Råverdi ved skriving (teller)').fill('600');
  await send();
  await expect(result(page)).toContainText('Ingen forespørsel sendt.');
  await offset.fill('8');
  await choose('04');
  await send();
  await expect(result(page)).toContainText('Unntak 02');
  await page.getByLabel('TCP-port').fill('503');
  await send();
  await expect(result(page)).toContainText('lytter på port 502');
  await clickChapter(page, 5);

  await choose('04');
  await send();
  await expect(result(page)).toContainText('frekvensverdi 37 Hz');
  await expect(page.getByRole('table', { name: 'Forespørsel og svar' })).toContainText('Enhetsadresse og CRC-16');
  await page.getByLabel('Klientens mål-ID').fill('8');
  await send();
  await expect(result(page)).toContainText('ingen deltaker');
  await page.getByLabel('Klientens mål-ID').fill('7');
  await page.getByLabel('Klientens rammeoppsett').selectOption('8N2');
  await send();
  await expect(result(page)).toContainText('tolker tegn ulikt');
  await page.getByLabel('Klientens rammeoppsett').selectOption('8E1');
  await page.getByLabel('Terminering · langt øvingsstrekk').selectOption('one');
  await send();
  await expect(result(page)).toContainText('CRC-feil');
  await page.getByLabel('RS-485-kabel').selectOption('off');
  await send();
  await expect(result(page)).toContainText('brudd i bussen');
  await expectNoOverflow(page);
});

test('Protokollvalg, dataflyt, alarm og arbeidsordre gir riktige før- og etterobservasjoner', async ({ page }) => {
  await go(page, 6);
  await page.getByLabel('Arbeidsordre', { exact: true }).selectOption('lighting');
  await button(page, 'Vurder valget').click();
  await expect(result(page)).toContainText('Valget passer ikke');
  await page.getByLabel('Protokoll i skissen').selectOption('dali');
  await button(page, 'Vurder valget').click();
  await expect(result(page)).toContainText('Passer de oppgitte kravene');
  await clickChapter(page, 7);
  await button(page, 'Overfør ett datapunkt').click();
  await expect(result(page)).toContainText('Historikk: 12 flasker (fersk).');
  await page.getByLabel('Kommunikasjonsmønster').selectOption('pub');
  await page.getByLabel('Forbindelse til historikk').selectOption('off');
  await page.getByLabel('Nytt lokalt antall flasker').selectOption('27');
  await button(page, 'Overfør ett datapunkt').click();
  await expect(result(page)).toContainText('Lokal PLS: 27 flasker.');
  await expect(result(page)).toContainText('Historikk: 12 flasker (ikke oppdatert).');

  await clickChapter(page, 8);
  await page.getByLabel('Øvingshendelse').selectOption('trip');
  await button(page, 'Spill av hendelsen').click();
  await button(page, 'Kvitter på HMI').click();
  await expect(result(page)).toContainText('Alarm aktiv og kvittert');
  await button(page, 'Prøv separat reset i modellen').click();
  await expect(result(page)).toContainText('Utløst');
  await page.getByLabel('Øvingshendelse').selectOption('normal');
  await button(page, 'Spill av hendelsen').click();
  await expect(result(page)).toContainText('HMI: Normal prosess');
  await expect(result(page)).toContainText('Utløst');
  await button(page, 'Prøv separat reset i modellen').click();
  await expect(result(page)).toContainText('Ingen aktiv utkobling');

  await clickChapter(page, 9);
  for (const [scenario, label, value, observation] of [
    ['ip', 'HMI-adresse i konfigureringen', 'good', 'ingen fersk verdi'],
    ['cable', 'RS-485-strekk', 'on', 'Brudd'],
    ['id', 'Mål-ID i PLS', '7', 'ID 8 · tidsavbrudd'],
    ['scale', 'Visning på HMI', '10', '370 Hz · fersk'],
  ]) {
    await page.getByLabel('Arbeidsordre og symptom').selectOption(scenario);
    await button(page, 'Kjør funksjonsprøve').click();
    await expect(page.getByRole('table')).toContainText(observation);
    await expect(result(page)).toContainText('Prøven viser avvik');
    await page.getByLabel(label, { exact: true }).selectOption(value);
    await button(page, 'Kjør funksjonsprøve').click();
    await expect(result(page)).toContainText('Funksjonsprøve bestått');
    await expect(page.getByRole('table')).toContainText('37 Hz · fersk');
  }
  await expectNoOverflow(page);
});

test('Kandidaten tar imot faglig lærertilbakemelding med modul, kapittel og oppgave', async ({ page }) => {
  const app = await listening(undefined, undefined, undefined, { version: '0.12.0', date: '2026-12-09', teachersOnly: true });
  try {
    const url = app.origin + route + '#kapittel-9';
    await page.goto(url);
    await expect(page).toHaveURL(app.origin + '/Autolab/laerer.html?fortsett=systemer.html#kapittel-9');
    await page.getByLabel('Tilgangskode for lærere').fill(teacherKey);
    await button(page, 'Logg inn').click();
    await expect(page).toHaveURL(url);
    await button(page, 'Øv').click();
    await expect(page.locator(read)).toHaveAttribute('data-question-id', 'systemer:9:oving:1');
    await page.getByRole('link', { name: 'Gi faglig tilbakemelding' }).click();
    await expect(page.locator('#feedback-form').getByLabel('Fagmodul')).toHaveValue('systemer');
    await expect(page.getByLabel('Kapittel-ID')).toHaveValue('k9');
    await expect(page.getByLabel(/Oppgave-ID/)).toHaveValue('systemer:9:oving:1');
    await expect(page.getByLabel('Programversjon for tilbakemeldingen')).toHaveValue('0.12.0');
    await page.getByLabel('Hva bør endres, og hvorfor?').fill('Syntetisk fagkommentar til øvingskortet.');
    await button(page, 'Send tilbakemelding').click();
    await expect(page.locator('#feedback-status')).toContainText('Tilbakemeldingen er mottatt');
    expect(app.store.list('feedback')).toEqual([expect.objectContaining({
      module: 'systemer', chapter: 'k9', task: 'systemer:9:oving:1', version: '0.12.0',
    })]);
    expect(app.store.list('events')).toEqual([]);
  } finally { await app.close(); }
});
