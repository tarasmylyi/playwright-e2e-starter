# Loom script — 3 minutes

No intro, no "hi, my name is". The first frame is a terminal and the first word is
about the work. People deciding whether to keep watching do it in the first five
seconds.

---

## Recording hygiene — do this before pressing record

Everything below is about one thing: nothing in frame should belong to anyone but you.

- [ ] **Fresh browser profile.** A brand-new one, not your daily browser with a guest
      window. Guest windows still show the profile switcher.
- [ ] **Bookmark bar off** (`Ctrl+Shift+B`). Bookmarks are the single most common way
      a client name ends up in a portfolio video.
- [ ] **Notifications off.** Windows: Focus assist → Alarms only. macOS: Do Not Disturb.
      Also quit Slack, Teams, Mail and any calendar app rather than trusting them.
- [ ] **New terminal window with empty history.** Open a fresh one and clear the
      scrollback. Do not scroll up mid-recording.
- [ ] **Terminal tab titles.** Some shells put the working directory in the tab title.
      Check what yours shows.
- [ ] **Empty desktop / hidden icons**, in case a window is ever moved or resized.
- [ ] **Close every other editor window and tab.** One project open, this one.
- [ ] **Check the taskbar and dock** for pinned apps that name an employer.
- [ ] **Screen resolution 1920×1080**, editor font bumped a couple of sizes. Anything
      smaller is unreadable on a phone, which is where half of this gets watched.
- [ ] **Do a 20-second test recording and watch it back** before recording for real.

After recording, **watch the whole thing through before uploading.** Not scrubbed —
watched. This is the step people skip.

---

## 0:00–0:20 — The suite is green

Command:

```bash
npm run test:smoke
```

Say, roughly:

> This is a Playwright suite against two public demo targets — a web shop and a REST
> API. Smoke tests, three browser engines, plus the API project. Everything you see
> runs against the live services; nothing is mocked.

Let it finish on screen. Do not cut to a pre-recorded green run.

---

## 0:20–0:50 — Something red, on purpose

```bash
npm run demo:fail
```

> This one is meant to fail. It is a real accessibility defect in the target: the
> product sort dropdown has no accessible name — no label, no aria-label, nothing. A
> screen reader announces an unnamed combo box, so the only control that reorders the
> catalogue is unusable if you cannot see it.

Read the failure out loud from the terminal — the rule id `select-name`, and the
`<select>` markup it prints, which visibly has no label on it.

> It is tagged `@known-defect` rather than skipped or deleted. Deleting it loses the
> finding. Skipping it means the day the target adds a label, nobody finds out. Tagged,
> it keeps running and keeps failing honestly, and CI excludes it from the main job so
> it can't turn the build red.

---

## 0:50–1:50 — The trace (the longest and most important section)

```bash
npx playwright show-trace test-results/<the-known-defect-folder>/trace.zip
```

> A retry was configured for this run specifically so a trace gets produced — with
> `trace: 'on-first-retry'` and no retries, a failing test leaves you nothing.

Walk through, in this order, pausing on each:

1. **The timeline at the top.** Scrub it. Screenshots update as you move.
2. **The action list on the left, and the named steps.** Point at
   `Log in as "standard_user"` and the other `test.step` names.
   > These names come from `test.step` calls in the page objects. It costs almost
   > nothing to write and it is the difference between a trace that reads like a
   > story and one that reads like a list of clicks.
3. **The DOM snapshot at the moment of failure.** This is the payoff — open the
   snapshot, find the `<select>`, and show that it genuinely has no label element and
   no `aria-label` attribute. The defect is visible, not asserted.
4. **The Network tab.** Every request the page made.
5. **The Source tab.** The actual test line that failed, highlighted.
6. **Console and Log.**

> The point is that everything needed to diagnose this is in one file. Nobody has to
> reproduce anything, and on a shared sandbox a re-run might not reproduce it anyway.

---

## 1:50–2:30 — The published report

Open the GitHub Pages URL for the report.

Show:

- **Tags** — filter by `@smoke`, then `@regression`.
- **Projects** — the same UI specs across chromium, firefox and webkit, plus the
  separate `api` and `a11y` projects.
- **Attachments** — open a test and show what gets attached.

> The API fixture attaches the full request and response history whenever a test
> fails, so an API failure is diagnosable from the report alone.

> This report is published by CI on every push to main. It is a merged report — each
> browser runs as its own matrix job and produces a blob report, and a separate job
> merges them into this.

---

## 2:30–3:00 — Close

> Twenty tests, not two hundred. Every one of them asserts something a user or a
> consumer of the API would notice, and none of them passes for a reason I could not
> explain. The README has a section on the trade-offs I deliberately did not make —
> no sharding at this size, no visual-regression baselines across three engines — and
> why.

> If you want something like this for your own product, the repo is linked below and
> my email is in the README.

End. No outro card, no music.
