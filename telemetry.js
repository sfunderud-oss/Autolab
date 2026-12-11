'use strict';

const AutoLabData = (() => {
  const central = AutoLabDataConfig.mode === 'central';
  const prefix = central ? 'autolab.central.queue.' : 'autolab.test.queue.';
  const account = () => AutoLabProfile.classAccount();
  const canCapture = profile => AutoLabDataConfig.mode !== 'local'
    && (central ? !!account() && profile?.centralId === account() : AutoLabProfile.isTest(profile));
  const maxPending = 2000;
  const batchSize = 20;
  const endpoint = central ? AutoLabDataConfig.api + 'events' : AutoLabDataConfig.endpoint;
  let sending = false;
  let retryAt = 0;
  let retryDelay = 1000;
  let issue = '';
  const memory = new Map();

  function recordUsage(module, metric) {
    if (!AutoLabDataConfig.usage || !module) return;
    void fetch(AutoLabDataConfig.api + 'usage', {
      method: 'POST', credentials: 'omit', keepalive: true, redirect: 'error', referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ module, metric }),
    }).catch(() => { /* Offentlig bruksstatistikk skal ikke stanse læringen. */ });
  }

  function queue() {
    const entries = new Map(memory);
    try {
      for (const key of Object.keys(localStorage)) {
        if (!key.startsWith(prefix)) continue;
        try {
          const saved = JSON.parse(localStorage.getItem(key));
          if (saved?.data?.hendelse_id === key.slice(prefix.length) && typeof saved.data.tid_utc === "string") entries.set(key, saved);
        } catch { /* En skadet køpost skal ikke stoppe andre poster. */ }
      }
    } catch { /* Midlertidig kø i minnet. */ }
    return [...entries.entries()].filter(([, event]) => !central || (account() && event.owner === account())).sort((a, b) => a[1].data.tid_utc.localeCompare(b[1].data.tid_utc));
  }

  function refresh() {
    const status = document.querySelector('[data-sync-status]');
    if (status) status.textContent = central && !account() ? '' : issue
      || (queue().length + (central ? ' hendelser venter på synkronisering.' : ' hendelser venter i TEST-kø.'));
  }

  function add(table, context, fields, profile = AutoLabProfile.current()) {
    if (!canCapture(profile) || !context) return;
    if (queue().length >= maxPending) {
      issue = 'Køen er full. Nye hendelser legges ikke til før køen er behandlet.';
      refresh();
      return;
    }
    const id = AutoLabProfile.uuid();
    const data = {
      hendelse_id: id, tid_utc: new Date().toISOString(), modul_id: context.module,
      kapittel_id: context.chapter, ...fields, appversjon: AutoLabDataConfig.appVersion,
    };
    if (!central) Object.assign(data, { profil_id: profile.id, initialer: profile.initials, klasse: profile.className, datamiljo: 'TEST' });
    const key = prefix + id;
    const event = central ? { owner: profile.centralId, table, data } : { table, data };
    try { localStorage.setItem(key, JSON.stringify(event)); }
    catch { memory.set(key, event); issue = 'Lokal lagring er sperret. Køen kan gå tapt ved omlasting.'; }
    refresh();
    void flush();
  }

  function token() {
    try { return sessionStorage.getItem('autolab.test.token') ?? ''; }
    catch { return ''; }
  }

  async function flush() {
    const authenticatedAccount = account();
    if (sending || !endpoint || (central ? !authenticatedAccount : !token())
      || navigator.onLine === false || Date.now() < retryAt) return;
    const batch = queue().slice(0, batchSize);
    if (!batch.length) return;
    sending = true;
    try {
      const response = await fetch(endpoint, {
        method: 'POST', credentials: central ? 'same-origin' : 'omit', cache: 'no-store', redirect: 'error',
        headers: central ? { 'Content-Type': 'application/json' }
          : { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() },
        body: JSON.stringify({ ...(central ? { profile: authenticatedAccount } : {}),
          events: batch.map(([, { table, data }]) => ({ table, data })) }),
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) {
        const error = new Error('Mottaket svarte med en feil.');
        error.status = response.status;
        throw error;
      }
      const { accepted, duplicates, rejected } = await response.json();
      if (![accepted, duplicates, rejected].every(Array.isArray)) throw new Error('Mangler bekreftelse');
      const submitted = new Set(batch.map(([, event]) => event.data.hendelse_id));
      const successful = new Set([...accepted, ...duplicates]);
      if (![...successful, ...rejected].every(id => submitted.has(id)) || successful.size + rejected.length !== submitted.size
          || rejected.some(id => successful.has(id))) throw new Error('Ugyldig bekreftelse');
      for (const id of successful) {
        memory.delete(prefix + id);
        try { localStorage.removeItem(prefix + id); } catch { /* Lokal kø er sperret. */ }
      }
      for (const id of rejected) {
        const key = prefix + id;
        try {
          const value = localStorage.getItem(key);
          if (value) localStorage.setItem('autolab.test.rejected.' + id, value);
          localStorage.removeItem(key);
        } catch { /* Ingen bekreftet sletting når arkivering feiler. */ }
        memory.delete(key);
      }
      issue = rejected.length ? 'Noen hendelser ble avvist og flyttet til lokal feilkø.' : '';
      retryAt = 0;
      retryDelay = 1000;
    } catch (error) {
      retryAt = Date.now() + retryDelay + Math.random() * 250;
      retryDelay = Math.min(60000, retryDelay * 2);
      issue = central && [401, 403].includes(error.status) ? 'Økten kan ikke synkronisere. Bruk en gyldig kode for samme elev.'
        : 'Mottaket er utilgjengelig. Hendelser ligger i lokal kø.';
    } finally {
      sending = false;
      refresh();
      if (queue().length) setTimeout(flush, Math.max(250, retryAt - Date.now()));
    }
  }

  function attempt(context, question, correct) {
    add('Feilanalyse', context, {
      oppgave_id: question.id, begrep_id: question.concept || context.concept, riktig: correct ? 1 : 0,
    });
  }

  function completeTest(context, mastery) {
    const responses = mastery.responses;
    if (responses.length) recordUsage(context?.module, 'tests');
    add('Testresultater', context, {
      nivaa: context.level ?? 'grunnniva',
      riktige: responses.filter(response => response.ok).length, antall: responses.length,
    });
    for (const response of responses) attempt(context, response, response.ok);
  }

  function activity(context, id, type = 'fullfort', seconds = 0, profile) {
    if (type === 'fullfort') recordUsage(context?.module, 'activities');
    add('Aktivitet', context, { aktivitet_id: id, type, aktiv_sek: seconds }, profile);
  }

  function track(getContext) {
    let previousAt = null;
    let group = null;
    let elapsed = 0;
    function checkpoint() {
      const seconds = Math.min(60, Math.floor(elapsed / 1000));
      if (seconds && group) activity(group.context, 'arbeidstid', 'aktiv_tid', seconds, group.profile);
      group = null;
      elapsed = 0;
      previousAt = null;
    }
    function interact(event) {
      if (!event.isTrusted || event.repeat || document.hidden || !document.hasFocus()
        || event.target.closest?.('.profile-card')) return;
      const context = getContext();
      const profile = AutoLabProfile.current();
      if (!context || !canCapture(profile)) { checkpoint(); return; }
      const identity = context.module + '/' + context.chapter + '/' + profile.id;
      if (group?.identity !== identity) {
        checkpoint();
        group = { identity, context, profile };
      }
      const time = performance.now();
      if (previousAt !== null && time - previousAt <= 15000) elapsed += time - previousAt;
      previousAt = time;
    }
    for (const event of ['pointerdown', 'keydown', 'input']) document.addEventListener(event, interact, { passive: true, capture: true });
    document.addEventListener('visibilitychange', checkpoint);
    document.addEventListener('autolab:profile-leaving', checkpoint);
    window.addEventListener('blur', checkpoint);
    window.addEventListener('pagehide', checkpoint);
    setInterval(checkpoint, 60000);
    return { checkpoint };
  }

  function connectPanel(host) {
    const status = host.querySelector('[data-sync-status]');
    if (!status || central) { refresh(); return; }
    if (endpoint) {
      const form = document.createElement('form');
      const label = document.createElement('label');
      label.textContent = 'Tilgangskode for TEST ';
      const field = document.createElement('input');
      field.type = 'password';
      field.autocomplete = 'off';
      field.required = true;
      const submit = document.createElement('button');
      submit.textContent = 'Koble til TEST';
      label.append(field);
      form.append(label, submit);
      form.addEventListener('submit', event => {
        event.preventDefault();
        try { sessionStorage.setItem('autolab.test.token', field.value.trim()); }
        catch { issue = 'Øktlagring er sperret. Tilgangskoden kunne ikke lagres.'; }
        field.value = '';
        retryAt = 0;
        refresh();
        void flush();
      });
      status.before(form);
    }
    refresh();
  }

  document.addEventListener('autolab:central-session', () => { retryAt = 0; issue = ''; refresh(); void flush(); });
  window.addEventListener('online', () => { retryAt = 0; void flush(); });
  window.addEventListener('pageshow', flush);
  window.addEventListener('storage', event => { if (event.key?.startsWith(prefix)) refresh(); });
  if (AutoLabDataConfig.usage) {
    const file = location.pathname.split('/').at(-1);
    recordUsage(file && file !== 'index.html' ? file.replace(/\.html$/, '') : 'home', 'visits');
  }
  return { attempt, completeTest, activity, track, connectPanel };
})();
