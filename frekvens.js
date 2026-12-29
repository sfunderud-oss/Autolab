'use strict';

(() => {
  const { byId, lessonNavigation, canLeaveTest, jumpTo, revealFeedback,
    feedback, detailedHint, closeKeyboard, masteryLevel, textRenderer, renderPrompt } = AutoLabUI;
  const { prepareQuestion, shuffle } = AutoLabQuestions;
  const { createQuiz, createMastery, recordMastery } = AutoLabQuiz;
  const { readProgress, writeProgress } = AutoLabStore;
  const { renderLesson } = AutoLabLesson;
  const root = byId('learn');
  const isProcess = document.body.dataset.course === 'prosess';
  const notation = isProcess ? {
    q_inn: ['q', 'inn'], q_ut: ['q', 'ut'], Kp: ['K', 'p'], Ki: ['K', 'i'], K_d: ['K', 'd'],
    p_abs: ['p', 'abs'], p_atm: ['p', 'atm'], p_g: ['p', 'g'], p_A: ['p', 'A'], p_B: ['p', 'B'],
    p_bunn: ['p', 'bunn'], p_topp: ['p', 'topp'], R_0: ['R', '0'], Q_max: ['Q', 'maks'],
    'Δp_max': ['Δp', 'maks'], I_ref: ['I', 'ref'], I_m: ['I', 'm'], T_min: ['T', 'min'], T_max: ['T', 'maks'],
  } : { n_s: ['n', 's'], U_DC: ['U', 'DC'], U_LL: ['U', 'LL'], f_ref: ['f', 'ref'], P_inn: ['P', 'inn'], P_aksel: ['P', 'aksel'] };
  const write = textRenderer(notation);
  const moduleId = isProcess ? 'prosess' : 'frekvens';
  const progressKey = 'autolab.' + moduleId + '.v02';
  const chapters = isProcess ? ProcessLessons : DriveLessons;
  const concepts = ['bruksomraader', 'motorlaere', 'effektdel', 'uf-moment', 'tilkobling-emc', 'motordata', 'mx2', 'pls-signal', 'energi', 'sikkerhet', 'feilsoking', 'funksjonsprove'];
  const activities = isProcess ? ProcessModels : {
    motor: DriveModels.motor, drive: DriveModels.drive, ...DriveLab, mx2: mountMx2,
  };
  const emptyScore = () => ({ last: null, best: null, tests: 0 });
  const { scopedKey } = AutoLabStore;
  let profile = AutoLabProfile.current();
  let progress;
  let storageAvailable;

  function loadProgress() {
    progress = Object.fromEntries(chapters.map(({ number }) => [number, emptyScore()]));
    storageAvailable = true;
    try {
      const key = scopedKey(progressKey, profile);
      const fallback = !isProcess && (!profile || AutoLabProfile.ownsLegacy(profile, true));
      const stored = JSON.parse(localStorage.getItem(key) || (fallback && localStorage.getItem(progressKey)) || 'null');
      const pilotNumbers = [2, 3, 7];
      const pilot = !stored && fallback ? readProgress('autolab.frekvens.v01', pilotNumbers.map(emptyScore)) : [];
      for (const { number } of chapters) {
        const score = stored?.[number] ?? pilot[pilotNumbers.indexOf(number)];
        if (score && [score.last, score.best].every(percent => typeof percent === 'number' && percent >= 0 && percent <= 100)
          && score.best >= score.last && Number.isInteger(score.tests) && score.tests > 0) {
          progress[number] = { last: score.last, best: score.best, tests: score.tests };
        }
      }
    } catch {
      storageAvailable = false;
    }
  }
  loadProgress();

  const chapterNav = document.querySelector('.chapter-nav');
  const chapterButtons = chapters.map(chapter => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.chapter = chapter.number;
    const number = document.createElement('span');
    number.textContent = 'Kapittel ' + (chapter.position ?? chapter.number);
    button.append(number, chapter.shortTitle ?? chapter.title.split(' – ').at(-1));
    chapterNav.append(button);
    return button;
  });

  const quiz = createQuiz({
    inputId: 'driveAnswer', numberBoxId: 'numberBox', choicesId: 'choices', choiceName: 'driveChoice',
    testLabel: 'Svar og fortsett', solutionId: 'solution', roundNoteId: 'roundNote', write,
    writePrompt: (element, prompt) => renderPrompt(element, prompt, write),
  });

  let chapterIndex = 0;
  let view = 'learn';
  const context = () => {
    const chapter = chapters[chapterIndex];
    if (chapter.syncResults === false && AutoLabDataConfig.mode !== 'central') return null;
    return { module: moduleId, chapter: 'k' + chapter.number, concept: chapter.concept ?? concepts[chapter.number - 1] };
  };
  const clock = AutoLabData.track(context);
  let mastery;
  let practiceIndex = 0;
  let question;
  let practiceComplete = false;
  const allowLeave = () => canLeaveTest(view, 'Vil du avbryte mestringstesten? Svarene lagres ikke.');
  const showView = lessonNavigation({
    attribute: 'data-view', intro: 'intro', canLeave: allowLeave, change: selectView,
    sections: { learn: ['learn'], intro: ['intro'], quiz: ['practice', 'test'], result: ['result'] },
  });

  function showProgress() {
    const chapter = chapters[chapterIndex];
    const score = progress[chapter.number];
    const details = score.last === null ? 'Ingen fullført test' : 'Siste test ' + score.last + ' % · Beste ' + score.best + ' %';
    const localLabel = context() ? 'Lokal egenvurdering i denne nettleseren' : 'Kun lokal egenvurdering';
    const storage = storageAvailable ? localLabel : 'Lokal lagring utilgjengelig denne økten';
    byId('progress').textContent = details + ' · ' + storage;
  }

  function selectView(destination) {
    view = destination;
    showView(view);
    if (view === 'practice') {
      nextPractice();
    } else {
      jumpTo(view === 'test' ? 'quiz' : view);
    }
  }

  function selectChapter(index, moveFocus = true) {
    clock.checkpoint();
    chapterIndex = index;
    practiceIndex = 0;
    const chapter = chapters[index];
    const eventContext = context();
    view = 'learn';
    showView(view);
    renderLesson(root, chapter, {
      activities, write, startAssessment,
      completeActivity: eventContext ? id => AutoLabData.activity(eventContext, id) : undefined,
    });
    if (isProcess) {
      const next = chapters[index + 1];
      if (next) {
        const link = document.createElement('a');
        link.href = '#kapittel-' + next.number;
        link.textContent = 'Neste kapittel – ' + next.shortTitle + ' →';
        const paragraph = document.createElement('p');
        paragraph.append(link);
        root.append(paragraph);
      }
    }
    byId('currentChapter').textContent = '· ' + (chapter.position ?? chapter.number);
    for (const button of chapterButtons) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.chapter) === chapter.number));
    }
    byId('testInfo').textContent = chapter.questions.length + ' spørsmål med gjennomgang etter siste svar.';
    showProgress();
    if (moveFocus) {
      history.replaceState(null, '', '#kapittel-' + chapter.number);
      jumpTo('learn');
      const heading = root.querySelector('h2');
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }

  function nextPractice() {
    const practice = chapters[chapterIndex].practice;
    question = prepareQuestion(practice[practiceIndex % practice.length]);
    practiceIndex++;
    practiceComplete = false;
    quiz.render(question);
    jumpTo('quiz');
  }

  function startAssessment(questions) {
    mastery = createMastery(shuffle(questions), quiz.answerText);
    question = mastery.current;
    quiz.render(question, mastery.position);
    selectView('test');
  }

  function finishAssessment() {
    const eventContext = context();
    if (eventContext) AutoLabData.completeTest(eventContext, mastery);
    recordMastery(progress[chapters[chapterIndex].number], mastery.score);
    if (!isProcess) void AutoLabOppdrag.test('driv', chapters[chapterIndex].number, mastery.score);
    try {
      writeProgress(scopedKey(progressKey, profile), null, null, progress);
    } catch {
      storageAvailable = false;
    }
    showProgress();
    byId('resultTitle').textContent = mastery.score + ' % – ' + masteryLevel(mastery.score);
    byId('review').replaceChildren(...mastery.responses.map(response => {
      const item = document.createElement('li');
      item.className = response.ok ? 'review-correct' : 'review-wrong';
      const heading = document.createElement('strong');
      write(heading, (response.ok ? 'Riktig – ' : 'Feil – ') + response.prompt);
      const explanation = document.createElement('p');
      write(explanation, 'Ditt svar: ' + response.text + '. Fasit: ' + response.correct + '. ' + response.explanation);
      item.append(heading, explanation);
      AutoLabUI.reviewMethod(item, response, write);
      return item;
    }));
    selectView('result');
    byId('resultTitle').focus({ preventScroll: true });
  }

  const feedbackText = (state, title, detail) => feedback('feedback', state, title, detail, write);
  // Noen desimaltastaturer mangler minus. Samme knapp vises uansett fasit.
  if (isProcess) byId('toggleSign').onclick = () => {
    const input = byId('driveAnswer');
    if (input.readOnly) return;
    const value = input.value.trim();
    input.value = /^[-−]/.test(value) ? value.slice(1) : '-' + value.replace(/^\+/, '');
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  };

  byId('quizForm').addEventListener('submit', event => {
    event.preventDefault();
    if ((view !== 'practice' && view !== 'test') || (view === 'practice' && practiceComplete)) return;
    const response = quiz.read(question);
    if (!response) {
      feedbackText('info', 'Mangler svar', 'Skriv et gyldig tall eller velg et alternativ.');
      revealFeedback('feedback');
      return;
    }
    if (view === 'test') {
      closeKeyboard();
      if (mastery.accept(response)) {
        finishAssessment();
      } else {
        question = mastery.current;
        quiz.render(question, mastery.position);
        jumpTo('quiz');
      }
      return;
    }

    const eventContext = context();
    if (eventContext) AutoLabData.attempt(eventContext, question, response.ok);
    if (response.ok) {
      practiceComplete = true;
      quiz.lockPractice('correct');
      feedbackText('correct', '✓ Riktig svar!', question.explanation);
    } else {
      quiz.markWrong();
      feedbackText('wrong', '✗ Ikke helt riktig', 'Se hvilke størrelser eller begreper oppgaven spør etter. Prøv igjen eller åpne hintet.');
    }
    revealFeedback('feedback', response.ok ? 'next' : null);
  });

  byId('hint').onclick = () => {
    if (view !== 'practice' || practiceComplete) return;
    detailedHint('feedback', question.hint, write);
    revealFeedback('feedback');
  };
  byId('solution').onclick = () => {
    if (view !== 'practice' || practiceComplete) return;
    practiceComplete = true;
    quiz.lockPractice();
    feedbackText('info', 'Løsning: ' + quiz.answerText(question), question.explanation);
    revealFeedback('feedback', 'next');
  };
  byId('next').onclick = nextPractice;
  byId('startTest').onclick = () => startAssessment(chapters[chapterIndex].questions);
  byId('retry').onclick = () => selectView('intro');
  byId('toTop').onclick = event => {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.querySelector('.drive-hero a').focus({ preventScroll: true });
  };
  for (const button of chapterButtons) {
    button.onclick = () => {
      if (allowLeave()) {
        selectChapter(chapters.findIndex(chapter => chapter.number === Number(button.dataset.chapter)));
      }
    };
  }

  const chapterFromHash = () => chapters.findIndex(chapter => location.hash === '#kapittel-' + chapter.number);
  window.addEventListener('hashchange', () => {
    const index = chapterFromHash();
    if (index === -1 || index === chapterIndex) return;
    if (allowLeave()) selectChapter(index);
    else history.replaceState(null, '', '#kapittel-' + chapters[chapterIndex].number);
  });
  const initial = chapterFromHash();
  selectChapter(Math.max(initial, 0), initial >= 0);
  AutoLabProfile.mount(byId('profile'), {
    allowSwitch: allowLeave,
    onChange(next, changed) {
      if (!changed) return;
      profile = next;
      loadProgress();
      selectChapter(chapterIndex, false);
    },
  });
})();
