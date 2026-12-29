// Server sidene og deres statiske ressurser under samme sti som på GitHub Pages.
const { readFile } = require('node:fs/promises');
const { createServer } = require('node:http');
const { extname, join } = require('node:path');

const routes = new Map([
  ['/Autolab/', 'index.html'],
  ['/Autolab/index.html', 'index.html'],
  ['/Autolab/maaleteknikk.html', 'maaleteknikk.html'],
  ['/Autolab/motorvern.html', 'motorvern.html'],
  ...['frekvens.html', 'frekvens.css', 'frekvens.js', 'frekvens-data.js', 'frekvens-modell.js', 'mx2-panel.js', 'drive-extra.js', 'drive-lab.js',
    'profile.js', 'profile.css', 'data-config.js', 'telemetry.js', 'prosess.html', 'prosess-data.js', 'prosess-modell.js',
    'fabrikk.css', 'fabrikk.js', 'skift.js', 'tappescene.js', 'rampe.js', 'band.js', 'tappeverk.js', 'tappeverk.css', 'fabrikk-start.js', 'oppdrag.js', 'pid-ordre.js', 'fabrikk.webp', 'systemer.html', 'systemer.css', 'systemer.js', 'systemer-data.js', 'systemer-bank.js', 'systemer-modell.js']
    .map(file => ['/Autolab/' + file, file]),
  ['/Autolab/learn.css', 'learn.css'],
  ['/Autolab/feedback.css', 'feedback.css'],
  ['/Autolab/learn-ui.js', 'learn-ui.js'],
  ['/Autolab/learn-questions.js', 'learn-questions.js'],
  ['/Autolab/learn-quiz.js', 'learn-quiz.js'],
  ['/Autolab/learn-store.js', 'learn-store.js'],
  ['/Autolab/learn-lesson.js', 'learn-lesson.js'],
]);

const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.webp': 'image/webp',
};

createServer(async (request, response) => {
  const path = new URL(request.url, 'http://127.0.0.1').pathname;
  const file = routes.get(path);
  if (!file) {
    response.writeHead(404).end();
    return;
  }

  try {
    const content = await readFile(join(__dirname, '..', file));
    response.writeHead(200, { 'Content-Type': `${types[extname(file)]}; charset=utf-8` }).end(content);
  } catch (error) {
    console.error(error);
    response.writeHead(500).end();
  }
}).listen(Number(process.env.AUTOLAB_PORT || 4173), process.env.AUTOLAB_HOST || '127.0.0.1');
