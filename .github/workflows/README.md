# CI/CD workflows

Four workflows are wired up and running today:

- `unit-testing.yml` — runs the backend unit tests (`./mvnw test`), including the shared `api-shapes.json` check, on every push and pull request.
- `frontend-checks.yml` — on pull requests targeting `main` or `develop`, runs five jobs: Carbon lint (`lint:carbon`), frontend unit tests, Storybook accessibility tests, the mocked Playwright end-to-end tests (with the live-isolation lint; the report is uploaded as an artifact), and the production build. The live end-to-end tests in `frontend/e2e-live/` are not part of CI.
- `storybook-pages.yml` — builds Storybook and deploys it to GitHub Pages, on pushes to `main` or a manual run.
- `happo.yml` — runs Happo visual regression (the static `chrome-large` target; the accessibility target is run locally with `npm run happo:a11y`) against the Storybook build on pull requests targeting `main` or `develop` (not drafts) and on pushes to those branches. Each run only screenshots the stories its changes can affect (`frontend/scripts/happo-changed-stories.mjs`) and reuses the rest from the baseline, so it doesn't use up the screenshot quota; run it by hand from the Actions tab to capture everything. Needs the `HAPPO_API_KEY`/`HAPPO_API_SECRET` repo secrets.

See the wiki's [GitHub Actions Guide](../../wiki/GitHub-Actions-Guide) for how to read a run's status and re-run a failed job, and [ADR: CI/CD Pipeline](../../wiki/ADR-CI-CD-Pipeline) for the decision record.

**The repository-wide CI/CD policy is still open.** These workflows are the current working implementation of the pipeline (the frontend portion is described in the [Frontend CI Proposal](../../wiki/Frontend-CI-Proposal)), not a finalized decision for the whole repo — in particular, whether any checks are required (blocking) rather than advisory, and whether SVT testing runs here too, is still undecided. See [ADR: CI/CD Pipeline](../../wiki/ADR-CI-CD-Pipeline) for what's settled and what isn't.

**The QA team and Full Stack team need to coordinate and decide on the rest of this together.** CI/CD touches both how QA runs tests and how Full Stack builds/deploys, so it shouldn't be picked unilaterally by either side. If you're adding a new workflow, loop in QA, Full Stack, the build coordinator, and the GitHub admin first, so we don't end up with two different pipelines.
