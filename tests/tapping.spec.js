const { expect, expectNoOverflow, test } = require('./flow');
const { fixture, listening, teacherKey } = require('../server-tests/fixture');

const settings = game => ({ game, competition: false });

async function start(page, backend, withStudent = false) {
  const { service, origin } = backend;
  const admin = (await service.teacherLogin({ key: teacherKey })).token;
  await service.gameControl(admin, null, settings(true));
  const home = origin + '/Autolab/';
  if (withStudent) {
    const klasse = 'TEST-2AUTB';
    await service.createClass(admin, { klasse });
    await service.gameControl(admin, klasse, settings(true));
    const { code } = await service.issueCode(admin, klasse);
    const res = await page.request.post(home + 'api/student/login', {
      headers: {Origin: origin}, data:{invite:code, initialer:'QX', pin:'syntetisk-tappekode'},
    });
    expect(res.status()).toBe(200);
  }
  const now = Date.now();
  await page.clock.install({time: new Date(now)});
  await page.clock.pauseAt(new Date(now + 60000));
  await page.goto(home);
  const game = page.getByRole('region', {name:'Tappeverket'});
  if (withStudent) await expect(page.locator('#student')).toHaveText('QX');
  await expect(game).toHaveAttribute('data-phase','ready');
  return { home, game, admin };
}

test('Hold, slipp, etterløp, etterfylling og gjenvinning uten tap av fremdrift', async ({page}, testInfo) => {
  const backend = await listening(fixture({personalLogin:true}));
  try {
    const { game } = await start(page, backend);
    const fill = game.locator('.tp-fill');
    const gauge = game.locator('.tp-display');
    await expectNoOverflow(page);
    await fill.focus();
    await page.keyboard.down('Space');
    await page.clock.fastForward(1000);
    await expect(gauge).toHaveText('120 ml');
    await page.keyboard.up('Space');
    await expect(game).toHaveAttribute('data-phase','closing');
    await page.clock.fastForward(400);
    await expect(gauge).toHaveText('138 ml');
    await expect(game.getByRole('status')).toContainText('162 ml under');
    await fill.scrollIntoViewIfNeeded();
    const box = await fill.boundingBox();
    await page.mouse.move(box.x + 20, box.y + 20);
    await page.mouse.down();
    await page.clock.fastForward(1200);
    await page.mouse.move(0,0);
    await page.mouse.up();
    await page.clock.fastForward(500);
    await expect(game).toHaveAttribute('data-phase','passed');
    await expect(gauge).toHaveText('300 ml');
    await expect(game.locator('.tp-label')).toBeVisible();
    await testInfo.attach('leveranse-' + testInfo.project.name, {body:await game.screenshot(), contentType:'image/png'});
    await game.locator('.tp-next').click();
    await page.clock.fastForward(1000);
    await expect(game.locator('.tp-goal')).toContainText('350 ml');
    await fill.focus();
    await page.keyboard.down('Enter');
    await page.clock.fastForward(6000);
    await page.keyboard.up('Enter');
    await expect(game).toHaveAttribute('data-phase','reject');
    await expect(game.getByRole('status')).toContainText('over målet');
    await game.getByText('Gjenvinn og prøv igjen').click();
    await expect(gauge).toHaveText('0 ml');
    await page.reload();
    await expect(game.locator('.tp-count')).toHaveText('Flaske 2 / 2');
    await page.getByText('Fabrikkart ↓').click();
    await expect(page.locator('.fab-pin[aria-pressed=true]')).toBeFocused();
  } finally { await backend.close(); }
});

test('Autostopp, oppgraderinger, gull og omspill registrerer bare første ordre per profil og enhet', async ({page}) => {
  test.slow();
  const backend = await listening(fixture({personalLogin:true}));
  try {
    const { game, home, admin } = await start(page, backend, true);
    await page.emulateMedia({reducedMotion:'reduce'});
    const trigger = game.getByLabel('Stopp ved (ml)');
    const play = async value => {
      await trigger.fill(String(value));
      await game.locator('.tp-fill').click();
      await page.clock.fastForward(8000);
    };
    const advance = async () => {
      await expect(game).toHaveAttribute('data-phase','passed');
      await game.locator('.tp-next').click();
      await page.clock.fastForward(1000);
      await expect(game).toHaveAttribute('data-phase','ready');
    };
    const activities = () => backend.store.list('events').filter(e=>e.table==='Aktivitet').map(e=>e.row[7]).sort();
    await game.getByText('Autostopp',{exact:true}).click();
    await expectNoOverflow(page);
    await play(601);
    await expect(game.getByRole('status')).toContainText('600 ml');
    await play(290);
    await advance();
    await page.route('**/api/game/settings', route => route.abort(), { times:1 });
    await play(320);
    await expect(game).toHaveAttribute('data-phase','retry');
    expect(activities()).toHaveLength(0);
    await game.getByText('Prøv levering igjen').click();
    await advance();
    await expect.poll(activities).toEqual(['tapping-ordre-1']);
    await game.getByText('Finventil av').click();
    await expect(game.locator('.tp-tail')).toHaveText('Etterløp 20 ml');
    await play(380);
    await advance();
    await play(420);
    await advance();
    await trigger.fill('464');
    await game.locator('.tp-fill').click();
    await page.clock.fastForward(1000);
    await expect(game.locator('.tp-forecast')).toBeVisible();
    await page.clock.fastForward(5000);
    await advance();
    await play(288);
    await advance();
    await expect(game.locator('.tp-name')).toHaveText('Nattskift');
    await expect.poll(activities).toEqual(['tapping-ordre-1','tapping-ordre-2','tapping-ordre-3']);
    await game.getByText('Finventil på').click();
    await expect(game.locator('.tp-change')).toContainText('fra 90 til 180 ml/s ved 190 ml');
    await trigger.fill('353');
    await game.locator('.tp-fill').click();
    await page.clock.fastForward(1000);
    await expect(game.locator('.tp-display')).toHaveText('90 ml');
    await page.clock.fastForward(1500);
    await expect(game.locator('.tp-display')).toHaveText('260 ml');
    await page.clock.fastForward(1200);
    await expect(game.locator('.tp-display')).toHaveText('380 ml');
    await advance();
    await play(406);
    await advance();
    await expect.poll(activities).toHaveLength(4);
    const bottle = game.locator('.tp-bottles button').first();
    await expect(bottle).toContainText('Jakt på gull');
    await bottle.click();
    await play(282);
    await advance();
    await play(320);
    await advance();
    await expect(bottle).toContainText('Gull · Spill igjen');
    await expect(game.locator('.tp-name')).toHaveText('Nattskift');
    await page.reload();
    await expect(bottle).toContainText('Gull · Spill igjen');
    expect(activities()).toHaveLength(4);
    await backend.service.gameControl(admin,'TEST-2AUTB',settings(false));
    await game.getByText('Autostopp',{exact:true}).click();
    // Niende flaske har 520 ml som mål og 65 ml etterløp.
    await play(455);
    await expect(game).toHaveAttribute('data-phase','retry');
    await page.reload();
    await expect(game).toBeHidden();
    await page.request.post(home + 'api/student/logout', {headers:{Origin:backend.origin},data:{}});
    await page.reload();
    await expect(game.locator('.tp-name')).toHaveText('Brevann');
    await expect(bottle).toBeDisabled();
  } finally { await backend.close(); }
});

test('Ventilverkstedet bevarer ordren, viser etterløp og skiller øving fra klasseaktivitet', async ({page}, testInfo) => {
  test.slow();
  const backend = await listening(fixture({personalLogin:true}));
  try {
    const { game, home } = await start(page, backend, true);
    const el = name => game.locator('.tp-' + name);
    const shoot = async name => {
      await expectNoOverflow(page);
      await testInfo.attach(name, {body:await game.screenshot(), contentType:'image/png'});
    };
    const play = async (stop, phase = 'passed') => {
      await game.getByLabel('Stopp ved (ml)').fill(String(stop));
      await el('fill').click();
      await page.clock.fastForward(8000);
      await expect(game).toHaveAttribute('data-phase',phase);
    };
    const next = async () => {
      await el('next').click();
      await page.clock.fastForward(1000);
      await expect(game).toHaveAttribute('data-phase','ready');
    };
    const events = () => backend.store.list('events').filter(e=>e.table==='Aktivitet').map(e=>e.row[7]);
    await expect(el('options')).toBeHidden();
    await game.getByText('Autostopp',{exact:true}).click();
    await play(290);
    await next();
    await play(320);
    await expect(el('pallet')).toBeVisible();
    await expect.poll(events).toEqual(['tapping-ordre-1']);
    await shoot('skiftvalg');
    await el('trim').press('Enter');
    await expect(el('log')).toContainText('308 ml');
    await play(282);
    await expect(game.getByRole('status')).toContainText('8 ml nærmere');
    await expect(el('bottles').locator('button').first()).toContainText('Jakt på gull');
    await el('fault').click();
    await expect(el('legend')).toContainText('36 ml');
    await shoot('ny-ventil');
    await play(282, 'reject');
    await expect(el('display')).toHaveText('318 ml');
    await next();
    await play(264);
    await expect(el('prize')).toContainText('Ventilkurve tilgjengelig');
    await expect(game.getByRole('status')).toContainText('2,8 s');
    await el('fault').click();
    await expect(el('fine')).toHaveText('Finventil på');
    await expect(el('legend')).toContainText('Farget areal = 18 ml');
    await play(282);
    await expect(game.getByRole('status')).toContainText('5,3 s');
    await expect(el('log')).toContainText('Begge løsninger funnet');
    await shoot('begge');
    await next();
    await expect(el('goal')).toContainText('400 ml');
    await el('chart-toggle').click();
    await expect(el('legend')).toContainText('20 ml');
    await play(380);
    await next();
    await el('options').click();
    await el('fault').click();
    await el('options').click();
    await el('end').click();
    // Forrige versjon lagrer bare disse to feltene under den opprinnelige nøkkelen.
    await page.evaluate(() => {
      const key = AutoLabOppdrag.key() + '.tapping.v1';
      const {count, gold} = JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key, JSON.stringify({count, gold}));
    });
    await page.reload();
    await expect(game).toHaveAttribute('data-phase','paused');
    await expect(el('command')).toContainText('Finn feilen');
    await next();
    await expect(el('log')).toContainText('Forrige godkjente ved 120 ml/s: 300 ml');
    await el('back').click();
    await expect(el('goal')).toContainText('450 ml');
    await expect(el('chart-toggle')).toBeVisible();
    expect(events()).toEqual(['tapping-ordre-1']);
    await page.request.post(home + 'api/student/logout', {headers:{Origin:backend.origin},data:{}});
    await page.reload();
    await expect(el('chart-toggle')).toBeHidden();
    await expect(el('options')).toBeHidden();
    await expect(el('goal')).toContainText('300 ml');
  } finally { await backend.close(); }
});

test('Eldre samling uten verkstedfelt kan åpne oppdrag og gå tilbake til nattskift', async ({page}) => {
  const backend = await listening(fixture({personalLogin:true}));
  try {
    const { game } = await start(page, backend);
    await page.evaluate(() => localStorage.setItem(AutoLabOppdrag.key() + '.tapping.v1',
      JSON.stringify({count:8,gold:[0,1]})));
    await page.reload();
    await game.getByText('Velg ventiloppdrag').click();
    await game.locator('.tp-trim').click();
    await expect(game.locator('.tp-log')).not.toContainText('Forrige');
    await page.reload();
    await expect(game.locator('.tp-name')).toHaveText('Finjuster ventilen');
    await game.locator('.tp-back').click();
    await expect(game.locator('.tp-name')).toHaveText('Nattskift');
    await expect(game.locator('.tp-goal')).toContainText('520 ml');
    await expect(game.locator('.tp-bottles button').first()).toContainText('Gull');
  } finally { await backend.close(); }
});

test('Transportbåndet prøver to laster og beholder tappeordren', async ({page,isMobile},testInfo) => {
  test.slow();
  const backend = await listening(fixture({personalLogin:true}));
  try {
    const {game,admin} = await start(page,backend,true);
    const open = game.locator('.tp-belt');
    await expect(open).toBeHidden();
    await page.evaluate(() => localStorage.setItem(AutoLabOppdrag.key() + '.tapping.v1',
      JSON.stringify({count:3,gold:[0,1]})));
    await page.reload();
    if (isMobile) await open.tap();
    else await open.press('Enter');
    const band = game.locator('.cv-band');
    const run = band.locator('.tp-fill');
    const ramp = band.getByLabel('Rampetid i sekunder');
    const current = band.getByLabel('PLS-signal i milliampere');
    const adjust = async (input,n) => {
      await input.press('Home');
      for(let i=0;i<n;i++) await input.press('ArrowRight');
    };
    const shoot = async name => {
      await expectNoOverflow(page);
      await testInfo.attach(name,{body:await band.screenshot(),contentType:'image/png'});
    };
    const trial = async msg => {
      await run.click();
      await page.clock.fastForward(6500);
      await expect(band.locator('.tp-command')).toContainText(msg);
    };
    await expect(band.locator('.cv-trend')).toBeHidden();
    await trial('Flaskene veltet');
    await expect(band.locator('.cv-tilt').first()).toHaveAttribute('transform','rotate(-90)');
    await shoot('velt');
    await adjust(current,0);
    await trial('Båndet står stille');
    await expect(band.locator('.cv-tilt').first()).toHaveAttribute('transform','rotate(0)');
    await adjust(current,12);
    await adjust(ramp,5);
    await trial('for sen oppstart');
    await expect(band.locator('.cv-hz')).toHaveText('25 Hz');
    await adjust(ramp,3);
    await page.route('**/api/game/settings',route=>route.abort(),{times:1});
    await trial('ikke lagret');
    await expect(band.locator('.cv-trend')).toBeHidden();
    await run.click();
    await page.clock.fastForward(1000);
    await expect(band.locator('.cv-hz')).toHaveText('12,5 Hz');
    await page.clock.fastForward(2200);
    await expect(band.locator('.tp-command')).toContainText('etter 2,4 s');
    await expect(band.locator('.cv-trend')).toBeVisible();
    await run.click();
    await trial('Flaskene veltet');
    await adjust(ramp,6);
    await trial('Endre PLS-signalet');
    await adjust(current,16);
    await page.emulateMedia({reducedMotion:'reduce'});
    await trial('Begge lastene er godkjent');
    await expect(band.locator('.cv-speed')).toHaveText('0,8 m/s');
    await shoot('klar');
    await band.locator('.tp-back').click();
    await expect(game.locator('.tp-goal')).toHaveText('Fyll 450 ml ± 12 ml');
    await page.reload();
    await expect(open).toContainText('Begge laster godkjent');
    expect(backend.store.list('events').filter(e=>e.table==='Aktivitet')).toHaveLength(0);
    await open.click();
    await backend.service.gameControl(admin,'TEST-2AUTB',settings(false));
    await adjust(ramp,4);
    await trial('ikke lagret');
    await page.reload();
    await expect(game).toBeHidden();
  } finally {await backend.close();}
});
