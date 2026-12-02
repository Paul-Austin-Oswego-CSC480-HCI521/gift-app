# Live end-to-end tests

Tests that use the **real** backend (Render) and database (Neon). They are **not** part of CI and
**not** part of `npm run test:e2e`. Run them by hand, when the server is awake.
Mocked tests (anything that does not need the real server) go in [`../e2e/`](../e2e/README.md#which-folder-does-my-test-go-in)
instead. Read that section first if you are not sure which folder a test belongs in.

## Before you run

1. Get the shared test account from a developer (issue #73). Set it in your terminal, never in a file:
   ```bash
   export LIVE_TEST_EMAIL="..."
   export LIVE_TEST_PASSWORD="..."
   ```
2. That is all. The run wakes the server for you: it pings the backend for up to two minutes first.
   If the server never answers, the run stops with **BLOCKED**. Report that as blocked, not as
   passed or failed, and try again when the server is awake.

## Run

```bash
cd frontend
npm run test:e2e:live                 # run every live test against the production Netlify site
npm run test:e2e:all                  # the mocked tests first, then the live tests (stops if a mocked test fails)
npm run test:e2e:live -- --headed     # watch the browser (in a Codespace: the port 6080 desktop tab)
npm run record:live                   # record a new live test (opens the site and the Inspector)
npx playwright show-report playwright-report-live    # open the report and videos from the last run
```

To point at a different frontend (for example one running locally with a reachable backend), set
`LIVE_BASE_URL`. Note that backend CORS only allows the production origin, so Netlify Deploy
Previews cannot call the API.

Write down the **site URL, commit SHA, date and time, and result** with every run.

## See the videos

Every live test is recorded, passed or failed. After a run, use the `show-report` command above,
click a test and scroll down to **Videos**. Include `playwright-report-live`: without it you get the
mocked tests' report. The report is served at `http://localhost:9323` (in a Codespace, open that
port from the **Ports** tab); press `Ctrl+C` to stop it.

For the screenshot timeline, scroll to **Traces** and click the thumbnail
([more on the trace viewer](../e2e/README.md#the-screenshot-timeline-trace-viewer)).

The next live run replaces the report and videos, so copy the `playwright-report-live/` folder
elsewhere first if you need to keep them. The recordings show the shared test account's data, so
check them before sharing.

## Writing a live test

- Record with `npm run record:live`, then paste the steps into a new `e2e-live/<feature>.spec.js`.
  Import `test` and `expect` from `@playwright/test` (not from `../e2e/fixtures`, which mocks the API).
- Use `loginWithLiveCredentials(page)` from `credentials.js` for the shared account. Never type a
  real password into a recorded test; replace it with the environment-backed helper.
- The live specs mirror the scenarios in `../e2e/`, but must not assume mock names or dates. Assert
  against the shared account's current data, including its empty states, and avoid persistent writes.
- **Clean up after yourself.** Delete anything the test creates so the shared account stays reusable.
- Tests run one at a time and never retry, because a retry could repeat a write.

## What is here

| File | What it does |
|---|---|
| `smoke.spec.js` | Real login reaches the dashboard. The add-a-gift step is `fixme` until a developer adds cleanup. |
| `login.spec.js`, `login-empty.spec.js`, `login-links.spec.js` | Real login, invalid credentials, client-side required-field validation, and auth-page navigation. |
| `dashboard.spec.js`, `dashboard-view-all.spec.js`, `log-out.spec.js` | Live dashboard, add-gift modal, page navigation, signed-out redirect, and logout. |
| `people.spec.js`, `people-profile.spec.js` | Live people listing/search and a person's gift-list search/filter. The profile test is skipped if the account has no people. |
| `upcoming-dates.spec.js` | Upcoming dates and metrics from the live account, including its empty state. |
| `signed-out.spec.js` | Protected pages redirect signed-out visitors to login. |
| `session-expired.spec.js` | Logs in, replaces the login cookie with an invalid one, and verifies each protected page returns to login after the real API responds with 401. |
| `global-setup.js` | Wakes the backend before the run, and stops with BLOCKED if it does not wake. |
| `credentials.js` | Reads the test account from the environment. |
| `../playwright.live.config.js` | Separate config. The main `playwright.config.js` only looks in `e2e/`. |

## Candidate live tests

For a developer to build. Raw API checks such as unauthorized access belong to Back-End: see [`../e2e/OTHER-TEAMS-TEST-IDEAS.md`](../e2e/OTHER-TEAMS-TEST-IDEAS.md). All need the real server, so they go in this folder. Clean up afterwards so
the shared test account stays reusable (issue #73).

- **Full CRUD round trip**: create a wishlist item or person, read it back after a reload, edit it,
  delete it, confirm it is gone.
- **Data persists across sessions**: log out, log back in, the earlier data is still there.
- **Per-user dashboards** (#229): two test accounts each see only their own people, gifts and dates.
- **View-all lists match saved records** (#228): after adding at least two people and dates, the full
  lists show all of them.
- **Sign-up with a real account** (#217, #218): needs a unique email each run and creates a permanent
  account, so decide with Backend how test accounts are cleaned up first.

Record a run with the URL, commit SHA, date and time, and result. If the account, data or backend is
unavailable, report the run as blocked, not passed. Backend CORS allows only the production origin, so
Netlify Deploy Previews cannot call the API.
