import { test, type Locator, type Page } from '@playwright/test';

/**
 * The four sort orders the target actually offers, harvested from the live
 * `<option>` values rather than assumed.
 */
export const SORT_OPTIONS = {
  nameAsc: 'az',
  nameDesc: 'za',
  priceAsc: 'lohi',
  priceDesc: 'hilo',
} as const;

export type SortOption = (typeof SORT_OPTIONS)[keyof typeof SORT_OPTIONS];

export class SortDropdown {
  /**
   * `data-test`, and not by role, for a reason worth stating: this `<select>` has no
   * accessible name at all -- no label, no aria-label, no title. That is not a
   * limitation of the test, it is a real WCAG failure in the target, and it is the
   * defect quarantined in e2e/known-defect/inventory-a11y.known.spec.ts. Addressing
   * it by role is impossible precisely because the bug exists.
   */
  readonly select: Locator;

  /** Mirrors the current selection in the page header. */
  readonly activeOption: Locator;

  constructor(page: Page) {
    this.select = page.locator('[data-test="product-sort-container"]');
    this.activeOption = page.locator('[data-test="active-option"]');
  }

  async sortBy(option: SortOption): Promise<void> {
    await test.step(`Sort products by "${option}"`, async () => {
      await this.select.selectOption(option);
    });
  }
}
