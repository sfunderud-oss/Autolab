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

  function mount(host, { onChange = () => {}, allowSwitch = () => true, optional = false } = {}) {
    const badge = node('div');
    badge.className = 'profile-badge';
    const label = node('span', 'Aktiv profil');
    const initials = node('strong');
    initials.id = 'student';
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
  }

  return { current, mount, ownsLegacy, isTest, uuid };
})();
