'use strict';

const AutoLabUI = (() => {
  const byId = id => document.getElementById(id);
  const show = (id, visible) => { byId(id).hidden = !visible; };

  function showPanels(panels, visible) {
    for (const id of panels) show(id, id === visible);
  }

  function canLeaveTest(mode, message) {
    return mode !== 'test' || window.confirm(message);
  }

  // A section may belong to several views, such as the shared quiz form.
  function lessonNavigation({ attribute, sections, intro, canLeave, change }) {
    const tabs = [...document.querySelectorAll(`[${attribute}]`)];
    const destination = tab => tab.getAttribute(attribute);
    for (const tab of tabs) {
      tab.addEventListener('click', () => {
        if (canLeave()) change(destination(tab));
      });
    }

    return mode => {
      for (const [id, views] of Object.entries(sections)) show(id, views.includes(mode));
      const active = mode === 'test' || mode === 'result' ? intro : mode;
      for (const tab of tabs) tab.setAttribute('aria-pressed', String(destination(tab) === active));
    };
  }

  function masteryLevel(score) {
    if (score === null) return 'Ikke testet';
    if (score >= 85) return 'God mestring';
    if (score >= 60) return 'Under utvikling';
    return 'Trenger mer øving';
  }

  function jumpTo(id) {
    const element = byId(id);
    if (element && !element.hidden) element.scrollIntoView?.({ block: 'start', behavior: 'instant' });
  }

  function revealFeedback(id, nextId) {
    const message = byId(id);
    const next = nextId ? byId(nextId) : null;
    const rect = message.getBoundingClientRect();
    const height = window.visualViewport?.height || window.innerHeight;
    const bottom = next ? next.getBoundingClientRect().bottom : rect.bottom;
    if (rect.top >= 8 && bottom <= height - 12) return;
    if (next && bottom - rect.top > height - 24) {
      next.scrollIntoView({ block: 'end', behavior: 'instant' });
    } else {
      jumpTo(id);
    }
  }

  function plainText(element, value) {
    element.textContent = String(value ?? '');
  }

  function feedback(id, state, title = '', detail = '', write = plainText) {
    const element = byId(id);
    element.dataset.state = state;
    element.replaceChildren();
    if (!state) return;

    const heading = document.createElement('strong');
    heading.className = 'answer-heading';
    write(heading, title);
    element.append(heading);
    if (detail) {
      const explanation = document.createElement('span');
      explanation.className = 'answer-detail';
      write(explanation, detail);
      element.append(explanation);
    }
  }

  function reviewMethod(item, response, write = plainText) {
    if (response.ok || !response.method) return;
    const method = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = 'Slik kan du tenke neste gang';
    const text = document.createElement('p');
    write(text, response.method);
    method.append(summary, text);
    item.append(method);
  }

  function detailedHint(id, { text, formula, symbols }, write = plainText) {
    const element = byId(id);
    element.dataset.state = 'info';
    element.replaceChildren();

    const part = (tag, value, className = '') => {
      const node = document.createElement(tag);
      node.className = className;
      write(node, value);
      return node;
    };
    element.append(part('strong', 'Slik kommer du videre', 'hint-heading'), part('p', text));
    if (formula) element.append(part('div', formula, 'hint-formula'));
    if (!symbols) return;
    const list = document.createElement('dl');
    list.className = 'hint-symbols';
    for (const [symbol, description] of symbols) {
      list.append(part('dt', symbol), part('dd', description));
    }
    element.append(part('strong', 'Hva betyr symbolene?', 'hint-heading'), list);
  }

  function markAnswer(inputId, choiceName, state, locked = false) {
    const input = byId(inputId);
    const stateClass = state ? 'answer-' + state : '';
    input.className = stateClass;
    input.readOnly = locked;
    for (const radio of document.getElementsByName(choiceName)) {
      radio.disabled = locked;
      if (radio.parentElement) radio.parentElement.className = radio.checked ? stateClass : '';
    }
  }

  function closeKeyboard() {
    const element = document.activeElement;
    if (element?.tagName === 'INPUT') element.blur();
  }

  function formatNumber(value, useGrouping = true) {
    return Number(value).toLocaleString('nb-NO', { maximumFractionDigits: 2, useGrouping });
  }

  // Mobiltastatur med inputmode=decimal kan mangle minus.
  function addSignButton(input) {
    const row = document.createElement('div');
    row.className = 'signed-answer';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'secondary';
    button.textContent = '−';
    button.title = 'Sett inn eller fjern minus';
    button.setAttribute('aria-label', 'Bytt fortegn');
    button.setAttribute('aria-controls', input.id);
    input.before(row);
    row.append(input, button);
    button.onclick = () => {
      if (input.readOnly || input.disabled) return;
      const value = input.value.trim();
      input.value = /^[-−]/.test(value) ? value.slice(1) : '-' + value.replace(/^\+/, '');
      input.dispatchEvent(new Event('input', {bubbles:true}));
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    };
  }

  function parseNumber(value) {
    const normalized = value.trim().replace(/\s/g, '').replace(/^−/, '-').replace(',', '.');
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) return null;
    const number = Number(normalized);
    return Number.isFinite(number) ? number : null;
  }

  function textRenderer(notation) {
    const symbols = Object.keys(notation).sort((a, b) => b.length - a.length);
    if (!symbols.length) return plainText;
    const alternatives = symbols.map(symbol => symbol.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&'));
    const pattern = new RegExp(
      '(?<![\\p{L}\\p{N}_])(?:' + alternatives.join('|') + ')(?![\\p{L}\\p{N}_])', 'gu'
    );

    return (element, value) => {
      const text = String(value ?? '');
      const matches = [...text.matchAll(pattern)];
      element.replaceChildren();
      let position = 0;
      for (const match of matches) {
        const [base, index] = notation[match[0]];
        const symbol = document.createElement('span');
        const subscript = document.createElement('sub');
        symbol.className = 'technical-symbol';
        subscript.textContent = index;
        symbol.append(base, subscript);
        element.append(text.slice(position, match.index), symbol);
        position = match.index + match[0].length;
      }
      if (position < text.length) element.append(text.slice(position));
    };
  }

  function renderPrompt(element, prompt, write = plainText) {
    const parts = prompt.split('\n\n');
    element.className = parts.length > 1 ? 'structured-question' : '';
    if (parts.length === 1) {
      write(element, prompt);
      return;
    }
    const data = document.createElement('span');
    const task = document.createElement('span');
    data.className = 'question-data';
    task.className = 'question-task';
    write(data, parts.slice(0, -1).join('\n\n'));
    write(task, parts.at(-1));
    element.replaceChildren(data, task);
  }

  return {
    byId, show, showPanels, canLeaveTest, lessonNavigation, masteryLevel,
    jumpTo, revealFeedback, feedback, detailedHint, reviewMethod, markAnswer, closeKeyboard,
    formatNumber, parseNumber, addSignButton, plainText, textRenderer, renderPrompt,
  };
})();
