import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../../src/fixtures/test.js';

/**
 * Accessibility scan of the cart, with a product in it.
 *
 * THE THRESHOLD, AND WHY IT IS NOT DOING ANY WORK
 *
 * The bar is "no serious or critical violation across WCAG 2.0/2.1 A and AA". The
 * obvious objection to any such threshold is that it was picked to make the test
 * pass. Here is the answer to that: this page currently reports **zero violations at
 * every impact level** -- minor and moderate included. Dropping the filter entirely
 * would not change the result today. The threshold exists to decide what should
 * *break the build* in future, not to get today's run green.
 *
 * Serious and critical are the levels chosen because they are the ones that
 * correspond to a user being blocked rather than inconvenienced -- an unlabelled
 * control, unreadable contrast, a keyboard trap.
 *
 * WHY THE CART AND NOT THE INVENTORY PAGE
 *
 * Because the inventory page genuinely fails this bar. Its sort dropdown has no
 * accessible name, which axe reports as `select-name` at critical impact. Lowering
 * the threshold to moderate to make that page pass here would be exactly the kind of
 * bent assertion this repo is arguing against, so instead the failure is quarantined
 * as a real defect in e2e/known-defect/ where it stays visible and stays red.
 */
test('@regression the cart page has no serious or critical accessibility violations', async ({
  page,
  inventoryPage,
  cartPage,
}) => {
  await test.step('Put a product in the cart and open it', async () => {
    await inventoryPage.goto();
    await inventoryPage.addToCart('Sauce Labs Backpack');
    await inventoryPage.header.openCart();
    // Scan a page that has finished rendering something, not an empty shell.
    await expect(cartPage.items).toHaveCount(1);
  });

  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();

  const blocking = results.violations.flatMap((violation) =>
    violation.impact === 'serious' || violation.impact === 'critical'
      ? violation.nodes.map((node) => `[${violation.impact}] ${violation.id}: ${violation.help} -- ${node.html}`)
      : [],
  );

  // Formatted as strings so that a failure names the rule and prints the offending
  // markup, instead of reporting that two arrays differ in length.
  expect(blocking, 'serious or critical accessibility violations on /cart.html').toEqual([]);
});
