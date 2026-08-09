import { test, expect } from '@playwright/test';
import { env } from '../../src/config/env.js';

/**
 * Confirms the API target is awake before the API tests run.
 *
 * The target is a free dyno, so a cold start of 20-30s is a documented property of
 * the dependency rather than a fault. Waiting it out once, here, is honest. Inflating
 * every test's timeout to absorb the same latency would not be -- it would hide the
 * cost in twenty places instead of paying it in one.
 *
 * If the service is genuinely down this fails, loudly and with a sentence that says
 * whose problem it is. In CI the API leg probes the target first and skips itself on
 * an outage, so this failure is reserved for a local run, where being told the truth
 * immediately is worth more than a green tick.
 */
test('@preflight the API target is awake', async ({ request }) => {
  // /ping answers 201 Created, not 200. That is its real contract.
  await expect
    .poll(async () => (await request.get(`${env.api.baseURL}/ping`)).status(), {
      message: `API target ${env.api.baseURL}/ping never answered HTTP 201. This is the dependency, not the code under test.`,
      // Tight at first for an already-warm dyno, then patient enough for a cold one.
      intervals: [500, 2_000, 5_000, 10_000, 10_000, 10_000, 10_000],
      timeout: 60_000,
    })
    .toBe(201);
});
