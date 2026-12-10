'use strict';

const AutoLabProfile = (() => {
  const key = 'autolab.profile.v1';
  const initialsPattern = /^[A-ZÆØÅ]{2,4}$/u;
  const classPattern = /^[A-ZÆØÅ0-9][A-ZÆØÅ0-9-]{1,15}$/u;
  const uuidPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
  const uuid = () => {
    if (crypto.randomUUID) return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
    return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
  };
  let available = true;
  let verifiedAccount = null;
  let state = { profiles: [], active: null };
  function read() {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) { state = { profiles: [], active: null }; return; }
      const saved = JSON.parse(raw);
      if (!saved || !Array.isArray(saved.profiles)) return;
      const profiles = saved.profiles.filter(p => p && uuidPattern.test(p.id)
        && initialsPattern.test(p.initials) && classPattern.test(p.className));
      state = { profiles, active: saved.active };
    } catch {
      available = false;
    }
  }
  read();

  const current = () => state.profiles.find(profile => profile.id === state.active) ?? null;
  const ownsLegacy = (profile, shared = false) => !!profile && (shared ? state.profiles[0]
    : state.profiles.find(candidate => candidate.initials === profile.initials))?.id === profile.id;
  const isTest = profile => !!profile && /^(QX|ZX|X[A-Z])$/.test(profile.initials) && /^TEST-[A-Z0-9]{1,11}$/.test(profile.className);

  function activate(id, added) {
    if (available) read();
    if (added) state.profiles.push(added);
    if (!state.profiles.some(profile => profile.id === id)) return;
    state.active = id;
    try { localStorage.setItem(key, JSON.stringify(state)); }
    catch { available = false; }
  }

  function node(tag, value) {
    const element = document.createElement(tag);
    if (value) element.textContent = value;
    return element;
  }

  function mountCentral(host, onChange, allowSwitch, optional) {
    const local = node('div');
    const join = node('button', 'Knytt til en klasse');
    join.className = 'secondary';
    const badge = node('div');
    badge.className = 'profile-badge';
    const student = node('strong');
    student.id = 'student';
    const group = node('span');
    const renew = node('button', 'Bruk en ny elevkode');
    const logout = node('button', 'Logg ut elev');
    renew.className = logout.className = 'secondary';
    badge.append(node('span', 'Aktiv elev'), student, group, renew, logout);
    const panel = node('div');
    const heading = node('h2', 'Knytt elevprofil til en klasse');
    const form = node('form');
    const fields = node('div');
    fields.className = 'profile-fields';
    const button = node('button', 'Logg inn elev');
    const cancel = node('button', 'Lukk klasseskjema');
    cancel.type = 'button';
    cancel.className = 'secondary';
    const notice = node('p');
    notice.setAttribute('role', 'status');
    const sync = node('p');
    sync.dataset.syncStatus = '';

    function field(label, max, kind = 'text') {
      const wrapper = node('label', label);
      const input = node('input');
      input.type = kind;
      input.required = true;
      input.maxLength = max;
      input.autocomplete = kind === 'password' ? 'one-time-code' : 'off';
      input.spellcheck = false;
      wrapper.append(input);
      fields.append(wrapper);
      return input;
    }
    const init = field('Initialer', 4);
    const className = field('Klasse', 16);
    const code = field('Personlig tilgangskode', 70, 'password');
    const adoptLabel = node('label');
    const adopt = node('input');
    adopt.type = 'checkbox';
    adoptLabel.append(adopt, ' Knytt den aktive, lokale profilen til denne elevinnloggingen hvis den er min.');
    form.append(fields, adoptLabel, button);
    panel.append(heading, node('p', 'Bruk initialene dine, klassekoden og den personlige engangskoden fra læreren.'), form, cancel);
    host.replaceChildren(local, join, badge, panel, notice, sync);
    let profile = null;
    let editing = false;
    let busy = false;
    let revision = 0;

    const paintLocal = mount(local, { onChange: (value, changed) => {
      if (!profile) onChange(value, changed);
    }, allowSwitch, optional, localOnly: true });

    function paint(edit = editing) {
      editing = edit;
      badge.hidden = !profile;
      panel.hidden = !editing;
      join.hidden = !!profile || editing;
      local.hidden = !!profile || editing;
      student.textContent = profile?.initials ?? '';
      group.textContent = profile?.className ?? '';
      adoptLabel.hidden = !current() || !!current()?.centralId;
      button.disabled = busy;
      renew.disabled = logout.disabled = busy;
    }

    async function call(route, body) {
      const options = { cache: 'no-store', credentials: 'same-origin', signal: AbortSignal.timeout(10000) };
      if (body) Object.assign(options, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const response = await fetch(AutoLabDataConfig.api + 'student/' + route, options);
      return { status: response.status, data: await response.json() };
    }

    function clear() {
      if (available) read();
      state.active = null;
      try { localStorage.setItem(key, JSON.stringify(state)); }
      catch { available = false; }
      profile = null;
      verifiedAccount = null;
      paintLocal();
    }

    function apply(remote, adoptLocal = false) {
      if (available) read();
      const active = current();
      const saved = state.profiles.find(candidate => candidate.centralId === remote.id);
      const previous = saved ?? (adoptLocal && active && !active.centralId
        && active.initials === remote.initials && active.className === remote.className ? active : null);
      profile = { ...remote, id: previous?.id ?? remote.id, centralId: remote.id };
      verifiedAccount = remote.id;
      const position = state.profiles.findIndex(candidate => candidate.id === profile.id);
      if (position < 0) state.profiles.push(profile);
      else state.profiles[position] = profile;
      state.active = profile.id;
      try { localStorage.setItem(key, JSON.stringify(state)); }
      catch { available = false; }
    }

    function notify(before) {
      paint(false);
      if ((before?.id ?? null) !== (profile?.id ?? null)) onChange(profile ?? current(), true);
      document.dispatchEvent(new Event('autolab:central-session'));
    }

    async function restore() {
      if (busy) return;
      const run = ++revision;
      try {
        const reply = await call('session');
        if (run !== revision) return;
        const before = profile;
        if (reply.status === 200) apply(reply.data);
        else if (reply.status === 401 && profile) {
          document.dispatchEvent(new Event('autolab:profile-leaving'));
          clear();
          notice.textContent = 'Økten er utløpt. Bruk en ny kode fra læreren. Lokal progresjon er beholdt.';
        } else if (reply.status !== 401) throw new Error('Innloggingen kan ikke kontrolleres.');
        if (before || profile) notify(before);
      } catch {
        if (run === revision) notice.textContent = 'Inntil forbindelsen er tilbake, kan du fortsette i en læringsside du allerede har åpen.';
      }
    }

    join.onclick = () => {
      if (!allowSwitch()) return;
      init.value = current()?.initials ?? '';
      className.value = current()?.className ?? '';
      paint(true);
      code.focus();
    };
    cancel.onclick = () => { code.value = ''; paint(false); (profile ? renew : join).focus(); };
    renew.onclick = () => {
      if (!allowSwitch()) return;
      init.value = profile?.initials ?? '';
      className.value = profile?.className ?? '';
      paint(true);
      code.focus();
    };
    form.onsubmit = async event => {
      event.preventDefault();
      if (busy) return;
      revision++;
      busy = true;
      paint(true);
      notice.textContent = '';
      try {
        const result = await call('login', { initialer: init.value.trim().toLocaleUpperCase('nb-NO'),
          klasse: className.value.trim().toLocaleUpperCase('nb-NO'), code: code.value.trim() });
        code.value = '';
        if (result.status !== 200) throw new Error(result.data.error);
        const before = profile;
        document.dispatchEvent(new Event('autolab:profile-leaving'));
        apply(result.data, adopt.checked);
        busy = false;
        notify(before);
        notice.textContent = 'Eleven er logget inn.';
      } catch (error) {
        busy = false;
        paint(true);
        notice.textContent = error.message === 'Failed to fetch' ? 'Sjekk nettforbindelsen og prøv igjen.' : error.message;
      }
    };
    logout.onclick = async () => {
      if (!allowSwitch() || busy) return;
      revision++;
      busy = true;
      paint(false);
      document.dispatchEvent(new Event('autolab:profile-leaving'));
      try {
        const { status } = await call('logout', {});
        if (status !== 200) throw new Error();
        clear();
        window.location.assign('./');
      } catch {
        notice.textContent = 'Du må være på nett for å avslutte økten. Prøv igjen når forbindelsen er tilbake.';
        busy = false;
        paint(false);
      }
    };
    window.addEventListener('pageshow', event => { if (event.persisted) void restore(); });
    window.addEventListener('storage', event => {
      if (event.key !== key || busy) return;
      try {
        const incoming = JSON.parse(event.newValue);
        if ((incoming?.active ?? null) !== (profile?.id ?? null)) void restore();
      } catch { /* En skadet lokal profil skal ikke endre økten. */ }
    });
    paint();
    void restore();
  }

  function mount(host, { onChange = () => {}, allowSwitch = () => true, optional = false, localOnly = false } = {}) {
    if (!localOnly && typeof AutoLabDataConfig !== 'undefined' && AutoLabDataConfig.mode === 'central') {
      return mountCentral(host, onChange, allowSwitch, optional);
    }
    const badge = node('div');
    badge.className = 'profile-badge';
    const label = node('span', 'Aktiv profil');
    const initials = node('strong');
    initials.id = localOnly ? 'local-student' : 'student';
    const className = node('span');
    const change = node('button', 'Bytt profil');
    change.id = 'switch';
    change.type = 'button';
    change.className = 'secondary';
    badge.append(label, initials, className, change);

    const panel = node('div');
    const heading = node('h2', 'Start læringen');
    const scope = node('p', 'Profilen lagres i denne nettleseren. Bruk initialer og klassekode. Profilen gir ingen sikker innlogging.');
    const form = node('form');
    form.id = 'loginForm';
    const fields = node('div');
    fields.className = 'profile-fields';
    function field(title, name, pattern, maxLength) {
      const wrapper = node('label', title);
      const input = node('input');
      input.name = name;
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.required = true;
      input.maxLength = maxLength;
      input.addEventListener('input', () => { input.value = input.value.toLocaleUpperCase('nb-NO'); });
      wrapper.append(input);
      fields.append(wrapper);
      return { input, pattern };
    }
    const initialField = field('Initialer', 'initialer', initialsPattern, 4);
    const classField = field('Klasse', 'klasse', classPattern, 16);
    const submit = node('button', 'Start / fortsett');
    const error = node('p');
    error.setAttribute('role', 'alert');
    const previous = node('div');
    previous.className = 'profile-choices';
    const newProfileNote = node('p', 'Velg en lagret profil for å fortsette, eller fyll ut feltene for å opprette en ny.');
    const cancel = node('button', 'Tilbake til aktiv profil');
    cancel.type = 'button';
    cancel.className = 'secondary';
    const notice = node('p');
    notice.setAttribute('role', 'status');
    form.append(fields, submit, error);
    panel.append(heading, scope, newProfileNote, previous, form, cancel);
    host.replaceChildren(badge, panel, notice);

    function paint(edit = !current()) {
      const profile = current();
      initials.textContent = profile?.initials ?? 'Ingen';
      className.textContent = profile ? '· ' + profile.className : '';
      badge.hidden = edit && !profile;
      change.hidden = edit;
      cancel.hidden = !profile;
      newProfileNote.hidden = !state.profiles.length;
      panel.hidden = !edit;
      notice.textContent = available ? '' : 'Profilen gjelder bare på denne siden fordi lokal lagring er sperret.';
      previous.replaceChildren();
      if (!edit) return;
      for (const [index, saved] of state.profiles.entries()) {
        if (profile?.id === saved.id) continue;
        const button = node('button', 'Velg ' + saved.initials + ' · ' + saved.className + ' (profil ' + (index + 1) + ')');
        button.type = 'button';
        button.className = 'secondary';
        button.addEventListener('click', () => choose(saved.id));
        previous.append(button);
      }
    }

    function choose(id, added) {
      document.dispatchEvent(new Event('autolab:profile-leaving'));
      activate(id, added);
      paint(false);
      onChange(current(), true);
    }
    change.addEventListener('click', () => {
      if (!allowSwitch()) return;
      initialField.input.value = classField.input.value = error.textContent = '';
      paint(true);
      initialField.input.focus();
    });
    cancel.addEventListener('click', () => paint(false));
    form.addEventListener('submit', event => {
      event.preventDefault();
      const normalized = [initialField, classField].map(({ input }) => input.value.trim().toLocaleUpperCase('nb-NO'));
      if (![initialField, classField].every(({ pattern }, index) => pattern.test(normalized[index]))) {
        error.textContent = 'Bruk 2–4 bokstaver som initialer og en klassekode på 2–16 tegn med bokstaver, tall eller bindestrek.';
        return;
      }
      const profile = { id: uuid(), initials: normalized[0], className: normalized[1] };
      error.textContent = '';
      choose(profile.id, profile);
    });
    window.addEventListener('storage', event => {
      if (event.key !== key) return;
      const previousId = current()?.id;
      document.dispatchEvent(new Event('autolab:profile-leaving'));
      read();
      if (previousId !== current()?.id) {
        paint();
        onChange(current(), true);
      }
    });
    if (optional && !current()) {
      paint(false);
      change.textContent = 'Velg profil';
    } else paint();
    onChange(current(), false);
    return () => paint(!optional && !current());
  }

  return { current, mount, ownsLegacy, isTest, uuid, classAccount: () => verifiedAccount };
})();
