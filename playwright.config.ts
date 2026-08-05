import { defineConfig, devices } from '@playwright/test';
import { env, isCI, STORAGE_STATE } from './src/config/env.js';

/**
 * One project per test directory. The mapping is explicit rather than inferred so
 * that adding a spec cannot silently make it run three times in three browsers, or
 * not at all.
 */
export default defineConfig({
  testDir: './e2e',
  globalSetup: './global-setup.ts',

  fullyParallel: true,
  // A stray `.only` that reaches CI turns a green badge into a lie about coverage.
  forbidOnly: isCI,
  // Retries only in CI. Locally a flake should be felt, not smoothed over.
  retries: isCI ? 2 : 0,
  // Pinned on CI (shared runners lie about core count); left to Playwright locally.
  ...(isCI ? { workers: 2 } : {}),

  reporter: isCI
    ? // Blob reports from each matrix leg are merged into one HTML report afterwards.
      [['blob'], ['github']]
    : [['html', { open: 'never' }]],

  use: {
    baseURL: env.ui.baseURL,
    // Evidence on the second attempt only: a first-attempt trace for every passing
    // test is gigabytes of artefacts nobody opens. See the README for the gotcha
    // this creates locally, where retries are 0.
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    // `retain-on-failure`, not `on-first-retry`, so that a failure on the very first
    // attempt still leaves a video behind. It complements the trace policy above
    // rather than duplicating it. (`only-on-failure` is a screenshot mode; video has
    // no such value.)
    video: 'retain-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 20_000,
  },

  expect: {
    timeout: 7_000,
  },

  projects: [
    {
      name: 'setup',
      testMatch: /e2e[\\/]setup[\\/].*\.setup\.ts$/,
      use: { ...devices['Desktop Chrome'] },
    },

    {
      name: 'chromium',
      testMatch: /e2e[\\/]ui[\\/].*\.spec\.ts$/,
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'], storageState: STORAGE_STATE },
    },
    {
      name: 'firefox',
      testMatch: /e2e[\\/]ui[\\/].*\.spec\.ts$/,
      dependencies: ['setup'],
      use: { ...devices['Desktop Firefox'], storageState: STORAGE_STATE },
    },
    {
      name: 'webkit',
      testMatch: /e2e[\\/]ui[\\/].*\.spec\.ts$/,
      dependencies: ['setup'],
      use: { ...devices['Desktop Safari'], storageState: STORAGE_STATE },
    },

    {
      // No browser is launched for this project. The API tests talk to the target
      // through Playwright's `request` fixture, so paying for a Chromium boot per
      // worker would buy nothing.
      name: 'api',
      testMatch: /e2e[\\/]api[\\/].*\.spec\.ts$/,
    },

    {
      // axe on one engine. Running it across three would triple the runtime to
      // re-derive results that come from the same DOM, and the small differences
      // between engines' accessibility trees would make the suite noisier, not safer.
      name: 'a11y',
      testMatch: /e2e[\\/]a11y[\\/].*\.spec\.ts$/,
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'], storageState: STORAGE_STATE },
    },

    {
      // Quarantined tests that assert correct behaviour the target does not deliver.
      // Deliberately no `storageState` and no `dependencies`: these specs choose
      // their own persona (one of them needs a broken one) and must not inherit a
      // session belonging to standard_user.
      name: 'known-defect',
      testMatch: /e2e[\\/]known-defect[\\/].*\.spec\.ts$/,
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
