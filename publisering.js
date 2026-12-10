'use strict';

(() => {
  if (AutoLabDataConfig.mode === 'local') {
    const syncPanel = document.getElementById('test-sync');
    if (syncPanel) syncPanel.hidden = true;
  }
  const link = document.getElementById('fagmelding');
  if (!link) return;
  const module = location.pathname.split('/').at(-1).replace(/\.html$/, '');
  function updateLink() {
    const url = new URL('laerer.html#tilbakemelding', location.href);
    const chapterTitle = document.getElementById('chapterTitle');
    const position = chapterTitle?.getClientRects().length && /^0*([1-9][0-9]*)/.exec(chapterTitle.textContent)?.[1];
    const chapter = /^#kapittel-([1-9][0-9]*)$/.exec(location.hash)?.[1] ?? position;
    const prompt = document.getElementById('prompt');
    if (module && module !== 'index') url.searchParams.set('modul', module);
    if (chapter) url.searchParams.set('kapittel', 'k' + chapter);
    if (prompt?.getClientRects().length && prompt.dataset.questionId) url.searchParams.set('oppgave', prompt.dataset.questionId);
    url.searchParams.set('versjon', AutoLabDataConfig.appVersion);
    link.href = url.href;
  }
  link.addEventListener('click', updateLink);
  link.addEventListener('focus', updateLink);
  updateLink();
})();
