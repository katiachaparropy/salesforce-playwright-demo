# Salesforce Test Automation with Playwright + TypeScript

[![Playwright Tests](https://github.com/katiachaparropy/salesforce-playwright-demo/actions/workflows/playwright.yml/badge.svg)](https://github.com/katiachaparropy/salesforce-playwright-demo/actions/workflows/playwright.yml)

A production-style test automation framework for **Salesforce** built with **Playwright + TypeScript** and the **Page Object Model**. It covers Lightning UI end-to-end flows and the Salesforce REST API, and runs on every push with GitHub Actions.

Built by **Katia Chaparro**, QA Engineer, to show how I structure maintainable Salesforce automation for client projects.

## What it covers

| Area | What is tested |
|---|---|
| UI – Lead form | Required-field errors, invalid email, nothing is saved on failure |
| UI – Lead conversion | Create a Lead, convert it to Account + Contact + Opportunity, verify the converted data matches |
| UI – Opportunity | Move an Opportunity through every stage to **Closed Won** |
| API – CRUD | Create / read / update / delete Account, Lead, Contact, Opportunity; negative cases (missing fields, bad picklist, unknown field) |
| API – SOQL | Filters, sorting, aggregates, relationship queries, deleted records |
| Auth | OAuth 2.0 Client Credentials, invalid secret, invalid token |

## Key design decisions

- **Unattended login, MFA included.** API tests authenticate with the **OAuth 2.0 Client Credentials** flow (External Client App). UI tests log in **once** in a `setup` project with a dedicated automation user (the one-time MFA code is generated from the authenticator secret via `otplib`), save the browser session with `storageState`, and reuse it in every test. Salesforce does not allow Client Credentials tokens to open the browser UI (they are always issued with the `api` scope only), so the UI uses a separate session.
- **Isolated test data.** Every test gets a unique prefix (`QA-<timestamp>-<random>`) and creates its own records. After each test, everything with that prefix is deleted (including records created by the UI, such as those from a lead conversion), so parallel and repeated runs never collide and the org stays clean.
- **Resilient Lightning selectors.** Accessible roles and labels (`getByRole`, `getByLabel`) and explicit waits; no fixed sleeps.
- **UI results verified through the API** (SOQL / REST), which is faster and more reliable than reading values off the page.
- **No secrets in the code.** Credentials are read from environment variables only.

## Tech stack

- Playwright Test + TypeScript (strict)
- Page Object Model with custom fixtures (worker-scoped auth, per-test data cleanup)
- Salesforce REST API v62.0 and SOQL
- HTML report, screenshots, video and traces on failure
- GitHub Actions: type check (`tsc --noEmit`), tests, HTML report artifact

## Project structure

```
├── .github/workflows/playwright.yml   # CI pipeline
├── fixtures/test-fixtures.ts          # Auth session, API client, page objects, cleanup
├── pages/                             # Page Object Model (Lead, Lead Convert, Opportunity)
├── test-data/records.ts               # Record payload builders and stage list
├── tests/
│   ├── ui/                            # Lightning UI tests (Chromium)
│   └── api/                           # REST API + SOQL + auth tests
├── utils/                             # OAuth, REST client, cleanup, env helpers
└── playwright.config.ts
```

## Setup

1. In your Salesforce org, create an **External Client App** with the OAuth scopes you need and **Enable Client Credentials Flow**, and set a **Run As** user.
2. Copy `.env.example` to `.env` and fill in:

```
SF_INSTANCE_URL=https://<your-domain>.my.salesforce.com
SF_CLIENT_ID=<consumer key>
SF_CLIENT_SECRET=<consumer secret>
SF_USERNAME=<Salesforce username of the UI test user>
SF_PASSWORD=<its password>
```

If the user is enrolled in MFA, also set `SF_MFA_SECRET` (the authenticator app's secret key, not the QR). Dev/sandbox orgs only.

3. Install and run:

```bash
npm install
npx playwright install chromium
npm test              # all tests
npm run test:ui       # Lightning UI tests
npm run test:api      # REST API tests
npm run test:smoke    # @smoke tagged tests only
npm run lint          # type check
npm run report        # open the HTML report
```

> Run it against a **Developer Edition or sandbox org**, never production: the tests create and delete records.

## CI

The workflow runs on every push. Add these **repository secrets** (Settings → Secrets and variables → Actions): `SF_INSTANCE_URL`, `SF_CLIENT_ID`, `SF_CLIENT_SECRET`, `SF_USERNAME`, `SF_PASSWORD` and, if the user has MFA, `SF_MFA_SECRET`. The HTML report is uploaded as the `playwright-report` artifact.

## Test evidence

Every run produces an HTML report with each test's steps and timing, plus a screenshot of each UI test (video and trace are kept when a test fails). In CI it is uploaded as the **`playwright-report`** artifact (Actions → the run → Artifacts, kept 14 days). To browse it locally:

```bash
npx playwright show-report path/to/unzipped/playwright-report
```

## Contact

Available for Salesforce and Playwright automation work on Upwork.
