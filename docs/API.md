# Mock SIMRS API

Base URL: `http://localhost:4000/api/v1`. From the browser, call `http://localhost:3000/api/v1` instead (Next.js proxies it, see `web/next.config.ts`).

Login sets an httpOnly cookie, `simrs_sid`, valid for 7 days. Every error looks like this:

```json
{ "statusCode": 403, "code": "FORBIDDEN", "message": "You do not have access to this." }
```

`message` is safe to show to users.

Roles: `DOCTOR`, `NURSE`, `REGISTRATION`, `PHARMACY`, `IT`.

## Auth

| Method | Path | Body | Notes |
| --- | --- | --- | --- |
| POST | `/auth/login` | `{ email, password }` | Sets the cookie. Returns `{ user }`. 401 `BAD_CREDENTIALS` on a wrong password. |
| POST | `/auth/logout` | | Ends the session. 204. |
| GET | `/auth/me` | | `{ user: { id, name, email, role } }` |

## Meta

`GET /meta`, no login. The build that is running.

```json
{
  "buildVersion": "dev-local",
  "environment": "development",
  "server_time": "2026-11-27T01:25:33.561Z"
}
```

## Hospital

| Method | Path | Roles | Notes |
| --- | --- | --- | --- |
| GET | `/dashboard` | all | Counts for the dashboard. |
| GET | `/queue` | all | Registration queue with patient name and record number. |
| POST | `/queue/:id/call` | `REGISTRATION` | WAITING → CALLED → DONE. |
| GET | `/wards` | `DOCTOR`, `NURSE`, `IT` | Beds, with patient and diagnosis when occupied. |
| GET | `/prescriptions` | `DOCTOR`, `PHARMACY`, `IT` | Newest first. |
| GET | `/pharmacy/stock-levels` | `DOCTOR`, `PHARMACY`, `IT` | `[{ drug, onHand, reorderAt }]`. Mock numbers. |
| POST | `/prescriptions/:id/dispense` | `PHARMACY` | PENDING → DISPENSED. |
| POST | `/kiosk/checkin` | no login | Body `{ mrn, birthDate }`. Returns `{ number, clinic, patientName }`. |

## Reports (draft)

The previous developer's first draft of "Report to IT".

| Method | Path | Body | Notes |
| --- | --- | --- | --- |
| POST | `/reports` | `{ description, pageUrl }` | Login required. Starts as `NEW`. |
| GET | `/reports` | | Login required. Newest first. |

## Endpoints the new pages call (not built yet)

The pages under `web/app/(app)/reports` and `web/app/(app)/it` and the Report to IT form are built. They call these endpoints. Response shapes are the types in `web/lib/reports.ts`. Until an endpoint exists, its page shows "This page could not load".

| Method | Path | Called by | Returns |
| --- | --- | --- | --- |
| GET | `/reports?status=` | My reports | `ReportView[]` |
| GET | `/reports/:id` | Report detail | `ReportView` |
| GET | `/reports/:id/screenshot` | Report detail (`<img>`) | The image |
| POST | `/reports/:id/comments` | Reply form, body `{ body }` | `ReportView` |
| PATCH | `/reports/:id` | IT status form and the Approve fix button, body `{ status?, category? }` | `ReportView` |
| GET | `/admin/agent-tokens` | Agent tokens | `AgentTokenView[]` |
| POST | `/admin/agent-tokens` | New token, body `{ name, scopes, expiresInDays }` | `CreatedAgentToken` |
| POST | `/admin/agent-tokens/:id/revoke` | Revoke button | `AgentTokenView` |
| POST | `/admin/agent-tokens/:id/rotate` | Rotate button | `CreatedAgentToken` |
| GET | `/admin/audit-log?tokenId=` | Audit log | `AuditEntry[]` |

`POST /reports` is yours to design: the form in `web/sdk/report-to-it/ReportToIT.tsx` still sends the draft's JSON.

