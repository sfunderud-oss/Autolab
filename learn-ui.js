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

  return { byId, show, showPanels, canLeaveTest, lessonNavigation, masteryLevel };
})();
