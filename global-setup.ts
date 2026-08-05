import { request } from '@playwright/test';
import { env } from './src/config/env.js';

/**
 * Health-check both targets before a single test runs.
 *
 * The point is the error message. Without this, a sleeping Heroku dyno or a DNS
 * failure surfaces as a wall of identical 30-second timeouts and someone spends
 * twenty minutes deciding whether the suite is broken or the environment is. With
 * it, the run dies in one sentence that names the target, the URL and what came back.
 *
 * The generous timeout here is deliberate and is confined to this file: the API
 * target is a free Heroku dyno whose first request after idling can take 10-20s.
 * Warming it up once here is honest; inflating every test's timeout to hide the same
 * latency would not be.
 */
const HEALTHCHECK_TIMEOUT_MS = 30_000;

async function check(name: string, url: string, expectedStatus: number): Promise<void> {
  const ctx = await request.newContext({ timeout: HEALTHCHECK_TIMEOUT_MS });
  try {
    const res = await ctx.get(url);
    if (res.status() !== expectedStatus) {
      throw new Error(
        `[global-setup] ${name} is reachable but unhealthy.\n` +
          `  URL:      ${url}\n` +
          `  Expected: HTTP ${expectedStatus}\n` +
          `  Actual:   HTTP ${res.status()} ${res.statusText()}\n` +
          `  Body:     ${(await res.text()).slice(0, 300)}\n` +
          `Aborting before any test runs.`,
      );
    }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('[global-setup]')) throw error;
    throw new Error(
      `[global-setup] ${name} is unreachable.\n` +
        `  URL:   ${url}\n` +
        `  Cause: ${error instanceof Error ? error.message : String(error)}\n` +
        `Aborting before any test runs.`,
      { cause: error },
    );
  } finally {
    await ctx.dispose();
  }
}

export default async function globalSetup(): Promise<void> {
  await Promise.all([
    // saucedemo has no health endpoint; the login page returning 200 is the signal.
    check('UI target (saucedemo)', env.ui.baseURL, 200),
    // restful-booker's /ping answers 201 Created, not 200. That is its real contract.
    check('API target (restful-booker)', `${env.api.baseURL}/ping`, 201),
  ]);
}
