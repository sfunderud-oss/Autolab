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
