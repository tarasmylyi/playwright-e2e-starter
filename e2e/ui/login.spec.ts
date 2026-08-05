import { test, expect } from '../../src/fixtures/test.js';
import { env } from '../../src/config/env.js';

/**
 * Every expected string in this file was read off the live page, character for
 * character, including the "Epic sadface:" prefix and the missing full stop on the
 * credential-mismatch message. Where the target is inconsistent, the test is
 * inconsistent with it.
 */

// These three tests need the login form, so they opt out of the stored session that
// the browser projects otherwise start from.
test.use({ storageState: { cookies: [], origins: [] } });

/** Six products on the live inventory page. */
const PRODUCT_COUNT = 6;

test('@smoke standard user signs in and lands on a populated inventory', async ({ loginPage, inventoryPage }) => {
  await loginPage.goto();
  await loginPage.login(env.ui.username, env.ui.password);

  await expect(inventoryPage.title).toHaveText('Products');
  // Counting the products is what makes this more than a URL check: an inventory
  // page that rendered zero items would still have the right title and the right URL.
  await expect(inventoryPage.items).toHaveCount(PRODUCT_COUNT);
});

test('@regression a locked-out user is refused with the lockout message', async ({ loginPage, inventoryPage }) => {
  await loginPage.goto();
  await loginPage.login('locked_out_user', env.ui.password);

  await expect(loginPage.errorMessage).toHaveText('Epic sadface: Sorry, this user has been locked out.');
  // Refused, and demonstrably still outside: an error banner on its own would not
  // prove the user was actually kept out.
  await expect(inventoryPage.items).toHaveCount(0);
  await expect(loginPage.loginButton).toBeVisible();
});

test('@regression a wrong password is refused with the credential-mismatch message', async ({
  loginPage,
  inventoryPage,
}) => {
  await loginPage.goto();
  await loginPage.login(env.ui.username, 'not-the-right-password');

  await expect(loginPage.errorMessage).toHaveText(
    'Epic sadface: Username and password do not match any user in this service',
  );
  await expect(inventoryPage.items).toHaveCount(0);
});
