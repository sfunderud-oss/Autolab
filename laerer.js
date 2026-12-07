'use strict';

(() => {
  const find = id => document.getElementById(id);
  const login = find('teacher-login'), panel = find('teacher-panel'), status = find('teacher-status');
  const list = find('class-list'), roster = find('student-list'), members = find('members-panel');
  const codeBox = find('code-panel'), codeInput = find('issued-code');
  let loading = 0;

  if (AutoLabDataConfig.mode !== 'central') {
    status.textContent = 'Læreradministrasjon åpnes i AutoLabs sentrale tjeneste.';
    return;
  }

  function display(text) { status.textContent = text; }
  function clearCode() { codeInput.value = ''; codeBox.hidden = true; }
  function showLogin() { clearCode(); roster.replaceChildren(); panel.hidden = true; login.hidden = false; }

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

  function formatStatus(student) {
    if (student.state === 'blocked') return 'Sperret';
    if (student.state === 'deleting') return 'Avventer sletting';
    if (student.state === 'active') return 'Aktiv';
    if (student.codeUntil < Date.now()) return 'Koden er utløpt';
    return 'Kode utstedt';
  }

  function showCode(result) {
    codeInput.value = result.code;
    codeBox.hidden = false;
    codeInput.focus();
    codeInput.select();
  }

  async function loadStudents() {
    const revision = ++loading;
    const selected = list.value;
    if (!selected) { members.hidden = true; return; }
    const students = await request('classes/' + encodeURIComponent(selected) + '/students');
    if (revision !== loading || selected !== list.value) return;
    find('members-heading').textContent = 'Elever i ' + selected;
    roster.replaceChildren();
    if (!students.length) {
      const item = document.createElement('li');
      item.textContent = 'Klassen har ingen registrerte elevkoder.';
      roster.append(item);
    }
    for (const student of students) {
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
        button('Erstatt kode', async () => {
          if (!confirm('Tidligere koder og økter sperres. Vil du lage en ny kode?')) return;
          const result = await request('classes/' + encodeURIComponent(selected) + '/codes', { studentId: student.id });
          await loadStudents();
          if (selected === list.value) showCode(result);
        });
        if (student.state !== 'blocked') button('Sperr elev', async () => {
          await request('students/' + student.id + '/block', {});
          await loadStudents();
          display('Elevens økter og eventuelle ubrukte koder er sperret.');
        });
        button('Slett elevdata', async () => {
          if (!confirm('Vil du sperre profilen og bestille varig sletting av elevens lagrede resultater?')) return;
          await request('students/' + student.id + '/delete', {});
          await loadStudents();
          display('Sletting er bestilt. Profilen er sperret med en gang.');
        });
        item.append(actions);
      }
      roster.append(item);
    }
    members.hidden = false;
  }

  async function loadClasses(preferred = list.value) {
    const classes = await request('classes');
    list.replaceChildren();
    for (const { name } of classes) list.add(new Option(name, name));
    if (preferred && classes.some(entry => entry.name === preferred)) list.value = preferred;
    await loadStudents();
  }

  async function loadExport() {
    const { lastSuccess, waiting } = await request('export');
    const count = waiting > 50 ? 'Over 50' : String(waiting);
    const when = lastSuccess ? 'Siste arkeksport ' + new Date(lastSuccess).toLocaleString('nb-NO') + '.' : 'Ingen arkeksport er registrert ennå.';
    find('export-status').textContent = when + ' ' + count + ' ventende hendelser.';
  }

  async function showPanel(session) {
    const sheet = find('sheet-link');
    if (session.sheetUrl) { sheet.href = session.sheetUrl; sheet.hidden = false; }
    else sheet.hidden = true;
    login.hidden = true;
    panel.hidden = false;
    display(session.environment === 'TEST' ? 'TEST · bruk fiktive profiler' : 'Produksjonsmiljø');
    await Promise.all([loadClasses(), loadExport()]);
  }

  find('teacher-form').onsubmit = async event => {
    event.preventDefault();
    const input = event.currentTarget.elements.key;
    const key = input.value.trim();
    input.value = '';
    try { await showPanel(await request('login', { key }, true)); }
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
  list.onchange = () => { clearCode(); loadStudents().catch(error => display(error.message)); };
  action(find('issue-code'), async () => {
    const selected = list.value;
    const result = await request('classes/' + encodeURIComponent(selected) + '/codes', {});
    await loadStudents();
    if (selected === list.value) showCode(result);
  });
  action(find('copy-code'), async () => {
    codeInput.select();
    try { await navigator.clipboard.writeText(codeInput.value); display('Koden er kopiert.'); }
    catch { display('Koden er markert. Kopier den fra feltet.'); }
  });
  find('hide-code').onclick = clearCode;
  action(find('teacher-logout'), async () => {
    await request('logout', {});
    showLogin();
    display('Lærerøkten er avsluttet.');
  });
  window.addEventListener('pagehide', clearCode);
  request('session').then(showPanel).catch(error => {
    if (login.hidden) { showLogin(); display(error.message); }
  });
})();
