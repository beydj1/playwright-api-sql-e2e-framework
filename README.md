# playwright-api-sql-e2e-framework

CI-ready Playwright framework for end-to-end UI, API, and SQL integration testing with Docker and GitHub Actions.

## What this provides

- A **placeholder integration stack** (UI + API + SQL) started automatically by Playwright.
- A **dockerized Postgres option** for local execution.
- A **GitHub Actions workflow** that provisions Postgres, runs Playwright tests, and uploads reports.
- Seeded sample data and integration tests you can evolve for future use cases.

## Project layout

- `playwright.config.js` — Playwright config with `webServer` bootstrap.
- `scripts/start-test-stack.js` — test stack launcher (Express UI/API + Postgres migration/seed).
- `tests/integration.placeholder.spec.js` — example UI/API/SQL integration tests.
- `docker-compose.integration.yml` — local dockerized SQL service.
- `.github/workflows/ci-integration.yml` — CI pipeline.

## Quick start

1. Install dependencies:

   ```bash
   npm install
   npx playwright install --with-deps chromium
   ```

2. Start SQL locally with Docker (optional but recommended):

   ```bash
   npm run db:up
   ```

3. Run the integration tests:

   ```bash
   npm test
   ```

4. Tear down local SQL:

   ```bash
   npm run db:down
   ```

## Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `APP_PORT` | `3000` | Port for placeholder app started by Playwright `webServer`. |
| `DATABASE_URL` | `postgresql://postgres:postgres@127.0.0.1:5432/playwright_ci` | SQL connection for API + SQL integration. |
| `CI` | unset | Enables retries/worker settings in Playwright and CI behavior. |

## Extending for your future use cases

- Replace placeholder routes in `scripts/start-test-stack.js` with your real app/API.
- Move one-off DB setup into managed migrations if needed.
- Add test suites under `tests/` by domain (auth, billing, permissions, etc.).
- Add request/response contract checks and richer SQL validation patterns.

## CI behavior

The GitHub Action in `.github/workflows/ci-integration.yml`:

1. Starts Postgres as a service container.
2. Installs dependencies and Playwright Chromium.
3. Runs the integration suite (`npx playwright test`).
4. Uploads Playwright HTML reports as an artifact.
