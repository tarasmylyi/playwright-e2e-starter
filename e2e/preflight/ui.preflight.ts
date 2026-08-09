import { test, expect } from '@playwright/test';
import { env } from '../../src/config/env.js';

/**
 * Confirms the UI target is up before anything tries to drive it.
 *
 * This is a project dependency rather than a global setup, and that distinction is
 * the whole point: Playwright runs a project's dependencies only when that project
 * is selected. A run of `--project=api` never touches this file, so an outage of the
 * web shop cannot fail a booking-API run, and vice versa. A single global setup
 * cannot express that -- it sees every configured project regardless of what was
 * actually selected, so it ends up probing services the run will never call.
 *
 * Without this, an unreachable target surfaces as a wall of identical 30s timeouts
 * and someone spends twenty minutes working out whether the suite is broken or the
 * environment is.
 */
test('@preflight the UI target is reachable', async ({ request }) => {
  // saucedemo has no health endpoint; the login page returning 200 is the signal.
  // One attempt, no retry: this is not a sleeping dyno, so retrying here would only
  // soften a real outage into a slow one.
  const response = await request.get(env.ui.baseURL);

  expect(
    response.status(),
    `UI target ${env.ui.baseURL} did not answer HTTP 200. This is the dependency, not the code under test.`,
  ).toBe(200);
});
