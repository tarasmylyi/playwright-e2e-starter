import { test, type Locator, type Page } from '@playwright/test';

/**
 * The login page of the UI target.
 *
 * Locator policy, applied here and everywhere else in src/: reach for a role and an
 * accessible name first, and drop to `data-test` only when the element genuinely has
 * neither. Both cases appear on this one page, which makes it a good illustration --
 * the three form controls are addressable by role because their placeholders supply
 * an accessible name, while the error banner is an unlabelled div and is not.
 */
export class LoginPage {
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;

  /** Unlabelled container; no role, no accessible name. Justified `data-test`. */
  readonly errorMessage: Locator;

  /** The target prints its own valid personas on the page. */
  readonly acceptedUsernames: Locator;

  constructor(private readonly page: Page) {
    this.usernameInput = page.getByRole('textbox', { name: 'Username' });
    this.passwordInput = page.getByRole('textbox', { name: 'Password' });
    this.loginButton = page.getByRole('button', { name: 'Login' });
    this.errorMessage = page.locator('[data-test="error"]');
    this.acceptedUsernames = page.locator('[data-test="login-credentials"]');
  }

  async goto(): Promise<void> {
    await this.page.goto('/');
  }

  async login(username: string, password: string): Promise<void> {
    await test.step(`Log in as "${username}"`, async () => {
      await this.usernameInput.fill(username);
      await this.passwordInput.fill(password);
      await this.loginButton.click();
    });
  }
}
