# playwright-e2e-starter

[![CI](https://github.com/tarasmylyi/playwright-e2e-starter/actions/workflows/ci.yml/badge.svg)](https://github.com/tarasmylyi/playwright-e2e-starter/actions/workflows/ci.yml)
[![Live test report](https://img.shields.io/badge/report-live%20on%20GitHub%20Pages-blue)](https://tarasmylyi.github.io/playwright-e2e-starter/)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

A test suite built to show how it was decided, not just what it covers. Playwright and
TypeScript against a live web shop and a live REST API, written for people who want to
see how a suite is structured, what is worth asserting, and what keeps it from going
flaky — not for anyone counting tests. Twenty tests, every one of which fails if the
thing it describes stops working, and one that fails on purpose because the target has
a real defect.

![The merged HTML report: 40 passing runs across chromium, firefox, webkit, the API project and the per-target health checks](docs/media/report.png)

## Quick start

```bash
npm ci
```

```bash
npx playwright install --with-deps
```

```bash
npm test
```

No `.env` is needed. Both targets are public and the defaults are baked in; copy
`.env.example` to `.env` only if you want to point the suite somewhere else.

<details>
<summary>Other commands</summary>

| Command                   | What it does                                                     |
| ------------------------- | ---------------------------------------------------------------- |
| `npm run test:smoke`      | The `@smoke` subset                                              |
| `npm run test:regression` | The `@regression` subset                                         |
| `npm run test:api`        | The API project only, no browser                                 |
| `npm run test:repeat`     | Smoke suite three times over — stability measured, not asserted  |
| `npm run demo:fail`       | Runs the quarantined test so you can watch it fail, with a trace |
| `npm run report`          | Opens the last HTML report                                       |

</details>

## Project structure

```
e2e/
  preflight/                 per-target health checks, wired as project dependencies
  setup/auth.setup.ts        one UI login, saved as storageState
  ui/                        9 tests, run on chromium + firefox + webkit
  api/                       9 tests, no browser
  a11y/                      1 axe scan
  known-defect/              1 test that fails on purpose
src/
  pages/                     LoginPage, InventoryPage, CartPage, CheckoutPage
  components/                HeaderComponent, SortDropdown
  api/                       BookingClient, zod schemas, recording HTTP client
  data/                      faker factories
  fixtures/test.ts           test.extend<>() — page objects + worker-scoped API client
  config/env.ts              the only place that reads the environment
playwright.config.ts         one project per test directory
```

**Locator policy.** Role and accessible name first (`getByRole`, `getByLabel`,
`getByText`); `data-test` only where an element genuinely has neither. No positional
CSS or XPath anywhere — those break on the next deploy and prove nothing when they
pass. Where a fallback is used, the reason is written at the locator. The sort dropdown
is the interesting one: it is addressed by `data-test` because it has no accessible
name at all, which is itself the defect quarantined in `e2e/known-defect/`.

## Design decisions

**1. One UI login in a `setup` project, and no invented login API.**
The conventional advice is to authenticate over HTTP in a setup project and never drive
the login form. That advice has nothing to attach to here: the UI target is entirely
client-side, and submitting the form crosses no network boundary at all. There is no
login endpoint to call. So the login happens through the form exactly once, in
`e2e/setup/auth.setup.ts`, and the resulting `storageState` is reused by all three
browser projects. Faking a request to an endpoint that does not exist would have been
the wrong kind of clever. The three specs that actually need the form — sign-in,
lockout, wrong password — opt out of the saved state explicitly.

**2. A real token and a worker-scoped client on the API side, with schema validation.**
The API target does have auth, so the API tests use it for real. The token is acquired
once per worker rather than once per test: it is a network round-trip to a free dyno,
workers are the unit of isolation, and no test mutates it, so per-worker is the coarsest
scope that is still safe. Every API test then validates **both** the status code and the
body against a strict `zod` schema, because a status code on its own proves almost
nothing — a 200 carrying a renamed field, a missing field, or a string where a number
belongs is a broken contract, and a test that only checks `status === 200` sails
straight past it. The schemas were written from responses observed against the live
service, which is how they came to record that `additionalneeds` is genuinely absent
when it was not supplied, and that `totalprice` is truncated to an integer.

**3. Fixtures via `test.extend<>()` instead of base classes and `beforeEach` chains.**
A fixture is demanded rather than inherited. A spec that never names `api` never
authenticates; one that names it gets a client already built and already cleaning up
after itself. With a base class every test pays for every hook the base declares, and
within a few months nobody can say which test needed which piece of setup. The same
mechanism carries two things that would otherwise be copy-pasted: the API fixture
deletes every booking it created when the test ends — including when the test failed —
and attaches the full request/response history to the report when it did.

**4. `trace: 'on-first-retry'`, and retries only in CI.**
Traces are the best debugging artefact Playwright produces and also the most expensive.
Capturing one for every passing test buys gigabytes of files nobody opens; capturing
none means the one failure that matters is undiagnosable. On the first retry is the
trade that pays. **The gotcha worth knowing:** locally, where `retries` is 0, a failing
test produces no trace at all, because there is never a first retry. That is why
`npm run demo:fail` passes `--retries=1` explicitly — without it the whole
demonstration produces an empty directory. Retries are off locally on purpose too: a
flake should be felt by the person who wrote it, not smoothed over before they notice.

**5. How flakiness is actually fought here.**
No hard waits — `page.waitForTimeout` is a lint error, not a code-review comment.
Auto-retrying assertions everywhere, so waiting is a consequence of asserting rather
than a separate step. Fresh faker data per test, so nothing collides in parallel. API fixtures
that clean up after themselves. Zero assertions on shared sandbox state — no total
counts, no "the first booking", no id this suite did not write, because that sandbox is
public and periodically wiped. Isolation instead of ordering: no test depends on
another having run. Two real flakes were found and fixed while building this rather
than retried away, and both fixes removed a cause rather than widening a timeout — the
commit history has the measurements.

**6. Why the known defect is quarantined by tag, not skipped or deleted.**
Deleting the test would erase the finding. `test.skip` would keep the code but stop it
running, so on the day the target adds a label to that dropdown, nobody would find out —
a skipped test reports the same "nothing to see here" forever, whether it is still
broken or long fixed. Tagged `@known-defect`, it keeps executing, keeps asserting the
_correct_ behaviour, and keeps failing honestly. CI runs the main suite with
`--grep-invert @known-defect` so it cannot turn the build red, and runs it again in a
`continue-on-error` job that uploads the trace — so the defect is backed by a live run
and a downloadable artefact instead of a paragraph in a document.

**7. Somebody else's outage is not a defect in your code.**
The API target runs on a free dyno: it sleeps, and sometimes it is simply down. Treated
naively that becomes a red build, and a red build is read as "this code is broken" long
before anyone opens the logs. Two things stop that. `global-setup` derives which targets
to probe from the projects actually selected, so a booking API being asleep can no longer
fail a Chromium run about a web shop — a class of false signal that is easy to ship and
very confusing to receive. And the API leg in CI probes the dependency first, retrying
across a cold start, then either runs the tests in full or does not run them and says so
in the job summary. What it never does is weaken an assertion: the choice is between a
real result and an explicit absence of one, never a green tick that was not earned.

## Trade-offs I deliberately did not make

**No sharding.** The whole suite finishes in well under two minutes; splitting it across
shards would add merge complexity and CI minutes to solve a problem this repo does not
have, and sharding is the kind of thing that should arrive when a runtime forces it.
**No visual-regression baselines across three engines.** Chromium, Firefox and WebKit
render text differently enough that pixel baselines would need per-engine snapshots and
would still flake on a CI font update — which would cost exactly the green badge this
repo exists to demonstrate. **Not two hundred tests.** Past a certain point extra tests
mostly re-cover the same paths while adding maintenance and failure noise, and twenty
tests whose failures always mean something are worth more than two hundred where nobody
trusts the red ones. **No page-object god class.** There is no `BasePage`: the header is
a component because it is genuinely one component appearing on several pages, and shared
plumbing gets a fixture rather than an inheritance chain, because a base class is a
place where unrelated helpers accumulate until every page object depends on all of them.

## What I do for clients

- **Design the testing system** — what's worth automating and what isn't, how the suite
  is structured so it survives the next six months of change, where the CI gate goes, and
  what a failure has to tell you. The rest of this README is what that looks like in
  practice.
- **Build an end-to-end suite from zero** — UI, API, or both — structured so it stays
  maintainable after I hand it over.
- **Rescue a flaky suite.** Find the actual causes, fix them, and report what was
  measured, rather than sprinkling retries until the dashboard looks calm.
- **Set up CI for tests that already exist** — parallelism, browser caching, published
  reports, artefacts that make a failure diagnosable without a re-run.
- **Add API contract testing** with schema validation, so a changed response shape fails
  a build instead of reaching production.
- **Accessibility checks in CI**, with a threshold that is justified rather than tuned
  until it passes.
- **Review an existing suite** and write up what is worth fixing, in what order, and
  what to leave alone.

**mylyitaras@gmail.com**

## License

MIT — see [LICENSE](LICENSE).

---

The two targets are public demo services maintained by others: the web shop is
[saucedemo.com](https://www.saucedemo.com) and the API is
[restful-booker](https://restful-booker.herokuapp.com). The API is a shared sandbox that
anyone can write to and that is reset periodically, which is why nothing here asserts on
records it did not create.
