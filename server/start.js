'use strict';

const { createServer } = require('node:http');
const { Firestore } = require('@google-cloud/firestore');
const { GoogleAuth, Impersonated, OAuth2Client } = require('google-auth-library');
const { documentStore } = require('./firestore');
const { createService } = require('./service');
const { createApp } = require('./app');
const { createExporter } = require('./export');
const { sheetsReport } = require('./report');
const { validTeacherHash } = require('./credentials');

async function start(env) {
  const origin = env.AUTOLAB_ORIGIN;
  const environment = env.AUTOLAB_ENV;
  const spreadsheetId = env.AUTOLAB_SHEET_ID;
  const projectId = env.AUTOLAB_PROJECT_ID;
  const teacherHash = env.AUTOLAB_TEACHER_HASH;
  const scheduler = env.AUTOLAB_SCHEDULER_EMAIL;
  const reporter = env.AUTOLAB_SHEETS_EMAIL;
  const serviceAccount = /^[a-z0-9-]+@[a-z0-9-]+\.iam\.gserviceaccount\.com$/;
  if (!/^https:\/\/[A-Za-z0-9.-]+$/.test(origin ?? '')
    || !['TEST', 'PROD'].includes(environment)
    || (environment === 'PROD' && env.AUTOLAB_RELEASE !== 'approved')
    || !/^[A-Za-z0-9_-]{25,100}$/.test(spreadsheetId ?? '')
    || !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId ?? '')
    || !validTeacherHash(teacherHash)
    || !serviceAccount.test(scheduler ?? '') || !serviceAccount.test(reporter ?? '') || scheduler === reporter
    || (env.AUTOLAB_DATABASE_ID && !/^[a-z0-9-]{4,63}$/.test(env.AUTOLAB_DATABASE_ID))
    || env.FIRESTORE_EMULATOR_HOST || env.GOOGLE_APPLICATION_CREDENTIALS) {
    throw new Error('Sjekk driftskonfigurasjonen i DRIFT.md.');
  }
  const store = documentStore(new Firestore({ projectId, ...(env.AUTOLAB_DATABASE_ID && { databaseId: env.AUTOLAB_DATABASE_ID }) }));
  await store.run(async tx => {
    const marker = await tx.get('exporter', 'deployment');
    if (marker && (marker.environment !== environment || marker.spreadsheetId !== spreadsheetId)) {
      throw new Error('Prosjektet er bundet til et annet miljø eller ark.');
    }
    if (!marker) tx.put('exporter', 'deployment', { environment, spreadsheetId });
  });

  const auth = new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform'] });
  const client = new Impersonated({
    sourceClient: await auth.getClient(), targetPrincipal: reporter,
    targetScopes: ['https://www.googleapis.com/auth/spreadsheets'], lifetime: 900,
  });
  const google = new OAuth2Client();
  const authorizeExport = async authorization => {
    if (typeof authorization !== 'string' || !authorization.startsWith('Bearer ')) return false;
    try {
      const ticket = await google.verifyIdToken({
        idToken: authorization.slice(7), audience: origin + '/Autolab/api/export',
      });
      const account = ticket.getPayload();
      return account.email_verified === true && account.email === scheduler;
    } catch { return false; }
  };
  const service = createService({ store, environment, teacherHash });
  const exporter = createExporter({ store, report: sheetsReport({ client, spreadsheetId }), spreadsheetId });
  const app = createApp({ service, exporter, authorizeExport, origin, environment,
    sheetUrl: 'https://docs.google.com/spreadsheets/d/' + spreadsheetId + '/edit' });
  createServer({ requestTimeout: 30000, headersTimeout: 15000 }, app)
    .listen(Number(env.PORT ?? 8080), '0.0.0.0');
}

start(process.env).catch(() => {
  console.error('AutoLab kunne ikke starte. Kontroller miljø, tilgang og innstillinger i DRIFT.md.');
  process.exitCode = 1;
});
