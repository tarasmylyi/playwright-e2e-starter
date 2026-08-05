import { test, expect, type BookingApi } from '../../src/fixtures/test.js';
import { buildBooking } from '../../src/data/booking.factory.js';
import {
  bookingIdListSchema,
  bookingSchema,
  createBookingResponseSchema,
  parseOrThrow,
  type Booking,
} from '../../src/api/schemas.js';

/**
 * The API target is a public sandbox: other people write to it and it is wiped
 * periodically. Every test here therefore creates its own record with names no one
 * else would generate, and asserts only on records it wrote.
 *
 * Nothing in this file asserts on a total count, on "the first booking", or on any
 * id it did not create. Those assertions pass on the day they are written and fail
 * on someone else's schedule, which is the single most likely source of a red run
 * that means nothing.
 */

/** Creates a booking, validates the create response, and returns both halves. */
const createValidated = async (api: BookingApi, booking: Booking = buildBooking()) => {
  const response = await api.createBooking(booking);
  expect(response.status()).toBe(200);
  const body = parseOrThrow(createBookingResponseSchema, await response.json(), 'POST /booking response');
  return { sent: booking, id: body.bookingid, echoed: body.booking };
};

test('@smoke POST /booking creates a booking and echoes back exactly what was sent', async ({ api }) => {
  const { sent, echoed } = await createValidated(api);

  // Field for field, not a subset match. A create endpoint that silently dropped
  // additionalneeds, or rounded totalprice, or swapped the dates, would pass a
  // toMatchObject check on the fields someone remembered to list.
  expect(echoed).toEqual(sent);
});

test('@smoke GET /booking/:id returns the booking that was created', async ({ api }) => {
  const { sent, id } = await createValidated(api);

  const response = await api.client.getBooking(id);

  expect(response.status()).toBe(200);
  const fetched = parseOrThrow(bookingSchema, await response.json(), `GET /booking/${id} response`);
  expect(fetched).toEqual(sent);
});

test('@regression PUT with a token replaces the booking, and the change survives a re-read', async ({ api }) => {
  const { id } = await createValidated(api);
  const replacement = buildBooking();

  const response = await api.client.updateBooking(id, replacement);
  expect(response.status()).toBe(200);
  parseOrThrow(bookingSchema, await response.json(), `PUT /booking/${id} response`);

  // The re-read is the assertion that counts. An endpoint can echo a body it never
  // persisted, and then the PUT response would agree with itself while the stored
  // record stayed exactly as it was.
  const reRead = await api.client.getBooking(id);
  expect(reRead.status()).toBe(200);
  expect(parseOrThrow(bookingSchema, await reRead.json(), 'GET after PUT')).toEqual(replacement);
});

test('@regression PATCH changes only the field it was given', async ({ api }) => {
  const { sent, id } = await createValidated(api);
  const newFirstName = `Patched${Date.now().toString(36)}`;

  const response = await api.client.patchBooking(id, { firstname: newFirstName });
  expect(response.status()).toBe(200);

  const reRead = await api.client.getBooking(id);
  const after = parseOrThrow(bookingSchema, await reRead.json(), 'GET after PATCH');

  // The patched field changed...
  expect(after.firstname).toBe(newFirstName);
  // ...and every other field is byte-for-byte what it was. Asserting only the first
  // half would let a PATCH that quietly reset totalprice or dropped the dates pass.
  expect(after).toEqual({ ...sent, firstname: newFirstName });
});

test('@regression DELETE with a token returns 201 and the booking is then gone', async ({ api }) => {
  const { id } = await createValidated(api);

  const response = await api.client.deleteBooking(id);

  // 201 Created on a delete. This is wrong by every convention and it is what the
  // service genuinely returns, so it is what the test asserts. "Correcting" this to
  // 204 would produce a permanently red test that blames the API for the assertion's
  // mistake.
  expect(response.status()).toBe(201);

  const afterDelete = await api.client.getBooking(id);
  expect(afterDelete.status()).toBe(404);
});

test('@regression PUT without a token is refused and leaves the booking untouched', async ({ api }) => {
  const { sent, id } = await createValidated(api);

  const response = await api.client.updateBookingWithoutAuth(id, buildBooking());

  expect(response.status()).toBe(403);

  // Refused and unchanged. A 403 proves the request was rejected; only re-reading
  // the record proves nothing got through anyway.
  const reRead = await api.client.getBooking(id);
  expect(reRead.status()).toBe(200);
  expect(parseOrThrow(bookingSchema, await reRead.json(), 'GET after unauthenticated PUT')).toEqual(sent);
});

test('@regression GET /booking filtered by name finds the booking that was just created', async ({ api }) => {
  const { sent, id } = await createValidated(api);

  const response = await api.client.getBookingIds({ firstname: sent.firstname, lastname: sent.lastname });

  expect(response.status()).toBe(200);
  const ids = parseOrThrow(bookingIdListSchema, await response.json(), 'GET /booking?firstname&lastname response');

  // `toContainEqual`, not a length or index check. The filter is on names this test
  // generated, so in practice it matches one record -- but asserting "exactly one"
  // would be asserting something about the sandbox's contents rather than about the
  // filter, and a collision would then read as a product defect.
  expect(ids).toContainEqual({ bookingid: id });
});
