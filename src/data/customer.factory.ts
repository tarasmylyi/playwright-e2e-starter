import { faker } from '@faker-js/faker';

export interface Customer {
  firstName: string;
  lastName: string;
  postalCode: string;
}

/**
 * A fresh customer per call.
 *
 * Generated rather than fixed so that two tests running in parallel cannot collide,
 * and so that nothing accidentally starts depending on one particular literal that
 * someone later "tidies up". Overrides exist for the one case that matters: a test
 * that needs a *missing* field asks for it explicitly.
 */
export const buildCustomer = (overrides: Partial<Customer> = {}): Customer => ({
  firstName: faker.person.firstName(),
  lastName: faker.person.lastName(),
  postalCode: faker.location.zipCode('#####'),
  ...overrides,
});
