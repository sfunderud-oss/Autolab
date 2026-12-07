/* Google Apps Script V8. TEST only. Settings and deployment are described in DATA.md. */
const COMMON = ['hendelse_id', 'tid_utc', 'profil_id', 'initialer', 'klasse', 'modul_id', 'kapittel_id'];
const TRAILER = ['appversjon', 'datamiljo'];
const SCHEMA = {
  Testresultater: [...COMMON, 'nivaa', 'riktige', 'antall', 'andel', ...TRAILER],
  Aktivitet: [...COMMON, 'aktivitet_id', 'type', 'aktiv_sek', ...TRAILER],
  Feilanalyse: [...COMMON, 'oppgave_id', 'begrep_id', 'riktig', ...TRAILER],
};
const MODULES = { maaleteknikk: 8, motorvern: 8, frekvens: 12, prosess: 4 };
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const ID = /^[a-z0-9][a-z0-9:_-]{0,95}$/;
const BATCH_LIMIT = 20;

function exactKeys(value, keys) {
  return value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === keys.length
    && keys.every(key => Object.prototype.hasOwnProperty.call(value, key));
}
function matches(value, pattern) {
  return typeof value === 'string' && pattern.test(value);
}
function whole(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}
function validTime(value) {
  if (!matches(value, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)) return false;
  const timestamp = new Date(value);
  return Number.isFinite(timestamp.getTime()) && timestamp.toISOString() === value
    && timestamp.getTime() <= Date.now() + 300000;
}
function eventRow(event) {
  if (!exactKeys(event, ['table', 'data']) || typeof event.table !== 'string'
    || !Object.prototype.hasOwnProperty.call(SCHEMA, event.table)) return null;
  const { table, data } = event;
  const headers = SCHEMA[table];
  if (!exactKeys(data, headers.filter(key => key !== 'andel'))) return null;
  if (!matches(data.hendelse_id, UUID) || !matches(data.profil_id, UUID) || !validTime(data.tid_utc)
    || !matches(data.initialer, /^(QX|ZX|X[A-Z])$/) || !matches(data.klasse, /^TEST-[A-Z0-9]{1,11}$/)
    || !matches(data.appversjon, /^\d{1,4}\.\d{1,4}\.\d{1,4}$/) || data.datamiljo !== 'TEST'
    || typeof data.modul_id !== 'string' || !Object.prototype.hasOwnProperty.call(MODULES, data.modul_id)
    || typeof data.kapittel_id !== 'string') return null;
  const chapter = /^k([1-9][0-9]?)$/.exec(data.kapittel_id);
  if ((!chapter || Number(chapter[1]) > MODULES[data.modul_id])
    && !(data.modul_id === 'motorvern' && data.kapittel_id === 'industri')) return null;
  let ratio;
  if (table === 'Testresultater') {
    if (!['grunnniva', 'videregaende'].includes(data.nivaa)
      || (data.nivaa === 'videregaende' && data.modul_id !== 'motorvern')
      || !whole(data.antall, 1, 40) || !whole(data.riktige, 0, data.antall)
      || !chapter) return null;
    ratio = data.riktige / data.antall;
  } else if (table === 'Aktivitet') {
    if (!matches(data.aktivitet_id, ID) || !['fullfort', 'aktiv_tid'].includes(data.type)
      || (data.type === 'aktiv_tid'
        ? data.aktivitet_id !== 'arbeidstid' || !whole(data.aktiv_sek, 1, 60)
        : data.aktivitet_id === 'arbeidstid' || data.aktiv_sek !== 0)) return null;
  } else if (!matches(data.oppgave_id, ID) || !matches(data.begrep_id, ID) || !whole(data.riktig, 0, 1)) {
    return null;
  }
  return headers.map(key => key === 'andel' ? ratio : data[key]);
}

function sheetTables(book) {
  const tables = {};
  for (const [name, headers] of Object.entries(SCHEMA)) {
    const sheet = book.getSheetByName(name);
    if (!sheet) throw new Error('Mangler arkfane.');
    const cells = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
    if (!headers.every((label, i) => cells[i] === label)) throw new Error('Overskriftene stemmer ikke.');
    tables[name] = sheet;
  }
  return tables;
}

function receiveBatch(payload, book, lock, flush) {
  if (!exactKeys(payload, ['events']) || !Array.isArray(payload.events)
    || !whole(payload.events.length, 1, BATCH_LIMIT)
    || !payload.events.every(event => matches(event?.data?.hendelse_id, UUID))) return { status: 'invalid' };
  const accepted = [], duplicates = [], rejected = [];
  const unique = new Map();
  for (const event of payload.events) {
    const id = event.data.hendelse_id;
    if (unique.has(id)) return { status: 'invalid' };
    unique.set(id, { table: event.table, row: eventRow(event) });
  }
  if (!lock.tryLock(8000)) return { status: 'retry' };
  try {
    const tables = sheetTables(book);
    const rows = Object.fromEntries(Object.keys(tables).map(name => [name, []]));
    const present = new Set();
    for (const sheet of Object.values(tables)) {
      const count = sheet.getLastRow() - 1;
      if (count > 10000) return { status: 'retry' };
      if (count > 0) {
        for (const [id] of sheet.getRange(2, 1, count, 1).getValues()) if (id) present.add(id);
      }
    }
    for (const [id, event] of unique) {
      if (!event.row) rejected.push(id);
      else if (present.has(id)) duplicates.push(id);
      else { rows[event.table].push(event.row); accepted.push(id); }
    }
    for (const [name, values] of Object.entries(rows)) {
      if (!values.length) continue;
      const sheet = tables[name];
      const start = sheet.getLastRow() + 1;
      const extra = start + values.length - 1 - sheet.getMaxRows();
      if (extra > 0) sheet.insertRowsAfter(sheet.getMaxRows(), extra);
      sheet.getRange(start, 2, values.length, 1).setNumberFormat('@');
      sheet.getRange(start, 1, values.length, SCHEMA[name].length).setValues(values);
      flush();
    }
    return { status: 'ok', accepted, duplicates, rejected };
  } finally {
    lock.releaseLock();
  }
}

function sameSignature(actual, expected) {
  if (typeof actual !== 'string' || actual.length !== expected.length) return false;
  let different = 0;
  for (let i = 0; i < expected.length; i++) different |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return different === 0;
}

function reply(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(event) {
  try {
    const content = event?.postData?.contents;
    if (typeof content !== 'string' || content.length > 45000) return reply({ status: 'invalid' });
    const envelope = JSON.parse(content);
    if (!exactKeys(envelope, ['issued', 'body', 'signature']) || !Number.isSafeInteger(envelope.issued)
      || Math.abs(Date.now() - envelope.issued) > 120000 || typeof envelope.body !== 'string'
      || envelope.body.length > 32000) return reply({ status: 'denied' });
    const settings = PropertiesService.getScriptProperties();
    const secret = settings.getProperty('AUTOLAB_SIGNING_SECRET');
    if (settings.getProperty('AUTOLAB_ENV') !== 'TEST' || !secret || secret.length < 32) {
      return reply({ status: 'denied' });
    }
    const signature = Utilities.base64EncodeWebSafe(
      Utilities.computeHmacSha256Signature(envelope.issued + '.' + envelope.body, secret, Utilities.Charset.UTF_8)
    ).replace(/=+$/, '');
    if (!sameSignature(envelope.signature, signature)) return reply({ status: 'denied' });
    const book = SpreadsheetApp.openById(settings.getProperty('AUTOLAB_SPREADSHEET_ID'));
    return reply(receiveBatch(JSON.parse(envelope.body), book, LockService.getScriptLock(), () => SpreadsheetApp.flush()));
  } catch {
    return reply({ status: 'retry' });
  }
}

// Kjør manuelt som eier for å gi tilgang og sjekke strukturen uten å skrive rader.
function kontrollerTestark() {
  const settings = PropertiesService.getScriptProperties();
  if (settings.getProperty('AUTOLAB_ENV') !== 'TEST') throw new Error('Sett AUTOLAB_ENV til TEST.');
  const book = SpreadsheetApp.openById(settings.getProperty('AUTOLAB_SPREADSHEET_ID'));
  sheetTables(book);
}
