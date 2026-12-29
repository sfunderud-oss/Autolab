'use strict';

const AutoLabQuiz = (() => {
  const { byId, show, feedback, markAnswer, closeKeyboard, plainText, formatNumber, parseNumber } = AutoLabUI;
  const { prepareQuestion } = AutoLabQuestions;
  const equalNumbers = (answer, expected) => Math.abs(answer - expected) <= .0050001;

  function createQuiz({
    inputId, numberBoxId, choicesId, choiceName, testLabel,
    solutionId, roundNoteId, format = formatNumber, write, writePrompt = plainText,
  }) {
    const input = byId(inputId);
    AutoLabUI.addSignButton(input);
    const choices = byId(choicesId);
    const submit = byId('submit');
    const hint = byId('hint');
    const next = byId('next');
    const solution = solutionId && byId(solutionId);

    function showChoices(question) {
      choices.replaceChildren();
      if (!question.choiceOrder) return;
      for (const [position, index] of question.choiceOrder.entries()) {
        const label = document.createElement('label');
        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = choiceName;
        radio.value = position;
        label.append(radio);
        const text = question.choices[index];
        if (write) {
          const span = document.createElement('span');
          write(span, text);
          label.append(span);
        } else {
          label.append(text);
        }
        choices.append(label);
      }
    }

    function render(question, position = null) {
      const practice = position === null;
      const numeric = question.choices === null;
      writePrompt(byId('prompt'), question.prompt);
      byId('prompt').dataset.questionId = question.id ?? '';
      byId('counter').textContent = practice ? 'Øvingsoppgave' : 'Spørsmål ' + position.number + ' av ' + position.size;
      byId('unit').textContent = question.unit;
      feedback('feedback', '');
      input.value = '';
      markAnswer(inputId, choiceName, '');
      next.className = 'secondary';
      next.textContent = 'Hopp over →';
      show(numberBoxId, numeric);
      show(choicesId, !numeric);
      show('hint', practice);
      show('next', practice);
      submit.disabled = hint.disabled = false;
      submit.textContent = practice ? 'Sjekk svar' : testLabel;
      if (solution) {
        solution.disabled = false;
        show(solutionId, practice);
      }
      if (roundNoteId) show(roundNoteId, numeric && !Number.isInteger(question.answer));
      showChoices(question);
    }

    function answerText(question, answer = question.answer) {
      return question.choices ? question.choices[answer] : [format(answer), question.unit].filter(Boolean).join(' ');
    }

    function read(question) {
      if (question.choices) {
        const radio = choices.querySelector('input:checked');
        if (!radio) return null;
        const answer = question.choiceOrder[Number(radio.value)];
        return { ok: answer === question.answer, text: answerText(question, answer) };
      }
      const answer = parseNumber(input.value);
      return answer === null ? null : {
        ok: equalNumbers(answer, question.answer),
        text: answerText(question, answer),
      };
    }

    function lockPractice(state = '') {
      submit.disabled = hint.disabled = true;
      if (solution) solution.disabled = true;
      next.textContent = 'Neste oppgave →';
      if (state === 'correct') next.className = 'ready';
      markAnswer(inputId, choiceName, state, true);
      closeKeyboard();
    }

    function markWrong() {
      markAnswer(inputId, choiceName, 'wrong');
    }

    return { render, read, answerText, lockPractice, markWrong };
  }

  function createMastery(definitions, answerText) {
    const questions = definitions.map(prepareQuestion);
    if (!questions.length) throw new Error('Mestringstesten må ha minst én oppgave.');
    const responses = [];
    return {
      get current() { return questions[responses.length]; },
      get position() { return { number: responses.length + 1, size: questions.length }; },
      get score() { return Math.round(100 * responses.filter(response => response.ok).length / questions.length); },
      responses,
      accept({ ok, text }) {
        const question = questions[responses.length];
        responses.push({
          ok, text, id: question.id, concept: question.concept, prompt: question.prompt,
          correct: answerText(question), explanation: question.explanation,
          method: question.hint?.text,
        });
        return responses.length === questions.length;
      },
    };
  }

  function recordPractice(progress, counter, { firstAttempt, usedHint, ok }) {
    if (firstAttempt) {
      progress[counter]++;
      if (ok && !usedHint) progress.first++;
    }
    if (ok) progress.solved++;
  }

  function recordMastery(progress, score) {
    progress.last = score;
    progress.best = Math.max(progress.best ?? 0, score);
    progress.tests++;
  }

  return { createQuiz, createMastery, equalNumbers, recordPractice, recordMastery };
})();
