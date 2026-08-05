import { faker } from '@faker-js/faker';
import type { Booking } from '../api/schemas.js';

/**
 * A booking with names unique to this call.
 *
 * The uniqueness is load-bearing, not cosmetic. The API target is a public sandbox
 * that strangers write to and that is wiped periodically, so the only safe way to
 * find "my" record is to have written a name nobody else would. A suffix drawn from
 * the clock plus a random slug survives both parallel workers and other people.
 */
export const buildBooking = (overrides: Partial<Booking> = {}): Booking => {
  const unique = `${Date.now().toString(36)}${faker.string.alphanumeric(6)}`;

  const checkin = faker.date.soon({ days: 30 });
  const checkout = faker.date.soon({ days: 10, refDate: checkin });

  return {
    firstname: `${faker.person.firstName()}${unique}`,
    lastname: `${faker.person.lastName()}${unique}`,
    // Integer on purpose: the target truncates a float to its integer part, so a
    // faker float would produce an expectation the API can never satisfy.
    totalprice: faker.number.int({ min: 10, max: 5000 }),
    depositpaid: faker.datatype.boolean(),
    bookingdates: {
      checkin: toIsoDate(checkin),
      checkout: toIsoDate(checkout),
    },
    additionalneeds: faker.helpers.arrayElement(['Breakfast', 'Lunch', 'Dinner', 'Late checkout']),
    ...overrides,
  };
};

/** The target stores and returns dates as `YYYY-MM-DD`. */
const toIsoDate = (date: Date): string => date.toISOString().slice(0, 10);
