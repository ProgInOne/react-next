import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { defineConfig, devices } from '@playwright/test';
import { removeRunTempRoot, startRunTempRoot } from '../tools/test-tmp.ts';

// Runs the production build on its own port with a fresh data directory, so tests never touch
// real learning data. Visual tests only run in the Playwright Docker image (`PW_VISUAL=1`) because
// font rendering differs between operating systems.
const runRoot = startRunTempRoot('e2e');
if (runRoot) {
  process.on('exit', () => {
    removeRunTempRoot(runRoot);
  });
}

const PORT = Number(process.env['E2E_PORT'] ?? 4392);
const dataDir = process.env['E2E_DATA_DIR'] ?? mkdtempSync(join(tmpdir(), 'proginone-e2e-'));
process.env['E2E_DATA_DIR'] = dataDir;
const repoRoot = resolve(import.meta.dirname, '..');
const contentDb = process.env['E2E_CONTENT_DB'] ?? join(repoRoot, 'content/dist/content.db');
process.env['E2E_CONTENT_DB'] = contentDb;
const visual = process.env['PW_VISUAL'] === '1';

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env['CI']),
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['list'], ['html', { open: 'never' }]] : 'list',
  ...(visual ? {} : { grepInvert: /@visual/ }),
  snapshotPathTemplate: '{testDir}/__screenshots__/{testFilePath}/{arg}{ext}',
  expect: {
    toHaveScreenshot: { maxDiffPixelRatio: 0.002, animations: 'disabled', caret: 'hide' },
  },
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'setup',
      testMatch: /\.setup\.ts$/,
      use: { ...devices['Desktop Chrome'], channel: 'chromium' },
    },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], channel: 'chromium' },
      dependencies: ['setup'],
    },
  ],
  webServer: {
    command: 'node ../apps/server/src/main.ts',
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: false,
    timeout: 30_000,
    env: {
      NODE_ENV: 'production',
      PROGINONE_PORT: String(PORT),
      PROGINONE_DATA_DIR: dataDir,
      PROGINONE_CONTENT_DB: contentDb,
      PROGINONE_OPEN_BROWSER: 'false',
      PROGINONE_LOG_LEVEL: 'warn',
      PROGINONE_AI_PROVIDER: 'mock',
      // No Docker in CI (D-015); local Docker checks run the real NextRunner.
      PROGINONE_NEXT_RUNNER: 'fake',
    },
  },
});
