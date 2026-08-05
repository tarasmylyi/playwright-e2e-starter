import { z } from 'zod';

/**
 * Response shapes for the API target, written from responses actually observed
 * against the live service rather than from its documentation.
 *
 * Every schema is strict. That is the part that earns its keep: a 200 with an extra
 * field, a renamed field, or a string where a number belongs is a contract change,
 * and a test that only checks the status code sails straight past it. Strictness is
 * what turns "the endpoint answered" into "the endpoint answered correctly".
 */

/** POST /auth -- observed tokens are 15 lowercase alphanumeric characters. */
export const tokenResponseSchema = z.strictObject({
  // Deliberately not pinned to length 15: that is an implementation detail of the
  // target's token generator, and asserting it would make this suite fail for a
  // reason that is not a defect. Non-empty is the part that is actually contractual.
  token: z.string().min(1),
});

/** Returned instead of a token when credentials are rejected. */
export const authFailureSchema = z.strictObject({
  reason: z.string().min(1),
});

export const bookingDatesSchema = z.strictObject({
  checkin: z.string(),
  checkout: z.string(),
});

/**
 * The booking body.
 *
 * `additionalneeds` is optional and genuinely absent from the response when it was
 * not supplied on create -- not null, not empty string, absent. Marking it optional
 * is a harvested fact, not defensive typing.
 *
 * `totalprice` is an integer because the target truncates: sending 123.45 stores 123.
 */
export const bookingSchema = z.strictObject({
  firstname: z.string(),
  lastname: z.string(),
  totalprice: z.number(),
  depositpaid: z.boolean(),
  bookingdates: bookingDatesSchema,
  additionalneeds: z.string().optional(),
});

/** POST /booking */
export const createBookingResponseSchema = z.strictObject({
  bookingid: z.number().int().positive(),
  booking: bookingSchema,
});

/** GET /booking and GET /booking?firstname=&lastname= -- ids only, never full bodies. */
export const bookingIdListSchema = z.array(z.strictObject({ bookingid: z.number().int().positive() }));

export type Booking = z.infer<typeof bookingSchema>;
export type CreateBookingResponse = z.infer<typeof createBookingResponseSchema>;
export type BookingIdList = z.infer<typeof bookingIdListSchema>;

/**
 * Validates a response body and returns it typed, or throws with the offending
 * paths and the body that produced them.
 *
 * The error message is the whole point. `expect(body).toMatchObject(...)` on a
 * mangled payload reports one mismatched leaf; this reports every path that failed
 * plus what actually arrived, which is usually enough to close the question without
 * reproducing anything.
 */
export const parseOrThrow = <T>(schema: z.ZodType<T>, body: unknown, context: string): T => {
  const result = schema.safeParse(body);
  if (result.success) return result.data;

  const issues = result.error.issues
    .map((issue) => `  - ${issue.path.length > 0 ? issue.path.join('.') : '<root>'}: ${issue.message}`)
    .join('\n');

  throw new Error(`${context} did not match its schema:\n${issues}\n\nReceived:\n${JSON.stringify(body, null, 2)}`);
};
