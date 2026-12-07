const { test: base, expect } = require('@playwright/test');

const modules = {
  measure: {
    link: 'Åpne måleteknikk →',
    path: 'maaleteknikk.html',
    chapters: '#chapters',
    back: '#back',
    learn: '[data-tab="learn"]',
    practice: '[data-tab="practice"]',
    mastery: '[data-tab="testIntro"]',
    answer: '#answer',
    result: '#result',
    key: 'autolab.measure.v02.',
  },
  motor: {
    link: 'Åpne motor, kabel og vern →',
    path: 'motorvern.html',
    chapters: '#chapterList',
    back: '#home',
    learn: '[data-mode="learn"]',
    practice: '[data-mode="practice"]',
    mastery: '[data-mode="intro"]',
    answer: '#num',
    result: '#results',
    key: 'autolab.motor.basic.v03.',
  },
};
const advancedKey = 'autolab.motor.v01.';
const initials = 'QX';
const wrongNumber = '99999999';

const test = base.extend({
  noPageErrors: [async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await use();
    expect(errors, 'JavaScript-feil i nettleseren').toEqual([]);
  }, { auto: true }],
});

async function openModule(page, module, { seed = 42, ordered = false, randomPrefix = [] } = {}) {
  // Repeterbar variasjon og mulighet for å fremprovosere kjente trekninger.
  await page.addInitScript(({ seed, ordered, randomPrefix }) => {
    Math.random = () => {
      if (randomPrefix.length) return randomPrefix.shift();
      if (ordered) return 0.999999;
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }, { seed, ordered, randomPrefix });

  await page.goto('/Autolab/');
  await page.getByRole('link', { name: module.link, exact: true }).click();
  await expect(page).toHaveURL('/Autolab/' + module.path);
  await expect(page.getByRole('heading', { name: 'Start læringen' })).toBeVisible();
}

async function login(page, id = initials) {
  const existing = page.getByRole('button', { name: new RegExp('^Velg ' + id.toUpperCase() + ' · ') });
  if (await existing.isVisible()) {
    await existing.click();
    return;
  }
  await page.getByLabel('Initialer', { exact: true }).fill(id);
  await page.getByLabel('Klasse', { exact: true }).fill('TEST-A');
  await page.getByRole('button', { name: 'Start / fortsett' }).click();
  await expect(page.locator('#student')).toHaveText(id.toUpperCase());
}

function chapterButton(page, module, title) {
  return page.locator(module.chapters).getByRole('button', { name: title });
}

async function openChapter(page, module, title) {
  await chapterButton(page, module, title).click();
  await expect(page.locator('#chapterTitle')).toContainText(title);
  await expect(page.locator(module.learn)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#learn')).toBeVisible();
  await expectAtStart(page.locator('#learn'));
}

async function expectAtStart(locator) {
  // Når det er lite innhold under seksjonen, stopper nettleseren ved sidebunnen.
  await expect.poll(() => locator.evaluate(element => {
    const { scrollHeight } = document.documentElement;
    const top = element.getBoundingClientRect().top + window.scrollY;
    const margin = parseFloat(getComputedStyle(element).scrollMarginTop);
    const target = Math.max(0, Math.min(top - margin, scrollHeight - window.innerHeight));
    return Math.abs(window.scrollY - target);
  })).toBeLessThanOrEqual(2);
}

async function expectNoOverflow(page) {
  await expect.poll(() => page.evaluate(() => {
    const root = document.documentElement;
    return root.scrollWidth - root.clientWidth;
  })).toBeLessThanOrEqual(1);
}

async function submit(page, module, target, { wrong = false, keyboard = false } = {}) {
  const field = page.locator(module.answer);
  if (await field.isVisible()) {
    if (target && !wrong) await expect(page.locator('#unit')).toHaveText(target.unit);
    await field.fill(target && !wrong ? target.answer : wrongNumber);
    if (keyboard) {
      await field.press('Enter');
      return;
    }
  } else {
    const radios = page.getByRole('radio');
    const right = target && page.getByRole('radio', { name: target.answer, exact: true });
    if (right && !wrong) await right.check();
    else if (right) {
      const first = radios.first();
      const correctIsFirst = await first.getAttribute('value') === await right.getAttribute('value');
      await (correctIsFirst ? radios.nth(1) : first).check();
    } else {
      await radios.first().check();
    }
  }
  await page.locator('#submit').click();
}

async function findPractice(page, module, target, bankSize) {
  await page.locator(module.practice).click();
  const prompt = page.locator('#prompt');
  const next = page.getByRole('button', { name: 'Hopp over →' });
  for (let i = 0; i < bankSize; i++) {
    if (target.prompt.test(await prompt.innerText())) break;
    if (i + 1 < bankSize) await next.click();
  }
  await expect(prompt).toHaveText(target.prompt);
  await expectAtStart(page.locator('#quiz'));
}

async function checkPractice(page, module, target) {
  const feedback = page.locator('#feedback');
  await page.locator('#submit').click();
  await expect(feedback).toContainText('Mangler svar');
  await submit(page, module, target, { wrong: true });
  await expect(feedback).toHaveAttribute('data-state', 'wrong');
  await expect(feedback).toContainText('Ikke helt riktig');

  await page.getByRole('button', { name: 'Hint', exact: true }).click();
  await expect(feedback).toHaveAttribute('data-state', 'info');
  await expect(feedback).toContainText(module === modules.measure ? 'Hint' : 'Slik kommer du videre');
  await expect(feedback).not.toContainText(/Fasit:|Løsning:|Riktig svar!/);
  await expect(feedback).toBeInViewport();

  if (module === modules.measure) {
    await submit(page, module, target, { wrong: true });
    await expect(feedback).toContainText('Forklaring:');
  }

  await submit(page, module, target, { keyboard: true });
  await expect(feedback).toHaveAttribute('data-state', 'correct');
  await expect(feedback.locator('.answer-heading')).toContainText('Riktig svar!');
  await expect(feedback.locator('.answer-detail')).not.toBeEmpty();
  if (target.unit) {
    await expect(page.locator(module.answer)).toHaveJSProperty('readOnly', true);
  } else {
    await expect(page.getByRole('radio', { name: target.answer, exact: true })).toBeDisabled();
  }
  await expect(page.locator('#submit')).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Hint', exact: true })).toBeDisabled();
  const next = page.getByRole('button', { name: 'Neste oppgave →' });
  await expect(next).toBeInViewport({ ratio: 1 });
  await next.click();
  await expect(feedback).toBeHidden();
  await expect(page.getByRole('button', { name: 'Hopp over →' })).toBeVisible();
  await expectAtStart(page.locator('#quiz'));
}

async function startMastery(page, module) {
  await page.locator(module.mastery).click();
  await expect(page.locator(module.mastery)).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#startTest').click();
  await expectAtStart(page.locator('#quiz'));
}

async function progress(page, key, id = initials) {
  return page.evaluate(({ key, id }) => {
    const store = JSON.parse(localStorage.getItem('autolab.profile.v1'));
    const profile = store?.profiles.find(item => item.initials === id);
    return profile ? JSON.parse(localStorage.getItem(key + 'profil.' + profile.id)) : null;
  }, { key, id });
}

async function completeMastery(page, module, targets, { wrong = false } = {}) {
  const prompts = new Set();
  const matched = new Set();
  for (let number = 1; number <= 10; number++) {
    await expect(page.locator('#counter')).toHaveText(`Spørsmål ${number} av 10`);
    for (const id of ['#hint', '#solution', '#next', '#review', '#feedback']) {
      await expect(page.locator(id)).toBeHidden();
    }

    const prompt = await page.locator('#prompt').innerText();
    expect(prompts.has(prompt), 'Spørsmålet skal være unikt i testen').toBe(false);
    prompts.add(prompt);
    const target = targets.find(item => item.prompt.test(prompt));
    if (target) matched.add(target);
    await submit(page, module, target, { wrong });
  }
  expect(matched.size).toBe(targets.length);
  const review = page.locator('#review li');
  await expect(page.locator(module.result)).toBeVisible();
  await expectAtStart(page.locator(module.result));
  await expect(review).toHaveCount(10);
  const correct = module === modules.measure ? /^✓/ : /^Riktig/;
  const incorrect = module === modules.measure ? /^✗/ : /^Feil/;
  for (const target of targets) {
    const reviewed = review.filter({ hasText: target.prompt });
    await expect(reviewed).toHaveCount(1);
    await expect(reviewed).toHaveText(wrong ? incorrect : correct);
  }
  const score = 10 * await review.filter({ hasText: correct }).count();
  await expect(page.locator('#resultTitle')).toContainText(`${score} %`);
  return score;
}

module.exports = {
  advancedKey, chapterButton, checkPractice, completeMastery, expect,
  expectAtStart, expectNoOverflow, findPractice, initials, login, modules,
  openChapter, openModule, progress, startMastery, submit, test, wrongNumber,
};
