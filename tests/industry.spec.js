const {
  expect, expectAtStart, expectNoOverflow, login, modules, openModule, test,
} = require('./flow');

// Kontrollregnet fra anleggsdataene. Grunnnivå bruker oppgitt avrundet
// spenningsfallsfaktor, videregående bruker R, X og effektfaktor.
const cases = [
  {
    name: 'TN på grunnnivå med 4 mm², vern A',
    installation: 'Transportbånd – 400 V TN',
    cable: '4 mm²',
    protection: 'Vern A',
    steps: [
      ['14,83', 'A'], ['22.27', 'A'], ['32,29', 'A'],
      ['Ja'], ['Ja'], ['7,23', 'V'], ['1,81', '%'],
    ],
    checks: 5,
    failures: [],
    conclusion: 'Alle fem grunnkontrollene passer.',
    smallest: '4 mm²',
  },
  {
    name: 'IT på grunnnivå med 1,5 mm², vern C',
    installation: 'Verkstedpumpe – 230 V IT',
    cable: '1,5 mm²',
    protection: 'Vern C',
    steps: [
      ['4.02', 'A'], ['10,8', 'A'], ['15.66', 'A'],
      ['Nei'], ['Nei'], ['4,21', 'V'], ['1,83', '%'],
    ],
    checks: 5,
    failures: ['Bryteevne', 'Momentan terskel'],
    conclusion: 'Minst én oppgitt delkontroll feiler.',
    smallest: 'ingen',
  },
  {
    name: 'TN på videregående nivå med 4 mm², vern B',
    advanced: true,
    installation: 'Transportbånd – 400 V TN',
    cable: '4 mm²',
    protection: 'Vern B',
    steps: [
      ['14,83', 'A'], ['22.27', 'A'], ['32,29', 'A'], ['211600', 'A²s'],
      ['7,23', 'V'], ['1,81', '%'], ['19,03', 'V'], ['4,76', '%'],
    ],
    checks: 7,
    failures: ['Belastning og I'],
    conclusion: 'Minst én oppgitt delkontroll feiler.',
    smallest: 'ingen',
  },
  {
    name: 'IT på videregående nivå med 1,5 mm², vern A',
    advanced: true,
    installation: 'Verkstedpumpe – 230 V IT',
    cable: '1,5 mm²',
    protection: 'Vern A',
    steps: [
      ['4.02', 'A'], ['10,8', 'A'], ['15.66', 'A'], ['29756,25', 'A²s'],
      ['4,21', 'V'], ['1,83', '%'], ['10,60', 'V'], ['4,61', '%'],
    ],
    checks: 7,
    failures: [],
    conclusion: 'Alle sju oppgitte delkontroller passer.',
    smallest: '1,5 mm²',
  },
];

for (const scenario of cases) {
  test(`Industrioppgave – ${scenario.name}`, async ({ page }) => {
    await openModule(page, modules.motor);
    await login(page);
    if (scenario.advanced) await page.getByRole('button', { name: 'Vis videregående nivå' }).click();
    await page.getByRole('button', { name: 'Åpne gjennomgående industrioppgave' }).click();
    await page.getByLabel(/Velg industrianlegg/).selectOption({ label: scenario.installation });
    await page.getByLabel(/Vernalternativ/).selectOption({ label: scenario.protection });
    await page.getByLabel(/Kabeltverrsnitt/).selectOption({ label: scenario.cable });

    const cableTable = page.getByText('Sammenlign kabelalternativene', { exact: true });
    await cableTable.click();
    await expect(page.locator('#cableRows tr.chosen td').first()).toHaveText(scenario.cable.split(' ')[0]);
    await expectNoOverflow(page);
    await cableTable.click();
    const input = page.locator('#caseNum');
    const check = page.locator('#caseSubmit');
    const feedback = page.locator('#caseFeedback');
    const next = page.locator('#caseNext');

    await check.click();
    await expect(feedback).toContainText('Mangler svar');
    await input.fill('0');
    await input.press('Enter');
    await expect(feedback).toHaveAttribute('data-state', 'wrong');
    await expect(feedback).toContainText('Sjekk enhetene');
    await expect(next).toBeHidden();

    await page.getByRole('button', { name: 'Hint / formel' }).click();
    await expect(feedback).toContainText('Hva betyr symbolene?');
    await expect(feedback.locator('sub').first()).toBeVisible();
    await expect(feedback).not.toContainText(/14,83 A|4,02 A/);
    await page.getByRole('button', { name: 'Vis løsning' }).click();
    await expect(feedback).toContainText('Løsning:');
    await expect(next).toBeHidden();

    for (const [index, [answer, unit]] of scenario.steps.entries()) {
      await expect(page.locator('#caseCounter')).toHaveText(`Trinn ${index + 1} av ${scenario.steps.length}`);
      if (unit) {
        await expect(page.locator('#caseUnit')).toHaveText(unit);
        await input.fill(answer);
        await input.press('Enter');
      } else {
        await page.getByRole('button', { name: answer === 'Ja' ? 'Nei' : 'Ja', exact: true }).click();
        await expect(feedback).toHaveAttribute('data-state', 'wrong');
        await page.getByRole('button', { name: answer, exact: true }).click();
      }
      await expect(feedback).toHaveAttribute('data-state', 'correct');
      await expect(feedback).toContainText('Riktig svar!');
      await expect(page.locator('#caseProgress')).toHaveJSProperty('value', index + 1);
      await expect(next).toBeInViewport({ ratio: 1 });
      await next.click();
      const destination = index + 1 === scenario.steps.length ? '#caseResult' : '#caseExercise';
      await expectAtStart(page.locator(destination));
    }

    await expect(page.locator('#caseConclusion')).toContainText(scenario.conclusion);
    await expect(page.locator('#caseConclusion')).toContainText('som passer disse kontrollene: ' + scenario.smallest + '.');
    await expect(page.locator('#checkRows .result-item')).toHaveCount(scenario.checks);
    await expect(page.locator('#checkRows .fail')).toHaveCount(scenario.failures.length);
    for (const failure of scenario.failures) {
      await expect(page.locator('#checkRows .fail').filter({ hasText: failure })).toContainText('Passer ikke');
    }
    await expectNoOverflow(page);
    await page.getByRole('button', { name: 'Regn på nytt' }).click();
    await expect(page.locator('#caseProgress')).toHaveJSProperty('value', 0);
    await expect(page.locator('#caseResult')).toBeHidden();
    await expect(feedback).toBeHidden();
    await expectAtStart(page.locator('#caseExercise'));
  });
}
