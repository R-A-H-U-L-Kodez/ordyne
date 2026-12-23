# Ordyne — API Specification

## Current Prototype Endpoints (`server.ts`)
- `GET /api/health` — Returns `{ "status": "ok" }` (`200 OK`) for container readiness and Cloud Run health checks.

## Future Production REST API Surface
All future endpoints will require authenticated bearer tokens and enforce organisation-scoped RBAC:
- `GET /api/v1/organisations/:orgId/dashboard` — Portfolio health indicators and summary KPIs.
- `GET/POST/PATCH /api/v1/projects` — Project CRUD and milestone updates.
- `GET/POST/PATCH /api/v1/tasks` — Task CRUD, status transitions, and blocker reasons.
- `GET/POST/PATCH /api/v1/approvals` — Approval submissions and recorded decisions.
- `GET/POST/PATCH /api/v1/resources` — Resource pool and allocation conflict validation.
- `POST /api/v1/ripple/analyze` — Compute downstream dependency impact for a disruption.
- `POST /api/v1/simulator/evaluate` — Evaluate non-destructive recovery scenarios.
- `POST /api/v1/intelligence/query` — Contextual operational Q&A backed by live records.
