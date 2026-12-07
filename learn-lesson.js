'use strict';

const AutoLabLesson = (() => {
  const { plainText } = AutoLabUI;
  const mounted = new WeakMap();
  const phases = {
    predict: 'Forutsi',
    observe: 'Observer',
    explain: 'Forklar',
    apply: 'Anvend',
  };

  function renderLesson(root, chapter, { activities = {}, write = plainText, startAssessment, completeActivity } = {}) {
    const controller = new AbortController();
    const { signal } = controller;
    const initializers = [];
    const content = document.createDocumentFragment();

    function text(tag, value) {
      const element = document.createElement(tag);
      write(element, value);
      return element;
    }

    function list(items, tag = 'ul') {
      const element = document.createElement(tag);
      for (const item of items) element.append(text('li', item));
      return element;
    }

    function section(title) {
      const element = document.createElement('section');
      if (title) {
        element.setAttribute('aria-label', title);
        element.append(text('h3', title));
      }
      return element;
    }

    function renderActivity(element, block) {
      const fields = new Map();
      function addPrompt(phase) {
        const prompt = block.prompts?.[phase];
        if (!prompt) return;
        const label = text('span', phases[phase] + ' – ' + prompt);
        const field = document.createElement('textarea');
        field.name = phase;
        field.rows = 2;
        const group = document.createElement('label');
        group.className = 'lesson-response';
        group.append(label, field);
        element.append(group);
        fields.set(phase, field);
      }

      if (block.instructions?.length) element.append(list(block.instructions, 'ol'));
      addPrompt('predict');
      if (block.type === 'activity') {
        const mount = activities[block.activity];
        if (!Object.hasOwn(activities, block.activity) || typeof mount !== 'function') {
          throw new Error('Ukjent læringsaktivitet: ' + block.activity);
        }
        const host = document.createElement('div');
        host.className = 'lesson-activity';
        element.append(host);
        initializers.push(() => mount(host, {
          signal,
          mode: block.mode ?? 'guided',
          config: block.config,
          readResponses: () => Object.fromEntries([...fields].map(([key, field]) => [key, field.value])),
        }));
      }
      addPrompt('observe');
      addPrompt('explain');
      addPrompt('apply');
    }

    content.append(text('h2', chapter.title));
    if (chapter.objectives?.length) {
      const objectives = section('Læringsmål');
      objectives.append(list(chapter.objectives));
      content.append(objectives);
    }
    if (chapter.introduction) content.append(text('p', chapter.introduction));

    for (const block of chapter.blocks ?? []) {
      const title = block.title ?? (block.type === 'safety' ? 'Sikkerhet' : '');
      const element = section(block.disclosure ? '' : title);
      switch (block.type) {
        case 'text':
        case 'safety': {
          if (block.type === 'safety') element.className = 'lesson-safety';
          const body = block.disclosure ? document.createElement('details') : element;
          if (block.disclosure) {
            body.append(text('summary', title));
            element.append(body);
          }
          for (const paragraph of block.paragraphs ?? []) body.append(text('p', paragraph));
          if (block.bullets?.length) body.append(list(block.bullets));
          break;
        }
        case 'figure': {
          const figure = document.createElement('figure');
          const image = document.createElement('img');
          image.src = block.src;
          image.alt = block.alt;
          figure.append(image);
          if (block.caption) figure.append(text('figcaption', block.caption));
          element.append(figure);
          break;
        }
        case 'activity':
        case 'task':
          renderActivity(element, block);
          if (completeActivity && block.type === 'activity') {
            const button = text('button', 'Marker utforskingen som fullført');
            button.type = 'button';
            button.className = 'secondary';
            button.addEventListener('click', () => {
              completeActivity(block.activityId ? block.activity + '-' + block.activityId : block.activity);
              button.textContent = 'Utforsking fullført';
              button.disabled = true;
            }, { signal });
            element.append(button);
          }
          break;
        default:
          throw new Error('Ukjent læringsblokk: ' + block.type);
      }
      content.append(element);
    }

    if (chapter.questions?.length && startAssessment) {
      const assessment = section('Mestringstest');
      const button = text('button', 'Start mestringstest');
      button.type = 'button';
      button.addEventListener('click', () => startAssessment(chapter.questions), { signal });
      assessment.append(button);
      content.append(assessment);
    }

    if (chapter.sources?.length) {
      const sources = section('Kilder og avgrensninger');
      const references = document.createElement('ul');
      for (const { title, url, reference } of chapter.sources) {
        const item = document.createElement('li');
        if (url) {
          const link = text('a', title);
          link.href = url;
          item.append(link);
        } else {
          write(item, title);
        }
        if (reference) item.append(' · ', text('span', reference));
        references.append(item);
      }
      sources.append(references);
      content.append(sources);
    }

    function unmount() {
      if (signal.aborted) return;
      controller.abort();
      root.replaceChildren();
      mounted.delete(root);
    }

    mounted.get(root)?.();
    root.classList.add('lesson-content');
    root.replaceChildren(content);
    mounted.set(root, unmount);
    try {
      for (const initialize of initializers) {
        const cleanup = initialize();
        if (typeof cleanup === 'function') signal.addEventListener('abort', cleanup, { once: true });
      }
    } catch (error) {
      unmount();
      throw error;
    }
    return unmount;
  }

  return { renderLesson };
})();
