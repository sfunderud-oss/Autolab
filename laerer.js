'use strict';

(() => {
  const find = id => document.getElementById(id);
  const login = find('teacher-login'), panel = find('teacher-panel'), status = find('teacher-status');
  const list = find('class-list'), roster = find('student-list'), members = find('members-panel');
  const codeBox = find('code-panel'), codeInput = find('issued-code');
  const personal = AutoLabDataConfig.personalLogin === true;
  if (personal) {
    find('issue-code').textContent = 'Lag personlig elevlenke';
    find('copy-code').textContent = 'Kopier lenke';
    codeBox.querySelector('label').textContent = 'Personlig engangslenke';
  }
  const statistics = find('statistics-form'), results = find('statistics-result');
  const usageResults = find('usage-result');
  const feedback = find('feedback-form'), feedbackField = key => feedback.elements.namedItem(key);
  const params = new URLSearchParams(location.search);
  const modules = new Map([...feedbackField('module').options].filter(option => option.value)
    .map(option => [option.value, option.textContent]));
  let loading = 0;
  let statisticsRevision = 0;
  let session;
  let pendingFeedback;
  let challengeRevision = 0;

  if (!AutoLabDataConfig.teacherPanel) {
    status.textContent = 'Lærerpanelet åpnes fra den offisielle AutoLab-nettsiden.';
    return;
  }

  const resume = params.get('fortsett');
  const courseLink = /^(maaleteknikk|motorvern|frekvens|prosess|systemer)\.html$/.test(resume ?? '')
    ? new URL(resume, location.href) : null;
  if (courseLink) courseLink.hash = location.hash;
  feedbackField('module').value = params.get('modul') ?? '';
  feedbackField('chapter').value = (params.get('kapittel') ?? '').slice(0, 8);
  feedbackField('task').value = (params.get('oppgave') ?? '').slice(0, 96);
  const version = params.get('versjon');
  feedbackField('version').value = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(version ?? '') ? version : AutoLabDataConfig.appVersion;
  for (const [key, name] of modules) find('statistics-module').add(new Option(name, key));
  const today = Date.now(), osloDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Oslo',
    year: 'numeric', month: '2-digit', day: '2-digit' });
  statistics.elements.from.value = osloDate.format(today - 29 * 86400000);
  statistics.elements.to.value = osloDate.format(today);

  function display(text) { status.textContent = text; }
  function clearCode() { codeInput.value = ''; codeBox.hidden = true; }
  function clearStaffCode() { find('staff-code').value = ''; find('staff-code-panel').hidden = true; }
  function clearStatistics() { statisticsRevision++; results.replaceChildren(); }
  function showLogin() {
    session = null;
    resetChallenge();
    find('factory-report').replaceChildren();
    for (const id of ['game-global', 'game-class']) resetGameForm(find(id));
    loading++;
    clearStatistics();
    usageResults.replaceChildren();
    clearCode();
    clearStaffCode();
    roster.replaceChildren();
    list.replaceChildren();
    find('statistics-student').replaceChildren(new Option('Alle elever', ''));
    find('feedback-list').replaceChildren();
    find('staff-list').replaceChildren();
    find('staff-classes').replaceChildren();
    feedbackField('message').value = '';
    find('feedback-status').textContent = '';
    pendingFeedback = undefined;
    panel.hidden = true;
    login.hidden = false;
  }

  async function request(route, body, isLogin = false) {
    const options = { credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(10000) };
    if (body) Object.assign(options, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const response = await fetch(AutoLabDataConfig.api + 'teacher/' + route, options);
    const result = await response.json();
    if (response.status === 401 && !isLogin) showLogin();
    if (!response.ok) throw new Error(result.error || 'Tjenesten kunne ikke fullføre.');
    return result;
  }

  function action(control, task) {
    control.addEventListener('click', async () => {
      control.disabled = true;
      try { await task(); }
      catch (error) { display(error.message); }
      finally { control.disabled = false; }
    });
  }

  function resetGameForm(form) {
    form.reset();
    form.querySelector('fieldset').disabled = true;
    form.querySelector('[role="status"]').textContent = '';
  }

  function gameRoute(klasse) {
    return klasse ? 'classes/' + encodeURIComponent(klasse) + '/game' : 'game';
  }

  async function loadGameForm(form, klasse = '') {
    const owner = session;
    const revision = Number(form.dataset.revision || 0) + 1;
    form.dataset.revision = revision;
    const active = () => session === owner && (!klasse || list.value === klasse)
      && Number(form.dataset.revision) === revision;
    const status = form.querySelector('[role="status"]');
    const fieldset = form.querySelector('fieldset');
    try {
      const state = await request(gameRoute(klasse));
      if (!active()) return;
      form.elements.game.checked = state.game;
      form.elements.competition.checked = state.competition;
      if (klasse) find('factory-challenge').hidden = !(state.game && state.competition);
      status.textContent = klasse ? 'Klassens valg gjelder innenfor tillatelsene for AutoLab.' : '';
      fieldset.disabled = false;
    } catch (error) { if (active()) status.textContent = error.message; }
    form.onsubmit = async event => {
      event.preventDefault();
      if (!active() || fieldset.disabled) return;
      const values = { game: form.elements.game.checked, competition: form.elements.competition.checked };
      fieldset.disabled = true;
      try {
        await request(gameRoute(klasse), values);
        if (active()) {
          resetChallenge();
          if (klasse) find('factory-challenge').hidden = !(values.game && values.competition);
          else if (list.value) await loadGameForm(find('game-class'), list.value);
        }
        if (active()) status.textContent = klasse ? 'Valgene er lagret for ' + klasse + '.' : 'Tillatelsene er lagret.';
      } catch (error) { if (active()) status.textContent = error.message; }
      finally { if (active()) fieldset.disabled = false; }
    };
  }

  function resetChallenge() {
    challengeRevision++;
    find('team-challenge').hidden = true;
    find('team-round').replaceChildren();
    find('start-duel').textContent = 'Start lagduell';
    find('factory-challenge').hidden = true;
    find('challenge-result').replaceChildren();
  }

  action(find('load-challenge'), async () => {
    const selected = list.value;
    const revision = ++challengeRevision;
    const target = find('challenge-result');
    target.textContent = 'Henter felles milepæler …';
    try {
      const data = await request('classes/' + encodeURIComponent(selected) + '/challenge');
      if (revision !== challengeRevision || !session || selected !== list.value) return;
      target.replaceChildren();
      find('team-challenge').hidden = data.enabled !== true;
      if (!data.enabled) find('team-round').replaceChildren();
      if (!data.classes.length) {
        target.textContent = 'Ingen delbare milepæler. Oversikten krever tilstrekkelig store klasser med konkurranse aktivert.';
        return;
      }
      const description = document.createElement('p');
      description.textContent = 'En milepæl betyr at minst halvparten av de aktive elevene har mestret en stasjon. Små grupper skjermes.';
      target.append(description);
      showTable('Felles milepæler', ['Deltakerklasse', 'Oppnådde stasjoner'], data.classes.map(row =>
        [row.name, row.milestones.map(id => modules.get(id) || id).join(', ') || 'Ingen delbar milepæl ennå']), target);
    } catch (error) {
      if (revision === challengeRevision && session) target.textContent = error.message;
    }
  });

  find('start-duel').onclick = () => {
    const round = find('team-round');
    const start = find('start-duel');
    if (round.childElementCount) {
      round.replaceChildren();
      start.textContent = 'Start lagduell';
      return;
    }
    start.textContent = 'Avslutt lagduell';
    const criteria = ['Registrerte et referanseforsøk', 'Forklarte én endring i trendgrafen',
      'Stabiliserte prosessen ved en ny last'];
    for (const name of ['Lag A', 'Lag B']) {
      const team = document.createElement('fieldset');
      const legend = document.createElement('legend');
      legend.textContent = name;
      team.append(legend);
      const checks = criteria.map(text => {
        const label = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'checkbox';
        label.append(input, ' ' + text);
        team.append(label);
        return input;
      });
      const result = document.createElement('output');
      function update() {
        const reached = checks.filter(input => input.checked).length;
        result.textContent = reached === criteria.length ? 'Arbeidsordren er overlevert.' :
          reached + ' av ' + criteria.length + ' kriterier demonstrert';
      }
      team.addEventListener('change', update);
      update();
      team.append(result);
      round.append(team);
    }
  };

  function showFactoryReport(klasse, students) {
    const target = find('factory-report');
    target.replaceChildren();
    const rows = [];
    for (const student of students) {
      if (student.state !== 'active') continue;
      for (const [station, proof] of Object.entries(student.progress?.factory || {})) {
        rows.push([student.initials + ' · ' + student.id.slice(0, 8), modules.get(station) || station,
          proof.level, proof.xp, new Date(proof.time).toLocaleDateString('nb-NO', { timeZone: 'Europe/Oslo' })]);
      }
    }
    if (rows.length) showTable('Kompetansebevis i ' + klasse, ['Elev', 'Fagmodul', 'Nivå', 'XP', 'Oppnådd'], rows, target);
    else target.textContent = 'Ingen registrerte kompetansebevis i ' + klasse + '.';
  }

  function formatStatus(student) {
    if (student.state === 'blocked') return 'Sperret';
    if (student.state === 'deleting') return 'Avventer sletting';
    if (student.state === 'active') return 'Aktiv';
    if (student.codeUntil < Date.now()) return personal ? 'Lenken er utløpt' : 'Koden er utløpt';
    return personal ? 'Lenke utstedt' : 'Kode utstedt';
  }

  function showCode(result) {
    codeInput.value = personal ? new URL('./#elevlenke=' + encodeURIComponent(result.code), location.href).href : result.code;
    codeBox.hidden = false;
    codeInput.focus();
    codeInput.select();
  }

  async function loadStudents() {
    const revision = ++loading;
    const selected = list.value;
    resetChallenge();
    const gameClass = find('game-class');
    resetGameForm(gameClass);
    gameClass.hidden = !selected;
    find('factory-report').replaceChildren();
    if (!selected) { members.hidden = true; return; }
    gameClass.querySelector('legend').textContent = 'Klasseinnstillinger for ' + selected;
    void loadGameForm(gameClass, selected);
    const students = await request('classes/' + encodeURIComponent(selected) + '/students');
    if (revision !== loading || selected !== list.value || !session) return;
    const studentFilter = find('statistics-student');
    const retainedStudent = studentFilter.value;
    studentFilter.replaceChildren(new Option('Alle elever', ''));
    find('members-heading').textContent = 'Elever i ' + selected;
    roster.replaceChildren();
    if (!students.length) {
      const item = document.createElement('li');
      item.textContent = personal ? 'Klassen har ingen registrerte elever.' : 'Klassen har ingen registrerte elevkoder.';
      roster.append(item);
    }
    for (const student of students) {
      if (student.initials && student.state !== 'deleting') {
        studentFilter.add(new Option(student.initials + ' · ' + student.id.slice(0, 8), student.id));
      }
      const item = document.createElement('li');
      const label = document.createElement('strong');
      label.textContent = (student.initials ?? 'Uregistrert elev') + ' · ' + student.id.slice(0, 8);
      const detail = document.createElement('p');
      const progress = student.progress;
      const last = progress.last ? ' · siste test ' + Math.round(progress.last.score * 100) + ' %' : '';
      detail.textContent = formatStatus(student) + ' · ' + progress.tests + ' tester · ' + progress.activities
        + ' aktiviteter · ' + progress.attempts + ' svar (' + progress.incorrect + ' feil)' + last;
      item.append(label, detail);
      if (student.state !== 'deleting') {
        const actions = document.createElement('div');
        actions.className = 'teacher-actions';
        function button(text, task) {
          const control = document.createElement('button');
          control.type = 'button';
          control.className = 'secondary';
          control.textContent = text;
          action(control, task);
          actions.append(control);
        }
        button(personal ? 'Gi ny tilgang' : 'Erstatt kode', async () => {
          if (!confirm(personal ? 'Sperre tidligere innlogging og lage en ny lenke? Resultatene beholdes.'
            : 'Tidligere koder og økter sperres. Vil du lage en ny kode?')) return;
          const result = await request('classes/' + encodeURIComponent(selected) + '/codes', { studentId: student.id });
          await loadStudents();
          if (selected === list.value) showCode(result);
        });
        if (student.state !== 'blocked') button('Sperr elev', async () => {
          await request('students/' + student.id + '/block', {});
          await loadStudents();
          display('Elevens økter og eventuelle ubrukte koder er sperret.');
        });
        if (session.role === 'admin') button('Slett elevdata', async () => {
          if (!confirm('Vil du sperre profilen og bestille varig sletting av elevens lagrede resultater?')) return;
          await request('students/' + student.id + '/delete', {});
          await loadStudents();
          display('Sletting er bestilt. Profilen er sperret med en gang.');
        });
        item.append(actions);
      }
      roster.append(item);
    }
    if ([...studentFilter.options].some(option => option.value === retainedStudent)) studentFilter.value = retainedStudent;
    showFactoryReport(selected, students);
    members.hidden = false;
  }

  async function loadClasses(preferred = list.value) {
    const classes = await request('classes');
    if (!session) return;
    clearStatistics();
    list.replaceChildren();
    for (const { name } of classes) list.add(new Option(name, name));
    statistics.querySelector('button').disabled = !classes.length;
    if (!classes.length) list.add(new Option('Ingen klasser tilgjengelig', ''));
    if (session.role === 'admin') {
      find('staff-classes').replaceChildren(...classes.map(({ name }) => {
        const label = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.name = 'classes';
        input.value = name;
        label.append(input, ' ' + name);
        return label;
      }));
      find('staff-form').querySelector('button').disabled = !classes.length;
    }
    if (preferred && classes.some(entry => entry.name === preferred)) list.value = preferred;
    await loadStudents();
  }

  async function loadExport() {
    const { lastSuccess, waiting } = await request('export');
    const count = waiting > 50 ? 'Over 50' : String(waiting);
    const when = lastSuccess ? 'Siste arkeksport ' + new Date(lastSuccess).toLocaleString('nb-NO') + '.' : 'Ingen arkeksport er registrert ennå.';
    find('export-status').textContent = when + ' ' + count + ' ventende hendelser.';
  }

  async function showPanel(active) {
    session = active;
    const sheet = find('sheet-link');
    if (session.sheetUrl) { sheet.href = session.sheetUrl; sheet.hidden = false; }
    else { sheet.removeAttribute('href'); sheet.hidden = true; }
    login.hidden = true;
    panel.hidden = false;
    for (const section of panel.querySelectorAll('[data-statistics]')) section.hidden = !session.statistics;
    for (const section of panel.querySelectorAll('[data-admin]')) section.hidden = !session.statistics || session.role !== 'admin';
    for (const section of panel.querySelectorAll('[data-usage]')) section.hidden = !session.usage;
    find('teacher-role').textContent = { admin: 'Administrator', teacher: 'Lærer · tildelte klasser', feedback: 'Faglig tilbakemelding' }[session.role];
    find('feedback-history').hidden = session.role === 'feedback';
    find('statistics-unavailable').hidden = session.statistics || AutoLabDataConfig.mode !== 'local';
    display(session.environment === 'TEST' && AutoLabDataConfig.mode === 'central' ? 'TEST · bruk fiktive profiler' : '');
    if (location.hash === '#tilbakemelding') find('tilbakemelding').scrollIntoView();
    const work = [];
    if (session.statistics) work.push(loadClasses());
    if (session.statistics && session.role === 'admin') work.push(loadExport(), loadStaff(), loadGameForm(find('game-global')));
    if (session.role !== 'feedback') work.push(loadFeedback());
    await Promise.all(work);
  }

  find('teacher-form').onsubmit = async event => {
    event.preventDefault();
    const input = event.currentTarget.elements.key;
    const key = input.value.trim();
    input.value = '';
    try {
      const active = await request('login', { key }, true);
      if (courseLink) location.replace(courseLink.href);
      else await showPanel(active);
    }
    catch (error) { display(error.message); }
  };
  find('class-form').onsubmit = async event => {
    event.preventDefault();
    const input = event.currentTarget.elements.klasse;
    const klasse = input.value.trim().toLocaleUpperCase('nb-NO');
    try {
      await request('classes', { klasse });
      input.value = '';
      clearCode();
      await loadClasses(klasse);
      display('Klassen er opprettet.');
    } catch (error) { display(error.message); }
  };
  list.onchange = () => {
    clearCode();
    clearStatistics();
    members.hidden = true;
    find('statistics-student').replaceChildren(new Option('Alle elever', ''));
    loadStudents().catch(error => display(error.message));
  };
  action(find('issue-code'), async () => {
    const selected = list.value;
    const result = await request('classes/' + encodeURIComponent(selected) + '/codes', {});
    await loadStudents();
    if (selected === list.value) showCode(result);
  });
  action(find('copy-code'), async () => {
    codeInput.select();
    try { await navigator.clipboard.writeText(codeInput.value); display(personal ? 'Lenken er kopiert.' : 'Koden er kopiert.'); }
    catch { display('Koden er markert. Kopier den fra feltet.'); }
  });
  find('hide-code').onclick = clearCode;
  find('hide-staff-code').onclick = clearStaffCode;
  action(find('copy-staff-code'), async () => {
    const input = find('staff-code');
    input.select();
    try { await navigator.clipboard.writeText(input.value); display('Koden er kopiert.'); }
    catch { display('Koden er markert. Kopier den fra feltet.'); }
  });
  action(find('teacher-logout'), async () => {
    await request('logout', {});
    showLogin();
    display('Lærerøkten er avsluttet.');
  });
  window.addEventListener('pagehide', () => { clearCode(); clearStaffCode(); });
  window.addEventListener('pageshow', event => {
    if (event.persisted) void request('session').then(showPanel).catch(error => { showLogin(); display(error.message); });
  });

  async function loadStaff() {
    const rows = await request('staff');
    if (!session || session.role !== 'admin') return;
    find('staff-list').replaceChildren(...rows.map(row => {
      const item = document.createElement('li');
      item.textContent = row.label + ' · ' + row.classes.join(', ') + ' ';
      const revoke = document.createElement('button');
      revoke.type = 'button';
      revoke.className = 'secondary';
      revoke.textContent = 'Trekk tilbake tilgang';
      action(revoke, async () => {
        await request('staff/' + row.id + '/revoke', {});
        clearStaffCode();
        await loadStaff();
        display('Lærertilgangen er trukket tilbake.');
      });
      item.append(revoke);
      return item;
    }));
  }

  find('staff-form').onsubmit = async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const button = form.querySelector('button');
    button.disabled = true;
    clearStaffCode();
    try {
      const result = await request('staff', { label: data.get('label').trim(), classes: data.getAll('classes') });
      form.reset();
      const input = find('staff-code');
      input.value = result.code;
      find('staff-code-panel').hidden = false;
      input.focus();
      input.select();
      await loadStaff();
    } catch (error) { display(error.message); }
    finally { button.disabled = false; }
  };

  async function loadFeedback() {
    const rows = await request('feedback');
    if (!session || session.role === 'feedback') return;
    find('feedback-list').replaceChildren(...rows.map(row => {
      const item = document.createElement('li');
      const title = document.createElement('strong');
      title.textContent = [modules.get(row.module), row.chapter, row.task, 'v' + row.version].filter(Boolean).join(' · ');
      const message = document.createElement('p');
      message.textContent = row.message;
      item.append(title, message);
      return item;
    }));
  }

  feedback.onsubmit = async event => {
    event.preventDefault();
    const button = feedback.querySelector('button');
    const receipt = find('feedback-status');
    button.disabled = true;
    receipt.textContent = '';
    const values = Object.fromEntries([...new FormData(feedback)].map(([key, value]) => [key, value.trim()]));
    const signature = JSON.stringify(values);
    if (pendingFeedback?.signature !== signature) pendingFeedback = { signature, id: crypto.randomUUID() };
    try {
      const result = await request('feedback', { id: pendingFeedback.id, ...values });
      feedbackField('message').value = '';
      pendingFeedback = undefined;
      receipt.textContent = 'Tilbakemeldingen er mottatt. Referanse ' + result.id;
      if (session?.role && session.role !== 'feedback') await loadFeedback();
    } catch (error) {
      if (session) receipt.textContent = error.message;
      else display(error.message);
    }
    finally { button.disabled = false; }
  };

  const percent = score => score == null ? '–' : Math.round(score * 100) + ' %';
  function showTable(title, headers, rows, target = results) {
    const heading = document.createElement('h3');
    heading.textContent = title;
    target.append(heading);
    if (!rows.length) {
      const empty = document.createElement('p');
      empty.textContent = 'Ingen treff i det valgte utvalget.';
      target.append(empty);
      return;
    }
    const scroll = document.createElement('div');
    scroll.className = 'teacher-table';
    scroll.tabIndex = 0;
    scroll.setAttribute('role', 'region');
    scroll.setAttribute('aria-label', title);
    const table = document.createElement('table');
    const head = table.createTHead().insertRow();
    for (const name of headers) {
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = name;
      head.append(th);
    }
    const tbody = table.createTBody();
    for (const row of rows) {
      const record = tbody.insertRow();
      for (const value of row) record.insertCell().textContent = value;
    }
    scroll.append(table);
    target.append(scroll);
  }

  action(find('load-usage'), async () => {
    const current = session;
    if (!current?.usage) return;
    const rows = await request('usage');
    if (session !== current) return;
    usageResults.replaceChildren();
    showTable('Bruk per uke og fagmodul', ['Uke fra', 'Side', 'Sidevisninger', 'Fullførte tester', 'Fullførte aktiviteter'],
      rows.map(row => [row.week, row.module === 'home' ? 'Forsiden' : modules.get(row.module),
        row.visits, row.tests, row.activities]), usageResults);
  });

  function showStatistics(data) {
    results.replaceChildren();
    const summary = document.createElement('p');
    const minutes = Math.round(data.activeSeconds / 60);
    summary.textContent = data.tests + ' testforsøk · ' + data.activities + ' fullførte aktiviteter · ' + minutes
      + ' min aktiv tid · ' + data.incorrect + ' feilsvar av ' + data.attempts
      + ' · Snitt av siste forsøk per elev ' + percent(data.average) + ' (' + data.studentsWithTests + ' elever)';
    results.append(summary);
    showTable('Mestring per kapittel', ['Fagmodul', 'Kapittel', 'Nivå', 'Forsøk', 'Elever', 'Snitt av siste forsøk'],
      data.chapters.map(row => [modules.get(row.module), row.chapter,
        row.level === 'videregaende' ? 'Videregående' : 'Grunnnivå', row.tests, row.students, percent(row.average)]));
    showTable('Siste testforsøk', ['Elev', 'Fagmodul', 'Kapittel', 'Dato', 'Resultat'],
      data.history.map(row => [row.student + ' · ' + row.studentId.slice(0, 8), modules.get(row.module), row.chapter,
        new Date(row.time).toLocaleString('nb-NO', { timeZone: 'Europe/Oslo' }), percent(row.score)]));
    showTable('Fullførte aktiviteter og industrioppdrag', ['Fagmodul', 'Kapittel', 'Aktivitets-ID', 'Fullføringer'],
      data.completed.map(row => [modules.get(row.module), row.chapter, row.activity, row.count]));
    showTable('Vanlige feilsvar', ['Fagmodul', 'Kapittel', 'Fagbegrep', 'Feil', 'Svar'],
      data.errors.map(row => [modules.get(row.module), row.chapter, row.concept, row.incorrect, row.attempts]));
  }

  statistics.onchange = clearStatistics;
  statistics.onsubmit = async event => {
    event.preventDefault();
    const selected = list.value;
    if (!selected || !session?.statistics) return;
    const revision = ++statisticsRevision;
    const query = new URLSearchParams(new FormData(statistics));
    const output = document.createElement('p');
    output.textContent = 'Henter statistikk …';
    results.replaceChildren(output);
    try {
      const data = await request('classes/' + encodeURIComponent(selected) + '/statistics?' + query);
      if (revision === statisticsRevision && selected === list.value) showStatistics(data);
    } catch (error) {
      if (revision === statisticsRevision) output.textContent = error.message;
    }
  };
  request('session').then(showPanel).catch(error => {
    if (login.hidden) { showLogin(); display(error.message); }
  });
})();
