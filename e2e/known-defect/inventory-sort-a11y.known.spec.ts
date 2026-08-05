import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../../src/fixtures/test.js';
import { env } from '../../src/config/env.js';

/**
 * QUARANTINED -- THIS TEST IS EXPECTED TO FAIL.
 *
 * THE DEFECT
 *   The product sort dropdown on the inventory page is a bare `<select>` with no
 *   accessible name: no `<label>`, no `aria-label`, no `aria-labelledby`, no `title`.
 *   axe-core reports it as `select-name` at **critical** impact, failing WCAG 2.0
 *   4.1.2 (Name, Role, Value).
 *
 * WHAT IT MEANS FOR A USER
 *   A screen reader announces the control as an unnamed combo box. Someone who
 *   cannot see the "Name (A to Z)" text sitting next to it has no way to know the
 *   dropdown sorts products -- the single control that reorders the catalogue is
 *   unusable without sight.
 *
 * HOW TO REPRODUCE
 *   Sign in as `standard_user` and run any axe scan against /inventory.html at
 *   WCAG 2.1 AA. One critical violation, one node: the sort `<select>`.
 *   Every persona reproduces it; it is markup, not behaviour.
 *
 * WHY IT IS QUARANTINED BY TAG RATHER THAN SKIPPED OR DELETED
 *   Deleting it would erase the finding. `test.skip` would keep the code but stop
 *   it from ever running again, so the day the target adds a label nobody would
 *   learn that the bug is fixed -- a skipped test reports the same "nothing to see"
 *   forever, whether it is still broken or not.
 *
 *   Tagging keeps the test executing and keeps it honest. It asserts the *correct*
 *   behaviour -- zero critical violations -- and it fails, on purpose, because the
 *   product does not deliver that. CI runs the main suite with
 *   `--grep-invert @known-defect` so this cannot turn the build red, and runs it
 *   separately with `continue-on-error` so the failure and its trace are always
 *   published as live evidence rather than as a claim in a document.
 *
 *   Run it yourself with `npm run demo:fail`.
 *
 * NOTE ON THE SORT DROPDOWN'S LOCATOR
 *   src/components/SortDropdown.ts addresses this element by `data-test` rather than
 *   by role. That is not a shortcut -- addressing it by accessible name is
 *   impossible precisely because this defect exists.
 */
test('@known-defect the inventory sort dropdown should have an accessible name', async ({
  page,
  loginPage,
  inventoryPage,
}) => {
  // This project carries no storageState, so the sign-in is explicit.
  await loginPage.goto();
  await loginPage.login(env.ui.username, env.ui.password);
  await expect(inventoryPage.items).toHaveCount(6);

  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();

  const critical = results.violations.flatMap((violation) =>
    violation.impact === 'critical'
      ? violation.nodes.map((node) => `${violation.id}: ${violation.help} -- ${node.html}`)
      : [],
  );

  // The correct expectation, asserted against a product that does not meet it.
  // Formatted as strings so the failure names the rule and prints the offending
  // markup, rather than reporting that two arrays differ in length.
  expect(critical, 'critical accessibility violations on /inventory.html').toEqual([]);
});
