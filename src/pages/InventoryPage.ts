import { type Locator, type Page } from '@playwright/test';
import { HeaderComponent } from '../components/HeaderComponent.js';
import { SortDropdown } from '../components/SortDropdown.js';

/** `"$29.99"` -> `29.99`. The target renders prices as text; comparisons need numbers. */
export const parsePrice = (text: string): number => {
  const parsed = Number.parseFloat(text.replace(/[^0-9.]/g, ''));
  if (Number.isNaN(parsed)) throw new Error(`Could not parse a price from ${JSON.stringify(text)}`);
  return parsed;
};

export class InventoryPage {
  readonly header: HeaderComponent;
  readonly sort: SortDropdown;

  /** Page heading. A `<span>` with no heading role, so `data-test` it is. */
  readonly title: Locator;

  readonly items: Locator;
  readonly itemNames: Locator;
  readonly itemPrices: Locator;
  readonly itemImages: Locator;

  constructor(private readonly page: Page) {
    this.header = new HeaderComponent(page);
    this.sort = new SortDropdown(page);
    this.title = page.locator('[data-test="title"]');
    this.items = page.locator('[data-test="inventory-item"]');
    this.itemNames = page.locator('[data-test="inventory-item-name"]');
    this.itemPrices = page.locator('[data-test="inventory-item-price"]');
    this.itemImages = page.locator('[data-test="inventory-item"] img');
  }

  async goto(): Promise<void> {
    await this.page.goto('/inventory.html');
  }

  /**
   * A single product card, found by its visible name.
   *
   * Filtering a card by its text and then reaching for the button *inside* it keeps
   * this role-based. Addressing the button directly would not work: all six are
   * named "Add to cart", and the product title appears twice per card (image link
   * and text link), so neither name is unique on its own.
   */
  itemCard(productName: string): Locator {
    return this.items.filter({ has: this.page.getByText(productName, { exact: true }) });
  }

  async addToCart(productName: string): Promise<void> {
    await this.itemCard(productName).getByRole('button', { name: 'Add to cart' }).click();
  }

  async removeFromCart(productName: string): Promise<void> {
    await this.itemCard(productName).getByRole('button', { name: 'Remove' }).click();
  }

  /** Prices in the order the page currently renders them. */
  async renderedPrices(): Promise<number[]> {
    return (await this.itemPrices.allInnerTexts()).map(parsePrice);
  }

  async renderedNames(): Promise<string[]> {
    return this.itemNames.allInnerTexts();
  }

  /** `src` of every product image, in render order. */
  async imageSources(): Promise<string[]> {
    return this.itemImages.evaluateAll((images) => images.map((image) => image.getAttribute('src') ?? ''));
  }
}
