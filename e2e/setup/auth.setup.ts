import { expect } from '@playwright/test';
import { test as setup } from '../../src/fixtures/test.js';
import { env, STORAGE_STATE } from '../../src/config/env.js';

/**
 * Logs in once, through the UI, and saves the resulting browser state for every
 * browser project to reuse.
 *
 * It has to be through the UI, because the UI target has no login API. It is a
 * purely client-side app: submitting the form sets a cookie in the browser and
 * nothing crosses the network. So the usual advice -- "authenticate over HTTP in a
 * setup project, never through the form" -- has nothing to attach to here. Faking a
 * request to an endpoint that does not exist would have been the wrong kind of
 * clever; doing the real login exactly once is the honest reading of the same idea.
 *
 * This file is the only thing in the repo that writes storageState. No test
 * re-saves it: a test that rewrote the shared session would make every other test's
 * starting state depend on the order things happened to run in.
 */
setup('authenticate as the standard user', async ({ page, loginPage, inventoryPage }) => {
  await loginPage.goto();
  await loginPage.login(env.ui.username, env.ui.password);

  // Wait for the thing that proves the login worked, not for the navigation alone.
  // The cookie is set client-side, so a URL change on its own would not tell us the
  // session is real.
  await expect(inventoryPage.title).toHaveText('Products');
  await expect(inventoryPage.items.first()).toBeVisible();

  await page.context().storageState({ path: STORAGE_STATE });
});
