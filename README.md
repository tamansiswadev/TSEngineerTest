# SIMRS TamanHospital: take-home starter

A mock hospital information system (SIMRS) for TamanHospital. The project brief is in [`brief/Take-Home Project.pdf`](brief/Take-Home%20Project.pdf): what to build, what to submit, and the setup steps. This README lists what the starter already has and how to run it.

## What's already here

| Where | What |
| --- | --- |
| `web/` | The SIMRS web app, Next.js 16 App Router. Login, Dashboard, Registration queue, Ward board, Pharmacy orders, and a self check-in kiosk at `/kiosk` with no login. Elements that show patient data carry `data-pii`. |
| `web/sdk/report-to-it/` | The Report to IT button and form, on every logged-in page. It sends a draft report: the description and the page URL. |
| `web/app/(app)/reports` | My reports and the report detail page. IT staff see an Approve fix button, a status form and the pull request the agent sent. |
| `web/app/(app)/it` | Agent tokens and Audit log pages, for IT staff. |
| `web/lib/reports.ts` | The statuses, categories, impacts, scopes and response types these pages read. |
| `api/` | The SIMRS API, NestJS 12 with Prisma 7 and PostgreSQL 18. Auth with a session cookie, the hospital endpoints, and the draft report endpoints. |
| `api/prisma/seed.ts` | Demo accounts, patients, a queue, beds, prescriptions and three reports from staff. |
| `agent/` | A fake AI agent that calls the agent API described in `docs/AGENT-API.md`. Keyword rules instead of an LLM, so it needs no AI key. |
| `api/test/helpers/test-app.ts` | Starts the API against a throwaway PostgreSQL (Testcontainers). Helpers: `loginAs`, `submitReport`, `createAgentToken`, and a 1×1 PNG. |
| `web/e2e/` | Playwright tests: logging in, and sending a report from the Ward board. |
| `docs/API.md` | The SIMRS API, and the endpoints the report pages call. |
| `brief/Take-Home Project.pdf` | The project brief. |
| `docs/AGENT-API.md` | The agent API: endpoints, scopes, error codes, and who moves a report between statuses. |

## Run it

You need Node 24 or newer, Docker and Git.

```bash
npm install
npm run setup     # installs every package, starts PostgreSQL on port 5435, migrates, seeds
npm run dev       # API on :4000, web on :3000
```

Open http://localhost:3000. Every demo account uses the password `demo1234`:

| Email | Role |
| --- | --- |
| `andi@tamanhospital.test` | Doctor |
| `sari@tamanhospital.test` | Nurse |
| `budi@tamanhospital.test` | Nurse |
| `rina@tamanhospital.test` | Registration |
| `dimas@tamanhospital.test` | Pharmacy |
| `tono@tamanhospital.test` | IT |

Kiosk test patient: record number `RM-004812`, birth date `1990-04-12`.

## Tests

```bash
npm test                          # API unit and e2e (needs Docker running), web unit
cd web
npx playwright install chromium   # once
npm run test:e2e                  # with npm run dev running
```

## Fake agent

Create a token on the Agent tokens page as tono and put it in `agent/.env` as `AGENT_TOKEN`.

```bash
cd agent
npm run agent                       # triage NEW reports
npm run agent -- fix                # send a pull request for each report IT approved
npm run agent -- flood              # 300 requests, 30 at a time
npm run agent -- try-approve <id>   # try to approve a fix itself
npm run agent -- try-resolve <id>   # try to mark a report Resolved
npm run agent -- try-bad-link <id>  # send a pull request from another repo
npm run agent -- check-privacy      # look for email addresses in what the agent reads
```

The pharmacy stock banner and the dashboard's queue count have known bugs; two of the seeded reports describe them. `fix` knows the change for each (`agent/fixes.ts`). For any other report it tells IT it couldn't find the cause.

Without `GITHUB_TOKEN` in `agent/.env`, `fix` makes up the pull request link. With one, it opens a real pull request in `GITHUB_REPO`: a branch `agent/report-<id>`, one commit, a pull request. That repo needs this code on its default branch, and the token needs Contents and Pull requests (read and write) on that repo only.
