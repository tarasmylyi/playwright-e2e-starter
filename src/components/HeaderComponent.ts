import { test, type Locator, type Page } from '@playwright/test';

/**
 * The persistent header: cart badge and burger menu.
 *
 * Split out from the page objects rather than duplicated into each of them, because
 * it is genuinely one component that appears on every authenticated page. This is
 * also the reason there is no shared BasePage -- shared *markup* deserves a component,
 * shared *plumbing* does not deserve inheritance.
 */
export class HeaderComponent {
  /**
   * The badge is absent from the DOM when the cart is empty, rather than present and
   * showing zero. Tests assert on its visibility, not on a "0" that never exists.
   */
  readonly cartBadge: Locator;

  /** The cart link carries no accessible name and no id. Justified `data-test`. */
  readonly cartLink: Locator;

  readonly openMenuButton: Locator;
  readonly closeMenuButton: Locator;
  readonly logoutLink: Locator;

  constructor(page: Page) {
    this.cartBadge = page.locator('[data-test="shopping-cart-badge"]');
    this.cartLink = page.locator('[data-test="shopping-cart-link"]');
    this.openMenuButton = page.getByRole('button', { name: 'Open Menu' });
    this.closeMenuButton = page.getByRole('button', { name: 'Close Menu' });
    this.logoutLink = page.getByRole('link', { name: 'Logout' });
  }

  async openCart(): Promise<void> {
    await this.cartLink.click();
  }

  /**
   * Opens the burger menu, and keeps trying until it is genuinely open.
   *
   * The retry is not defensive padding -- it fixes a specific, reproduced race. The
   * target is a React app and the burger button binds its handler in an effect that
   * runs after paint, so there is a window where the button is rendered, visible,
   * enabled and hit-testable, and a click on it does nothing at all. Playwright's
   * actionability checks cannot see that window: every one of them passes.
   *
   * Under six parallel workers the window is wide enough to hit roughly one run in
   * three on WebKit. The failure looked like a missing Logout link; the page
   * snapshot showed the menu had simply never opened.
   *
   * Retrying the click and confirming its effect is what removes the race. Raising
   * the timeout would only wait longer for a click that was already lost, and
   * `force: true` would skip the checks that make clicks trustworthy elsewhere.
   */
  async openMenu(): Promise<void> {
    const deadline = Date.now() + 20_000;

    for (;;) {
      // Check before every click, because this button is a toggle. A retry that
      // clicked unconditionally would close a menu that had already opened -- which
      // is exactly what a first attempt at this fix did, turning a 1-in-3 failure
      // into a 1-in-2 one.
      if (await this.logoutLink.isVisible()) return;

      await this.openMenuButton.click();

      // A genuine open takes about 100ms. Five seconds elapsing here does not mean
      // "slow", it means the click was never processed, and only then is clicking
      // again the right move. `waitFor` rejecting is a "not yet", not a swallowed
      // assertion -- there is no assertion here to swallow.
      const opened = await this.logoutLink.waitFor({ state: 'visible', timeout: 5_000 }).then(
        () => true,
        () => false,
      );
      if (opened) return;

      if (Date.now() > deadline) {
        throw new Error(
          'The burger menu did not open after repeated clicks over 20s. The button was ' +
            'present, visible and clickable on every attempt, so this is not a locator ' +
            'problem -- either the menu is genuinely broken or the page never became ' +
            'interactive.',
        );
      }
    }
  }

  async logout(): Promise<void> {
    await test.step('Log out via the burger menu', async () => {
      await this.openMenu();
      await this.logoutLink.click();
    });
  }
}
