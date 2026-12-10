'use strict';

const { SCHEMA } = require('./schema');
const { GoogleAuth, Impersonated } = require('google-auth-library');

async function reportClient(reporter) {
  const auth = new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform'] });
  return new Impersonated({
    sourceClient: await auth.getClient(), targetPrincipal: reporter,
    targetScopes: ['https://www.googleapis.com/auth/spreadsheets'], lifetime: 900,
  });
}

const endColumn = table => String.fromCharCode(64 + SCHEMA[table].length);
const address = ({ table, target }, column = 'A') => "'" + table + "'!A" + target + ':' + column + target;

function sheetsReport({ client, spreadsheetId }) {
  const base = 'https://sheets.googleapis.com/v4/spreadsheets/' + encodeURIComponent(spreadsheetId);
  async function request(suffix, data) {
    const response = await client.request({
      url: base + suffix, method: data ? 'POST' : 'GET', data, timeout: 10000, retry: false,
    });
    return response.data;
  }
  async function read(ranges) {
    const parameters = new URLSearchParams({ valueRenderOption: 'UNFORMATTED_VALUE' });
    for (const range of ranges) parameters.append('ranges', range);
    const { valueRanges } = await request('/values:batchGet?' + parameters);
    if (!Array.isArray(valueRanges) || valueRanges.length !== ranges.length) throw new Error('Ufullstendig arklesing.');
    return valueRanges.map(item => item.values ?? []);
  }

  async function inspect(scanExisting) {
    const tables = Object.keys(SCHEMA);
    const [metadata, values] = await Promise.all([
      request('?fields=sheets(properties(sheetId,title,gridProperties(rowCount,columnCount)))'),
      read(tables.map(table => "'" + table + "'!A1:" + endColumn(table) + (scanExisting ? '' : '1'))),
    ]);
    const descriptions = {};
    for (const [index, table] of tables.entries()) {
      const properties = metadata.sheets?.find(sheet => sheet.properties.title === table)?.properties;
      const headers = values[index][0];
      if (!properties || properties.gridProperties.columnCount < SCHEMA[table].length
        || !SCHEMA[table].every((name, i) => headers?.[i] === name)) {
        throw new Error('Arkets faner eller kolonneoverskrifter er endret.');
      }
      descriptions[table] = { sheetId: properties.sheetId, capacity: properties.gridProperties.rowCount,
        next: Math.max(2, values[index].length + 1) };
    }
    return descriptions;
  }

  async function ensureCapacity(entries, tables) {
    const requests = [];
    for (const [table, settings] of Object.entries(tables)) {
      const last = Math.max(settings.capacity, ...entries.filter(entry => entry.table === table).map(entry => entry.target));
      if (last > settings.capacity) {
        requests.push({ appendDimension: { sheetId: settings.sheetId, dimension: 'ROWS', length: last - settings.capacity } });
      }
    }
    if (requests.length) {
      await request(':batchUpdate', { requests });
      for (const entry of entries) tables[entry.table].capacity = Math.max(tables[entry.table].capacity, entry.target);
    }
  }

  async function verifyRows(entries) {
    if (!entries.length) return [];
    const rows = await read(entries.map(entry => address(entry, endColumn(entry.table))));
    return entries.map((entry, index) => {
      const row = rows[index][0] ?? [];
      if (row.some(value => value !== '' && value !== null) && row[0] !== entry.id) {
        throw new Error('Reservert rad tilhører en annen hendelse.');
      }
      return row.length > 0;
    });
  }

  return {
    inspect,
    async publishedRows(entries) {
      return (await read(entries.map(entry => address(entry, endColumn(entry.table))))).map(rows => rows[0] ?? []);
    },
    async write(entries, tables) {
      await ensureCapacity(entries, tables);
      await verifyRows(entries);
      await request('/values:batchUpdate', {
        valueInputOption: 'RAW',
        data: entries.map(entry => ({ range: address(entry, endColumn(entry.table)), values: [entry.row] })),
      });
    },
    async clear(entries, tables) {
      const candidates = entries.filter(entry => entry.target !== null && entry.target <= tables[entry.table].capacity);
      const populated = await verifyRows(candidates);
      const ranges = candidates.filter((_, index) => populated[index]).map(entry => address(entry, endColumn(entry.table)));
      if (ranges.length) await request('/values:batchClear', { ranges });
    },
  };
}

module.exports = { reportClient, sheetsReport };
