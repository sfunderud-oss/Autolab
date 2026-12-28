'use strict';

(() => {
  const { byId, lessonNavigation, canLeaveTest, jumpTo, revealFeedback, feedback, detailedHint, renderPrompt, closeKeyboard, masteryLevel } = AutoLabUI;
  const { prepareQuestion, shuffle } = AutoLabQuestions;
  const { createQuiz, createMastery, recordMastery } = AutoLabQuiz;
  const { writeProgress, scopedKey } = AutoLabStore;
  const { renderLesson } = AutoLabLesson;
  const root = byId('learn');
  const chapters = SystemLessons;
  let profile = AutoLabProfile.current();
  let progress;
  let storageAvailable;
  let chapterIndex = 0;
  let practiceIndex = 0;
  let practiceComplete = false;
  let view = 'learn';
  let question;
  let mastery;
  const storageKey = () => scopedKey('autolab.systemer.v01', profile);
  const chapter = () => chapters[chapterIndex];
  const context = () => AutoLabDataConfig.mode === 'central'
    ? { module: 'systemer', chapter: 'k' + chapter().number, concept: 'systemer' } : null;
  const clock = AutoLabData.track(context);

  function load() {
    storageAvailable = true;
    progress = Object.fromEntries(chapters.map(({ number }) => [number, { last: null, best: null, tests: 0 }]));
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey()) || 'null');
      for (const { number } of chapters) {
        const score = saved?.[number];
        if (score && [score.last, score.best].every(value => Number.isInteger(value) && value >= 0 && value <= 100)
          && score.best >= score.last && Number.isInteger(score.tests) && score.tests > 0) {
          progress[number] = { last: score.last, best: score.best, tests: score.tests };
        }
      }
    } catch { storageAvailable = false; }
  }

  const nav = document.querySelector('.chapter-nav');
  const buttons = chapters.map(lesson => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.chapter = lesson.number;
    const label = document.createElement('span');
    label.textContent = 'Kapittel ' + lesson.number;
    button.append(label, lesson.shortTitle);
    nav.append(button);
    return button;
  });
  const quiz = createQuiz({
    inputId: 'driveAnswer', numberBoxId: 'numberBox', choicesId: 'choices', choiceName: 'systemChoice',
    testLabel: 'Svar og fortsett', solutionId: 'solution', roundNoteId: 'roundNote', writePrompt: renderPrompt,
  });
  const canLeave = () => canLeaveTest(view, 'Vil du avbryte mestringstesten? Svarene lagres ikke.');
  const showView = lessonNavigation({
    attribute: 'data-view', intro: 'intro', canLeave, change: selectView,
    sections: { learn: ['learn'], intro: ['intro'], quiz: ['practice', 'test'], result: ['result'] },
  });

  function showProgress() {
    const { last, best } = progress[chapter().number];
    byId('progress').textContent = (last === null ? 'Ingen fullført test' : 'Siste test ' + last + ' % · Beste ' + best + ' %')
      + (storageAvailable ? (context() ? ' · Lokal egenvurdering i denne nettleseren' : ' · Kun lokal egenvurdering')
        : ' · Lokal lagring utilgjengelig');
  }

  function selectChapter(index, focus) {
    clock.checkpoint();
    chapterIndex = index;
    practiceIndex = 0;
    view = 'learn';
    const lesson = chapter();
    showView(view);
    const eventContext = context();
    renderLesson(root, lesson, { activities: SystemModels.activities, startAssessment,
      completeActivity: eventContext ? id => AutoLabData.activity(eventContext, id) : undefined });
    const practice = document.createElement('button');
    practice.type = 'button';
    practice.className = 'secondary';
    practice.textContent = 'Gå til øving';
    practice.onclick = () => selectView('practice');
    const begin = root.querySelector('[aria-label="Mestringstest"] button');
    const actions = document.createElement('div');
    actions.className = 'lesson-actions';
    begin.before(actions);
    actions.append(practice, begin);
    if (chapters[index + 1]) {
      const next = document.createElement('a');
      next.href = '#kapittel-' + chapters[index + 1].number;
      next.textContent = 'Neste kapittel – ' + chapters[index + 1].shortTitle + ' →';
      root.insertBefore(next, root.querySelector('[aria-label="Kilder og avgrensninger"]'));
    }
    byId('chapterSummary').textContent = 'Kapitler · kapittel ' + lesson.number + ' av ' + chapters.length;
    buttons.forEach((button, position) => button.setAttribute('aria-pressed', String(position === index)));
    const hash = '#kapittel-' + lesson.number;
    if (location.hash !== hash) history.replaceState(null, '', hash);
    showProgress();
    if (focus) {
      jumpTo('learn');
      const heading = root.querySelector('h2');
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }

  function selectView(next) {
    view = next;
    showView(view);
    if (next === 'practice') nextPractice();
    else jumpTo(next);
  }

  function renderQuestion(position) {
    quiz.render(question, position);
    const context = byId('questionContext');
    context.replaceChildren();
    if (question.evidence) SystemModels.evidence(context, question.evidence);
    jumpTo('quiz');
    byId('prompt').focus({ preventScroll: true });
  }

  function nextPractice() {
    const bank = chapter().practice;
    question = prepareQuestion(bank[practiceIndex]);
    const current = practiceIndex + 1;
    practiceIndex = current % bank.length;
    practiceComplete = false;
    renderQuestion();
    byId('counter').textContent = 'Øvingsoppgave ' + current + ' av ' + bank.length;
  }

  function startAssessment() {
    const selected = chapter().groups.flatMap(group => shuffle(group).slice(0, 2));
    mastery = createMastery(shuffle(selected), quiz.answerText);
    view = 'test';
    showView(view);
    question = mastery.current;
    renderQuestion(mastery.position);
  }

  function finishAssessment() {
    recordMastery(progress[chapter().number], mastery.score);
    void AutoLabOppdrag.test('system', chapter().number, mastery.score);
    const eventContext = context();
    if (eventContext) AutoLabData.completeTest(eventContext, mastery);
    try { writeProgress(storageKey(), null, null, progress); }
    catch { storageAvailable = false; }
    showProgress();
    byId('resultTitle').textContent = mastery.score + ' % – ' + masteryLevel(mastery.score);
    const byQuestionId = new Map(chapter().questions.map(q => [q.id, q]));
    byId('review').replaceChildren(...mastery.responses.map(response => {
      const item = document.createElement('li');
      item.className = response.ok ? 'review-correct' : 'review-wrong';
      const prompt = document.createElement('strong');
      prompt.textContent = (response.ok ? 'Riktig – ' : 'Feil – ') + response.prompt;
      item.append(prompt);
      const evidence = byQuestionId.get(response.id).evidence;
      if (evidence) SystemModels.evidence(item, evidence, { review: true });
      const explanation = document.createElement('p');
      explanation.textContent = 'Ditt svar: ' + response.text + ' · Fasit: ' + response.correct + ' · ' + response.explanation;
      item.append(explanation);
      AutoLabUI.reviewMethod(item, response);
      return item;
    }));
    selectView('result');
    byId('resultTitle').focus({ preventScroll: true });
  }

  byId('quizForm').addEventListener('submit', event => {
    event.preventDefault();
    if ((view !== 'practice' && view !== 'test') || (view === 'practice' && practiceComplete)) return;
    const answer = quiz.read(question);
    if (!answer) feedback('feedback', 'info', 'Mangler svar', question.choices ? 'Velg et alternativ.' : 'Skriv svaret som et tall.');
    else if (view === 'test') {
      closeKeyboard();
      if (mastery.accept(answer)) finishAssessment();
      else {
        question = mastery.current;
        renderQuestion(mastery.position);
      }
      return;
    } else if (answer.ok) {
      const eventContext = context();
      if (eventContext) AutoLabData.attempt(eventContext, question, true);
      practiceComplete = true;
      quiz.lockPractice('correct');
      feedback('feedback', 'correct', '✓ Riktig svar!', question.explanation);
    } else {
      const eventContext = context();
      if (eventContext) AutoLabData.attempt(eventContext, question, false);
      quiz.markWrong();
      feedback('feedback', 'wrong', '✗ Ikke helt riktig', question.hint.text);
    }
    revealFeedback('feedback', practiceComplete ? 'next' : null);
  });

  byId('hint').onclick = () => {
    detailedHint('feedback', question.hint);
    revealFeedback('feedback');
  };
  byId('solution').onclick = () => {
    practiceComplete = true;
    quiz.lockPractice();
    feedback('feedback', 'info', 'Løsning: ' + quiz.answerText(question), question.explanation);
    revealFeedback('feedback', 'next');
  };
  byId('next').onclick = nextPractice;
  byId('startTest').onclick = startAssessment;
  byId('retry').onclick = () => selectView('intro');
  buttons.forEach((button, index) => { button.onclick = () => { if (canLeave()) selectChapter(index, true); }; });
  const fromHash = () => chapters.findIndex(lesson => location.hash === '#kapittel-' + lesson.number);
  window.addEventListener('hashchange', () => {
    const index = fromHash();
    if (index < 0 || index === chapterIndex) return;
    if (canLeave()) selectChapter(index, true);
    else history.replaceState(null, '', '#kapittel-' + chapter().number);
  });

  const initial = fromHash();
  load();
  selectChapter(Math.max(initial, 0), initial >= 0);
  AutoLabProfile.mount(byId('profile'), {
    allowSwitch: canLeave,
    onChange(next, changed) {
      if (!changed) return;
      profile = next;
      load();
      selectChapter(chapterIndex, false);
    },
  });
})();
