import { test as base, type APIRequestContext, type APIResponse } from '@playwright/test';
import { env } from '../config/env.js';
import { BookingClient } from '../api/BookingClient.js';
import { RecordingHttpClient } from '../api/RecordingHttpClient.js';
import { LoginPage } from '../pages/LoginPage.js';
import { InventoryPage } from '../pages/InventoryPage.js';
import { CartPage } from '../pages/CartPage.js';
import { CheckoutPage } from '../pages/CheckoutPage.js';
import type { Booking } from '../api/schemas.js';

export interface BookingApi {
  /** For calls whose bookings do not need cleaning up (reads, auth, negative cases). */
  readonly client: BookingClient;
  /** Creates a booking and registers it for deletion when the test ends. */
  createBooking(booking: Booking): Promise<APIResponse>;
  /** Registers an id created some other way. */
  trackForCleanup(id: number): void;
}

interface Fixtures {
  loginPage: LoginPage;
  inventoryPage: InventoryPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  api: BookingApi;
}

interface WorkerFixtures {
  apiRequestContext: APIRequestContext;
  apiToken: string;
}

/**
 * Fixtures via `test.extend<>()` rather than a base class or a chain of beforeEach
 * hooks. The difference that matters is that a fixture is *demanded*: a spec that
 * does not name `api` never authenticates, and a spec that does gets it already
 * built. With inheritance every test pays for every hook the base class declares,
 * and the reason any given line of setup exists drifts out of sight.
 */
export const test = base.extend<Fixtures, WorkerFixtures>({
  /**
   * Collapses CSS transitions and animations to zero duration for every document.
   *
   * This is a determinism fix with a specific cause behind it. Playwright will not
   * click an element whose bounding box is still moving, which is correct -- clicking
   * mid-flight hits whatever happens to be under the cursor. But the burger menu
   * slides in, so every logout races an animation, and on a cold or loaded browser
   * that race is lost: the observed failure was Firefox on a first run, timing out
   * on a Logout link it had already found and resolved.
   *
   * The alternatives were worse. Raising the action timeout would leave the race in
   * place and just widen the window, so the same test would fail later on a slower
   * machine. `force: true` would skip actionability altogether, which is how a click
   * lands on the wrong element and the test still passes.
   *
   * Removing the animation removes the race itself. No assertion changes, and no
   * test here is about how the menu moves.
   */
  page: async ({ page }, use) => {
    await page.addInitScript(() => {
      const kill = () => {
        const style = document.createElement('style');
        style.textContent = `*, *::before, *::after {
          animation-duration: 0s !important;
          animation-delay: 0s !important;
          transition-duration: 0s !important;
          transition-delay: 0s !important;
        }`;
        document.head.appendChild(style);
      };
      if (document.head) kill();
      else document.addEventListener('DOMContentLoaded', kill, { once: true });
    });
    await use(page);
  },

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  inventoryPage: async ({ page }, use) => {
    await use(new InventoryPage(page));
  },
  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },
  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },

  /**
   * Worker-scoped. Playwright's built-in `request` fixture is per-test, which would
   * mean a fresh context and a fresh login for every API test.
   */
  apiRequestContext: [
    async ({ playwright }, use) => {
      const context = await playwright.request.newContext();
      await use(context);
      await context.dispose();
    },
    { scope: 'worker' },
  ],

  /**
   * One real token per worker, not one per test.
   *
   * Worker scope is the deliberate part. A token here is not a fixed cost: it is a
   * network round-trip to a free Heroku dyno, and paying it before every one of the
   * API tests would add more wall-clock time than the assertions themselves take.
   * Per-worker is the coarsest scope that is still safe, because workers are the
   * unit of isolation -- nothing is shared across them, and the token is read-only
   * state that no test mutates. Caching it globally instead would couple workers
   * together for no further gain.
   */
  apiToken: [
    async ({ apiRequestContext }, use) => {
      const client = new BookingClient(apiRequestContext, env.api.baseURL);
      const token = await client.authenticate({ username: env.api.username, password: env.api.password });
      await use(token);
    },
    { scope: 'worker' },
  ],

  api: async ({ apiRequestContext, apiToken }, use, testInfo) => {
    const recorder = new RecordingHttpClient(apiRequestContext);
    const client = new BookingClient(recorder, env.api.baseURL, apiToken);
    const createdIds: number[] = [];

    const bookingApi: BookingApi = {
      client,
      trackForCleanup: (id) => createdIds.push(id),
      createBooking: async (booking) => {
        const response = await client.createBooking(booking);
        if (response.ok()) {
          const body: unknown = await response.json();
          const id = (body as { bookingid?: unknown }).bookingid;
          if (typeof id === 'number') createdIds.push(id);
        }
        return response;
      },
    };

    await use(bookingApi);

    // Attach before cleaning up, so the attachment shows the exchanges the test made
    // rather than the housekeeping that followed them.
    if (testInfo.status !== testInfo.expectedStatus) {
      await testInfo.attach('api-exchanges.json', {
        body: recorder.toJSON(),
        contentType: 'application/json',
      });
    }

    // The API target is a shared public sandbox. Leaving records behind is somebody
    // else's problem later, so every booking this test created is removed here --
    // including when the test failed, which is exactly when it is easiest to forget.
    for (const id of createdIds) {
      try {
        await client.deleteBooking(id);
      } catch {
        // Best effort. A cleanup failure must not overwrite the test's own verdict,
        // which is the thing the run is actually reporting.
      }
    }
  },
});

export { expect } from '@playwright/test';
