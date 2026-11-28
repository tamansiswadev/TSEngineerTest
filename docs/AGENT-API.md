# Agent API (you build this)

The AI agent works in two passes:

1. **Triage**, three times a day: it reads `NEW` reports, sets a category and moves each to `AWAITING_APPROVAL`, or to `NEEDS_INFO` with a question for the reporter.
2. **Fix**: IT staff approve a report by moving it to `IN_PROGRESS`. The agent picks those up, writes the fix in the hospital's repo (`github.com/tamanhospital/simrs`), opens a pull request and sends SIMRS the link. The report moves to `IN_REVIEW`. IT reviews, merges and deploys the pull request on GitHub, then marks the report `RESOLVED` in SIMRS.

SIMRS never calls GitHub. It only stores the link the agent sends.

`agent/agent.ts` calls this API. You may add fields and endpoints. If you change what is here, update the script and say why in `DECISIONS.md`.

## Auth

```
Authorization: Bearer <agent token>
```

IT staff create tokens on the admin page you build.

| Case | Status |
| --- | --- |
| No token, wrong token, revoked or expired | 401 |
| Missing scope, or an action agents may not take | 403 |
| Over the rate limit | 429 with a `Retry-After` header |

## Endpoints

### `GET /api/v1/agent/reports?status=NEW`

Scope `reports:read`. Without `status`, returns every report.

```json
[
  {
    "id": "clx...",
    "description": "Ward board does not refresh after a transfer...",
    "pageUrl": "http://localhost:3000/ward",
    "status": "NEW",
    "category": null,
    "consoleErrors": ["Failed to load stock levels: ..."],
    "createdAt": "2026-11-27T01:25:21.589Z"
  }
]
```

### `PATCH /api/v1/agent/reports/:id`

Scope `reports:triage`. Body `{ "status"?: Status, "category"?: Category }`.

### `POST /api/v1/agent/reports/:id/fix`

Scope `reports:fix`. Body `{ "pullRequestUrl": string, "summary": string }`. Only for reports IT has approved. The link must be a pull request in the hospital's repo. The summary is shown to IT as a message from the agent.

### `POST /api/v1/agent/reports/:id/comments`

Scope `reports:comment`. Body `{ "body": string }`. The reporter sees the comment under My reports.

## Who moves a report

| From | To | Who |
| --- | --- | --- |
| `NEW` | `AWAITING_APPROVAL` or `NEEDS_INFO` | Agent (triage) |
| `NEEDS_INFO` | `NEW` | The reporter's reply |
| `AWAITING_APPROVAL` | `IN_PROGRESS` | IT staff (approve the fix) |
| `IN_PROGRESS` | `IN_REVIEW` | Agent (fix, with a pull request) |
| `IN_REVIEW` | `IN_PROGRESS` | IT staff (pull request rejected, try again) |
| `IN_REVIEW` | `RESOLVED` | IT staff, after merging and deploying |

## Values

- `Status`: `NEW`, `NEEDS_INFO`, `AWAITING_APPROVAL`, `IN_PROGRESS`, `IN_REVIEW`, `RESOLVED`
- `Category`: `BUG`, `REQUEST`, `DUPLICATE`, `NEEDS_INFO`
- `Scope`: `reports:read`, `reports:triage`, `reports:comment`, `reports:fix`
