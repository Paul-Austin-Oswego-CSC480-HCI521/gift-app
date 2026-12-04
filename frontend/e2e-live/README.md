# Live end-to-end tests

Tests that use the **real** backend (Render) and database (Neon). They are **not** part of CI and
**not** part of `npm run test:e2e`. Run them by hand, when the server is awake.
Mocked tests (anything that does not need the real server) go in [`../e2e/`](../e2e/README.md#which-folder-does-my-test-go-in)
instead. Read that section first if you are not sure which folder a test belongs in.

## Before you run

1. **In a Codespace, there is nothing to set up.** The shared test account (issue #73) is already
   saved as Codespaces secrets for this repository.

   **Anywhere else,** put the account in an env file whose name ends in `.env` (those are
   git-ignored; never commit it):
   ```bash
   LIVE_TEST_EMAIL='...'
   LIVE_TEST_PASSWORD='...'
   ```
   The tests do not read the file by themselves, so load it into your terminal before running them:
   ```bash
   set -a; source path/to/live.env; set +a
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
`LIVE_BASE_URL`. For a backend running locally, also set the ping address, or the run checks Render
instead:

```bash
LIVE_BASE_URL=http://localhost:5173 \
LIVE_API_PING=http://localhost:9080/gift-app/api/ping \
npm run test:e2e:live
```

The test account must exist in that backend's database. Note that backend CORS only allows the production origin, so Netlify Deploy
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
| `dashboard.spec.js`, `dashboard-view-all.spec.js`, `log-out.spec.js` | Live dashboard, opening and closing the Add Gift and Add Person dialogs (nothing is saved), page navigation, signed-out redirect, and logout. |
| `people.spec.js`, `people-profile.spec.js` | Live people listing/search, a person's gift-list search/filter, and opening then cancelling the Add Person, gift editor and delete dialogs. Nothing is saved or deleted. The profile tests are skipped if the account has no people. |
| `all-gifts.spec.js` | All gifts dates and metrics from the live account, including its empty state. |
| `auth-cookie.spec.js` | The cookie contract (#160): where the token lives, cookie-only requests, reload, another user's data (403), missing or stale cookie, logout, and sign-up. The sign-up test creates a throwaway account and deletes it. `cookie-contract.js` holds its shared checks. |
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

Record a run with the URL, commit SHA, date and time, and result. If the account, data or backend is
unavailable, report the run as blocked, not passed. Backend CORS allows only the production origin, so
Netlify Deploy Previews cannot call the API.
