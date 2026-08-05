import type { APIRequestContext, APIResponse } from '@playwright/test';

/**
 * The subset of Playwright's request context that `BookingClient` needs. Narrowing
 * it this way is what lets a recording wrapper stand in for the real thing without
 * either of them knowing about the other.
 */
export type HttpClient = Pick<APIRequestContext, 'get' | 'post' | 'put' | 'patch' | 'delete'>;

export interface Exchange {
  method: string;
  url: string;
  requestHeaders: Record<string, string>;
  requestBody: unknown;
  status: number;
  statusText: string;
  responseBody: string;
}

/**
 * Wraps a request context and remembers every exchange it performs, so that a failed
 * API test can attach the full conversation to the HTML report.
 *
 * The reason this exists: an API assertion failure normally reports "expected 200,
 * got 400" and nothing else, and the only way to learn what was actually sent is to
 * re-run the test with a console.log in it. On CI, against a sandbox other people
 * are writing to, that re-run may not reproduce. Recording the exchange means the
 * report is enough on its own.
 */
export class RecordingHttpClient implements HttpClient {
  private readonly exchanges: Exchange[] = [];

  constructor(private readonly inner: APIRequestContext) {}

  get: APIRequestContext['get'] = (url, options) => this.record('GET', url, options, this.inner.get(url, options));
  post: APIRequestContext['post'] = (url, options) => this.record('POST', url, options, this.inner.post(url, options));
  put: APIRequestContext['put'] = (url, options) => this.record('PUT', url, options, this.inner.put(url, options));
  patch: APIRequestContext['patch'] = (url, options) =>
    this.record('PATCH', url, options, this.inner.patch(url, options));
  delete: APIRequestContext['delete'] = (url, options) =>
    this.record('DELETE', url, options, this.inner.delete(url, options));

  private async record(
    method: string,
    url: string,
    options: { headers?: Record<string, string>; data?: unknown } | undefined,
    pending: Promise<APIResponse>,
  ): Promise<APIResponse> {
    const response = await pending;
    this.exchanges.push({
      method,
      url,
      requestHeaders: redact(options?.headers ?? {}),
      requestBody: options?.data ?? null,
      status: response.status(),
      statusText: response.statusText(),
      // Playwright buffers the response body, so reading it here does not stop the
      // test from reading it again.
      responseBody: await response.text(),
    });
    return response;
  }

  /** Everything recorded so far, newest last. */
  history(): readonly Exchange[] {
    return this.exchanges;
  }

  toJSON(): string {
    return JSON.stringify(this.exchanges, null, 2);
  }
}

/**
 * The session token is not a secret here -- the API target publishes its own demo
 * credentials -- but report artefacts are uploaded to CI and shared, and stripping
 * credentials out of them should be reflex rather than a judgement call made per repo.
 */
const redact = (headers: Record<string, string>): Record<string, string> =>
  Object.fromEntries(
    Object.entries(headers).map(([key, value]) =>
      /^(cookie|authorization)$/i.test(key) ? [key, '<redacted>'] : [key, value],
    ),
  );
