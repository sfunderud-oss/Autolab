const { defineConfig, devices } = require('@playwright/test');

const origin = 'http://127.0.0.1:' + (process.env.AUTOLAB_PORT || 4173);
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  forbidOnly: Boolean(process.env.CI),
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: origin,
    locale: 'nb-NO',
    launchOptions: executablePath ? { executablePath } : {},
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'mobil',
      use: { ...devices['Pixel 5'], viewport: { width: 360, height: 640 } },
    },
  ],
  webServer: {
    command: 'node tests/server.js',
    url: origin + '/Autolab/',
    reuseExistingServer: false,
  },
});
