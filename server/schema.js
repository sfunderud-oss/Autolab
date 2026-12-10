'use strict';

const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const INITIALS = /^[A-ZÆØÅ]{2,4}$/u;
const CLASS = /^[A-ZÆØÅ0-9][A-ZÆØÅ0-9-]{1,15}$/u;
const ID = /^[a-z0-9][a-z0-9:_-]{0,95}$/;
const MODULES = { maaleteknikk: 8, motorvern: 8, frekvens: 12, prosess: 13, systemer: 9 };
const common = ['hendelse_id', 'tid_utc', 'profil_id', 'initialer', 'klasse', 'modul_id', 'kapittel_id'];
const trailer = ['appversjon', 'datamiljo'];
const SCHEMA = {
  Testresultater: [...common, 'nivaa', 'riktige', 'antall', 'andel', ...trailer],
  Aktivitet: [...common, 'aktivitet_id', 'type', 'aktiv_sek', ...trailer],
  Feilanalyse: [...common, 'oppgave_id', 'begrep_id', 'riktig', ...trailer],
};
const exact = (value, keys) => !!value && typeof value === 'object' && !Array.isArray(value)
  && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const match = (value, regex) => typeof value === 'string' && regex.test(value);
const whole = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
const studentClass = value => match(value, CLASS);
const initials = value => match(value, INITIALS);
const day = 86400000;

function validTime(value, now) {
  if (!match(value, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)) return false;
  const time = new Date(value);
  return Number.isFinite(time.valueOf()) && time.toISOString() === value
    && time.valueOf() >= now - 90 * day && time.valueOf() <= now + 300000;
}

function rowFor(event, student, environment, now) {
  if (!exact(event, ['table', 'data']) || typeof event.table !== 'string' || !Object.hasOwn(SCHEMA, event.table)) return null;
  const { table, data } = event;
  if (!exact(data, SCHEMA[table].filter(key => !['profil_id', 'initialer', 'klasse', 'andel', 'datamiljo'].includes(key)))
    || !match(data.hendelse_id, UUID) || !validTime(data.tid_utc, now)
    || !match(data.appversjon, /^\d{1,4}\.\d{1,4}\.\d{1,4}$/)
    || typeof data.modul_id !== 'string' || !Object.hasOwn(MODULES, data.modul_id)) return null;
  const chapter = typeof data.kapittel_id === 'string' && /^k([1-9][0-9]?)$/.exec(data.kapittel_id);
  if ((!chapter || Number(chapter[1]) > MODULES[data.modul_id])
    && !(data.modul_id === 'motorvern' && data.kapittel_id === 'industri')) return null;
  if (table === 'Testresultater') {
    if (!chapter || !['grunnniva', 'videregaende'].includes(data.nivaa)
      || (data.nivaa === 'videregaende' && data.modul_id !== 'motorvern')
      || !whole(data.antall, 1, 40) || !whole(data.riktige, 0, data.antall)) return null;
  } else if (table === 'Aktivitet') {
    if (!match(data.aktivitet_id, ID) || !['fullfort', 'aktiv_tid'].includes(data.type)
      || (data.type === 'aktiv_tid'
        ? data.aktivitet_id !== 'arbeidstid' || !whole(data.aktiv_sek, 1, 60)
        : data.aktivitet_id === 'arbeidstid' || data.aktiv_sek !== 0)) return null;
  } else if (!match(data.oppgave_id, ID) || !match(data.begrep_id, ID) || !whole(data.riktig, 0, 1)) return null;
  const values = { ...data, profil_id: student.id, initialer: student.initials, klasse: student.className, datamiljo: environment };
  if (table === 'Testresultater') values.andel = data.riktige / data.antall;
  return SCHEMA[table].map(key => values[key]);
}

module.exports = { SCHEMA, UUID, MODULES, exact, rowFor, studentClass, initials, day };
