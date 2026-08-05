import { test, type Locator, type Page } from '@playwright/test';
import { HeaderComponent } from '../components/HeaderComponent.js';
import type { Customer } from '../data/customer.factory.js';

/**
 * All three checkout steps: the details form, the overview, and the confirmation.
 *
 * They share a header, a title and a linear flow, and no test ever visits one
 * without the others, so splitting them into three classes would add imports
 * without adding meaning.
 */
export class CheckoutPage {
  readonly header: HeaderComponent;
  readonly title: Locator;

  // Step one -- the placeholders give these an accessible name.
  // Note the third one is "Zip/Postal Code", not "Postal Code".
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly postalCodeInput: Locator;
  readonly continueButton: Locator;
  readonly errorMessage: Locator;

  // Step two.
  readonly finishButton: Locator;
  readonly itemTotalLabel: Locator;

  // Step three.
  readonly completeHeader: Locator;
  readonly completeText: Locator;

  constructor(private readonly page: Page) {
    this.header = new HeaderComponent(page);
    this.title = page.locator('[data-test="title"]');

    this.firstNameInput = page.getByRole('textbox', { name: 'First Name' });
    this.lastNameInput = page.getByRole('textbox', { name: 'Last Name' });
    this.postalCodeInput = page.getByRole('textbox', { name: 'Zip/Postal Code' });
    this.continueButton = page.getByRole('button', { name: 'Continue' });
    this.errorMessage = page.locator('[data-test="error"]');

    this.finishButton = page.getByRole('button', { name: 'Finish' });
    this.itemTotalLabel = page.locator('[data-test="subtotal-label"]');

    this.completeHeader = page.locator('[data-test="complete-header"]');
    this.completeText = page.locator('[data-test="complete-text"]');
  }

  async goto(): Promise<void> {
    await this.page.goto('/checkout-step-one.html');
  }

  async fillCustomerDetails(customer: Customer): Promise<void> {
    await test.step(`Enter checkout details for ${customer.firstName} ${customer.lastName}`, async () => {
      await this.firstNameInput.fill(customer.firstName);
      await this.lastNameInput.fill(customer.lastName);
      await this.postalCodeInput.fill(customer.postalCode);
    });
  }

  async submitDetails(): Promise<void> {
    await this.continueButton.click();
  }

  async finishOrder(): Promise<void> {
    await this.finishButton.click();
  }
}
