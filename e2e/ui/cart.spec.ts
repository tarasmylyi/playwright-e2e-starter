import { test, expect } from '../../src/fixtures/test.js';

const A_PRODUCT = 'Sauce Labs Backpack';

test('@regression removing the last item empties the cart and clears the badge', async ({
  inventoryPage,
  cartPage,
}) => {
  await test.step('Put a product in the cart', async () => {
    await inventoryPage.goto();
    await inventoryPage.addToCart(A_PRODUCT);
    await expect(inventoryPage.header.cartBadge).toHaveText('1');
  });

  await test.step('Open the cart and confirm the product is listed', async () => {
    await inventoryPage.header.openCart();
    await expect(cartPage.title).toHaveText('Your Cart');
    await expect(cartPage.itemNames).toHaveText([A_PRODUCT]);
  });

  await test.step('Remove it', async () => {
    await cartPage.removeItem(A_PRODUCT);
  });

  // The row goes and the badge goes with it. The target removes the badge from the
  // DOM rather than showing a zero, so `toBeHidden` is the accurate assertion here
  // and `toHaveText('0')` would be asserting a state that never exists.
  await expect(cartPage.items).toHaveCount(0);
  await expect(cartPage.header.cartBadge).toBeHidden();
});
