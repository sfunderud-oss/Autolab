'use strict';

const AutoLabQuestions = (() => {
  // Fra null for flervalg. Regneoppgaver bruker selve tallverdien.
  function defineQuestion({
    id, topic, level, prompt, answer, unit = '', choices = null, explanation,
    hint = null, source = null, concept = null,
  }) {
    if ([id, topic, level, prompt].some(value => typeof value !== 'string' || !value.trim())) {
      throw new TypeError('Oppgaven må ha id, tema, nivå og oppgavetekst.');
    }
    const validAnswer = choices === null
      ? Number.isFinite(answer)
      : Array.isArray(choices) && Number.isInteger(answer) && answer >= 0 && answer < choices.length;
    if (!validAnswer) {
      throw new TypeError('Oppgaven har en ugyldig fasit: ' + id);
    }
    return { id, topic, level, prompt, answer, unit, choices, explanation, hint, source, concept };
  }

  // Behold de faglige dataene i modulens eksisterende oppgavebank.
  function legacyQuestion(row, { bankId, originals, topic, level, hint, concept, variantId }) {
    const [prompt, value, key, explanation] = row;
    const originalIndex = originals.indexOf(row);
    const id = originalIndex < 0 ? bankId + ':variant:' + (variantId ?? 1) : bankId + ':' + (originalIndex + 1);
    const choices = Array.isArray(value) ? value : null;
    return defineQuestion({
      id, topic, level, prompt, explanation, hint, choices, concept,
      answer: choices ? key : value,
      unit: choices ? '' : key,
    });
  }

  function shuffle(items) {
    const shuffled = [...items];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  function prepareQuestion(question) {
    const choiceOrder = question.choices ? shuffle(question.choices.map((_, index) => index)) : null;
    return { ...question, choiceOrder };
  }

  return { defineQuestion, legacyQuestion, shuffle, prepareQuestion };
})();
