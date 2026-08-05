import { test, expect } from '../../src/fixtures/test.js';
import { buildCustomer } from '../../src/data/customer.factory.js';

const A_PRODUCT = 'Sauce Labs Backpack';

test('@smoke a customer can complete an order end to end', async ({ inventoryPage, cartPage, checkoutPage }) => {
  // A fresh identity per run. Nothing downstream depends on which name it is, which
  // is the point: a test that only passes for one hard-coded customer is testing
  // that customer, not the checkout.
  const customer = buildCustomer();

  await test.step('Add a product to the cart', async () => {
    await inventoryPage.goto();
    await inventoryPage.addToCart(A_PRODUCT);
    await expect(inventoryPage.header.cartBadge).toHaveText('1');
  });

  await test.step('Go to the cart and start checkout', async () => {
    await inventoryPage.header.openCart();
    await expect(cartPage.itemNames).toHaveText([A_PRODUCT]);
    await cartPage.checkout();
    await expect(checkoutPage.title).toHaveText('Checkout: Your Information');
  });

  await test.step('Provide the customer details', async () => {
    await checkoutPage.fillCustomerDetails(customer);
    await checkoutPage.submitDetails();
    await expect(checkoutPage.title).toHaveText('Checkout: Overview');
  });

  await test.step('Review the order summary', async () => {
    // The product survived the trip through the form. Without this the test could
    // finish an order for an empty basket and still call itself green.
    await expect(cartPage.itemNames).toHaveText([A_PRODUCT]);
    await expect(checkoutPage.itemTotalLabel).toHaveText('Item total: $29.99');
  });

  await test.step('Finish the order', async () => {
    await checkoutPage.finishOrder();
  });

  // Both strings verbatim from the live confirmation page.
  await expect(checkoutPage.title).toHaveText('Checkout: Complete!');
  await expect(checkoutPage.completeHeader).toHaveText('Thank you for your order!');
  await expect(checkoutPage.completeText).toHaveText(
    'Your order has been dispatched, and will arrive just as fast as the pony can get there!',
  );
  // The order emptied the cart.
  await expect(checkoutPage.header.cartBadge).toBeHidden();
});

test('@regression checkout refuses to continue when the postal code is missing', async ({
  inventoryPage,
  cartPage,
  checkoutPage,
}) => {
  // Everything present except the one field under test, so the error can only be
  // about that field.
  const customer = buildCustomer({ postalCode: '' });

  await inventoryPage.goto();
  await inventoryPage.addToCart(A_PRODUCT);
  await inventoryPage.header.openCart();
  await cartPage.checkout();

  await checkoutPage.fillCustomerDetails(customer);
  await checkoutPage.submitDetails();

  await expect(checkoutPage.errorMessage).toHaveText('Error: Postal Code is required');
  // Still on step one. The error text alone would not prove the form actually
  // blocked the transition.
  await expect(checkoutPage.title).toHaveText('Checkout: Your Information');
});
