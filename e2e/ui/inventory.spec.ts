import { test, expect } from '../../src/fixtures/test.js';
import { SORT_OPTIONS } from '../../src/components/SortDropdown.js';

const PRODUCT_COUNT = 6;
const A_PRODUCT = 'Sauce Labs Backpack';

test.beforeEach(async ({ inventoryPage }) => {
  await inventoryPage.goto();
});

test('@smoke adding a product puts it in the cart and shows it on the badge', async ({ inventoryPage }) => {
  // The badge is absent, not zero, before anything is added. Establishing that first
  // is what makes the assertion afterwards mean something.
  await expect(inventoryPage.header.cartBadge).toBeHidden();

  await inventoryPage.addToCart(A_PRODUCT);

  await expect(inventoryPage.header.cartBadge).toHaveText('1');
  // The card's own button flips to Remove. Asserting it too means the test fails if
  // the badge were updated by something other than the product actually going in.
  await expect(inventoryPage.itemCard(A_PRODUCT).getByRole('button', { name: 'Remove' })).toBeVisible();
});

test('@regression sorting by price low to high genuinely reorders the products', async ({ inventoryPage }) => {
  await expect(inventoryPage.items).toHaveCount(PRODUCT_COUNT);
  const defaultOrder = await inventoryPage.renderedPrices();

  await inventoryPage.sort.sortBy(SORT_OPTIONS.priceAsc);

  // Web-first assertion on the cheapest product, harvested from the live page. This
  // is the wait: it retries until the list has re-rendered, with no sleep involved.
  await expect(inventoryPage.itemPrices.first()).toHaveText('$7.99');
  await expect(inventoryPage.sort.activeOption).toHaveText('Price (low to high)');

  const sortedOrder = await inventoryPage.renderedPrices();

  // Three separate claims, because each can fail on its own:
  expect(sortedOrder).toHaveLength(PRODUCT_COUNT); // nothing vanished
  expect(sortedOrder).toEqual([...sortedOrder].sort((a, b) => a - b)); // it is ascending
  expect(sortedOrder).not.toEqual(defaultOrder); // the control did something

  // The last one is the one that matters. Ascending-ness alone would also hold for an
  // empty list, and a list of one -- and a page that ignored the dropdown entirely
  // would still pass the first two if the default order happened to be sorted.
});
