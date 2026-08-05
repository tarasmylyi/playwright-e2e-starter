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

  async logout(): Promise<void> {
    await test.step('Log out via the burger menu', async () => {
      await this.openMenuButton.click();
      // The menu slides in. Clicking the link is what waits for it: Playwright's
      // actionability checks cover visibility and stability, so there is nothing
      // here for a sleep to do.
      await this.logoutLink.click();
    });
  }
}
