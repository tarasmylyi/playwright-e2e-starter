import type { APIResponse } from '@playwright/test';
import type { HttpClient } from './RecordingHttpClient.js';
import type { Booking } from './schemas.js';

/**
 * The one place that knows the API target's base URL, its auth scheme and its
 * content-negotiation quirks. No spec builds a raw request.
 *
 * The methods return the raw `APIResponse` rather than a parsed body on purpose.
 * Half the tests here are about the status code and the body *shape* -- a client
 * that helpfully threw on non-2xx, or that handed back only `res.json()`, would make
 * the interesting assertions impossible to write.
 */
export class BookingClient {
  constructor(
    private readonly request: HttpClient,
    private readonly baseURL: string,
    private token: string | undefined = undefined,
  ) {}

  /**
   * The target answers 418 for requests it does not like the look of, so `Accept`
   * is sent explicitly on every call rather than left to the runtime's default.
   */
  private get headers(): Record<string, string> {
    return { 'Content-Type': 'application/json', Accept: 'application/json' };
  }

  /** Write operations authenticate with the token in a cookie. */
  private get authHeaders(): Record<string, string> {
    if (!this.token) throw new Error('BookingClient has no token. Call authenticate() first.');
    return { ...this.headers, Cookie: `token=${this.token}` };
  }

  get currentToken(): string | undefined {
    return this.token;
  }

  setToken(token: string): void {
    this.token = token;
  }

  auth(credentials: { username: string; password: string }): Promise<APIResponse> {
    return this.request.post(`${this.baseURL}/auth`, { headers: this.headers, data: credentials });
  }

  /** Acquires a token and stores it for subsequent write calls. */
  async authenticate(credentials: { username: string; password: string }): Promise<string> {
    const response = await this.auth(credentials);
    if (!response.ok()) {
      throw new Error(`Auth request failed: HTTP ${response.status()} -- ${await response.text()}`);
    }
    const body: unknown = await response.json();
    const token = (body as { token?: unknown }).token;
    if (typeof token !== 'string' || token.length === 0) {
      throw new Error(`Auth succeeded with HTTP 200 but returned no token: ${JSON.stringify(body)}`);
    }
    this.token = token;
    return token;
  }

  ping(): Promise<APIResponse> {
    return this.request.get(`${this.baseURL}/ping`);
  }

  getBooking(id: number): Promise<APIResponse> {
    return this.request.get(`${this.baseURL}/booking/${id}`, { headers: this.headers });
  }

  /** Filtered index. Returns ids only -- the target never returns full bodies here. */
  getBookingIds(filter: { firstname?: string; lastname?: string } = {}): Promise<APIResponse> {
    const params = new URLSearchParams();
    if (filter.firstname) params.set('firstname', filter.firstname);
    if (filter.lastname) params.set('lastname', filter.lastname);
    const query = params.toString();
    return this.request.get(`${this.baseURL}/booking${query ? `?${query}` : ''}`, { headers: this.headers });
  }

  createBooking(booking: Booking): Promise<APIResponse> {
    return this.request.post(`${this.baseURL}/booking`, { headers: this.headers, data: booking });
  }

  /** Full replace. Requires auth. */
  updateBooking(id: number, booking: Booking): Promise<APIResponse> {
    return this.request.put(`${this.baseURL}/booking/${id}`, { headers: this.authHeaders, data: booking });
  }

  /** Partial update. Requires auth. */
  patchBooking(id: number, patch: Partial<Booking>): Promise<APIResponse> {
    return this.request.patch(`${this.baseURL}/booking/${id}`, { headers: this.authHeaders, data: patch });
  }

  /** Requires auth. Answers 201 Created, not 204. */
  deleteBooking(id: number): Promise<APIResponse> {
    return this.request.delete(`${this.baseURL}/booking/${id}`, { headers: this.authHeaders });
  }

  /** Deliberately unauthenticated, for the tests that prove auth is enforced. */
  updateBookingWithoutAuth(id: number, booking: Booking): Promise<APIResponse> {
    return this.request.put(`${this.baseURL}/booking/${id}`, { headers: this.headers, data: booking });
  }
}
