import { test, expect } from '../../src/fixtures/test.js';
import { env } from '../../src/config/env.js';
import { authFailureSchema, parseOrThrow, tokenResponseSchema } from '../../src/api/schemas.js';

test('@smoke POST /auth issues a token that matches the token schema', async ({ api }) => {
  const response = await api.client.auth({ username: env.api.username, password: env.api.password });

  expect(response.status()).toBe(200);

  // Status and shape, not status alone. The schema is strict, so a 200 carrying an
  // extra field, a renamed field or a number where the token belongs fails here --
  // and those are exactly the contract changes a status-code assertion sails past.
  const body = parseOrThrow(tokenResponseSchema, await response.json(), 'POST /auth response');
  expect(body.token.length).toBeGreaterThan(0);
});

test('@regression POST /auth refuses bad credentials and issues no token', async ({ api }) => {
  const response = await api.client.auth({ username: env.api.username, password: 'not-the-right-password' });

  // 200 -- not 401, not 403. This service answers OK and puts the refusal in the
  // body. Asserting 401 here would be asserting the API one wishes existed rather
  // than the one that is running, and the test would fail for a reason that is not
  // a defect.
  expect(response.status()).toBe(200);

  // Which makes the schema the thing actually doing the work. It is strict, so a
  // response that smuggled a token alongside the refusal could not satisfy it.
  const body = parseOrThrow(authFailureSchema, await response.json(), 'POST /auth failure response');
  expect(body.reason).toBe('Bad credentials');
});
