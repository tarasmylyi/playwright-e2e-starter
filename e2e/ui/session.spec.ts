import { test, expect } from '../../src/fixtures/test.js';

test('@regression logging out through the burger menu returns to the login form', async ({
  inventoryPage,
  loginPage,
}) => {
  // Starts authenticated, from the state the setup project saved.
  await inventoryPage.goto();
  await expect(inventoryPage.title).toHaveText('Products');

  await inventoryPage.header.logout();

  await expect(loginPage.usernameInput).toBeVisible();
  await expect(loginPage.loginButton).toBeVisible();

  // And the session is genuinely gone, not merely out of sight: asking for a
  // protected page again must not get us back in.
  await inventoryPage.goto();
  await expect(inventoryPage.items).toHaveCount(0);
  await expect(loginPage.errorMessage).toHaveText(
    "Epic sadface: You can only access '/inventory.html' when you are logged in.",
  );
});
