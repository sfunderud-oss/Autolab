'use strict';

(() => {
  const syncPanel = document.getElementById('test-sync');
  if (syncPanel) syncPanel.hidden = true;
  const link = document.getElementById('fagmelding');
  const login = document.getElementById('lærerinnlogging');
  if (link) {
    const module = location.pathname.split('/').at(-1).replace(/\.html$/, '');
    const updateLink = () => {
      const url = new URL('tilbakemelding.html', location.href);
      const chapterTitle = document.getElementById('chapterTitle');
      const position = chapterTitle?.getClientRects().length && /^0*([1-9][0-9]*)/.exec(chapterTitle.textContent)?.[1];
      const chapter = /^#kapittel-([1-9][0-9]*)$/.exec(location.hash)?.[1] ?? position;
      const prompt = document.getElementById('prompt');
      if (module && module !== 'index') url.searchParams.set('modul', module);
      if (chapter) url.searchParams.set('kapittel', 'k' + chapter);
      if (prompt?.getClientRects().length && prompt.dataset.questionId) url.searchParams.set('oppgave', prompt.dataset.questionId);
      url.searchParams.set('versjon', AutoLabDataConfig.appVersion);
      link.href = url.href;
    };
    link.addEventListener('click', updateLink);
    link.addEventListener('focus', updateLink);
    updateLink();
  }
  if (!login) return;

  const form = document.getElementById('tilbakemelding');
  const status = document.getElementById('fagmelding-status');
  const field = name => form.elements.namedItem(name);
  const params = new URLSearchParams(location.search);
  const resume = params.get('fortsett');
  const courseLink = /^(maaleteknikk|motorvern|frekvens|prosess|systemer)\.html$/.test(resume ?? '')
    ? new URL(resume, location.href) : null;
  if (courseLink) courseLink.hash = location.hash;
  field('module').value = params.get('modul') ?? '';
  field('chapter').value = (params.get('kapittel') ?? '').slice(0, 8);
  field('task').value = (params.get('oppgave') ?? '').slice(0, 96);
  const viewedVersion = params.get('versjon');
  field('version').value = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(viewedVersion ?? '')
    ? viewedVersion : AutoLabDataConfig.appVersion;
  let pending;

  async function call(route, body) {
    const options = { cache: 'no-store', signal: AbortSignal.timeout(10000) };
    if (body) Object.assign(options, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    const response = await fetch(AutoLabDataConfig.api + 'teacher/' + route, options);
    if (!response.ok) {
      const error = new Error((await response.json()).error);
      error.status = response.status;
      throw error;
    }
    return response.json();
  }

  function showSession(authenticated) {
    login.hidden = authenticated;
    form.hidden = !authenticated;
  }

  async function submit(form, action) {
    const buttons = form.querySelectorAll('button');
    for (const button of buttons) button.disabled = true;
    status.textContent = '';
    try { await action(); }
    catch (error) {
      if (error.status === 401) showSession(false);
      status.textContent = error.status ? error.message : 'Tjenesten svarer ikke. Prøv igjen.';
    } finally {
      for (const button of buttons) button.disabled = false;
    }
  }

  login.addEventListener('submit', event => {
    event.preventDefault();
    const key = login.elements.namedItem('key');
    void submit(login, async () => {
      try { await call('login', { key: key.value.trim() }); }
      finally { key.value = ''; }
      if (courseLink) location.replace(courseLink.href);
      else showSession(true);
    });
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    void submit(form, async () => {
      const values = Object.fromEntries([...new FormData(form)].map(([name, value]) => [name, value.trim()]));
      const signature = JSON.stringify(values);
      if (pending?.signature !== signature) pending = { signature, id: crypto.randomUUID() };
      const result = await call('feedback', { id: pending.id, ...values });
      status.textContent = 'Tilbakemeldingen er mottatt. Referanse ' + result.id;
      field('message').value = '';
      pending = undefined;
    });
  });
  document.getElementById('lærer-ut').addEventListener('click', () => {
    void submit(form, async () => {
      await call('logout', {});
      field('message').value = '';
      pending = undefined;
      showSession(false);
    });
  });
  call('session').then(() => showSession(true), () => showSession(false));
})();
