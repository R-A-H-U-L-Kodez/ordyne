# Ordyne — Product Requirements Document (PRD)

**Organization:** Reditus Labs  
**Product:** Ordyne — Operational Intelligence Platform  
**Tagline:** Intelligence Behind Every Operation.  
**Status:** Prototype Implementation  

## 1. Goals
1. Provide a unified operational command center across organisations, operations, projects, tasks, workflows, resources, and approvals.
2. Connect records across modules so status changes, approvals, and resource conflicts immediately recalculate operational health and downstream impact.
3. Deliver deterministic rule-based intelligence (`Ripple` dependency analysis, `Foresight` what-if scenario simulation, and the `Ordyne Intelligence` workspace) prior to production AI/backend integration.

## 2. Primary Modules
- **Dashboard (`src/app/dashboard/`)**: Health gauge, priority attention checklist, live operational activity, KPI telemetry, quick Ask Ordyne prompt, and intelligence highlights.
- **Operations & Projects (`src/app/operations/`, `src/app/projects/`)**: Initiative lifecycle, milestones, tasks, documents, risks, activity logs, and budget tracking.
- **Tasks (`src/app/tasks/`)**: Centralised task table, mobile cards, drag-and-drop workflow grouping, inline status updates, blocker reasons, and Ripple inspection.
- **Workflows / Ripple (`src/app/workflows/`)**: Interactive dependency graph tracing root blockers to downstream milestones and approvals.
- **Resources & People (`src/app/resources/`, `src/app/people/`)**: People, equipment, and contractor pools with overlap conflict detection, maintenance windows, and interactive timeline.
- **Approvals & Procurement (`src/app/approvals/`, `src/app/procurement/`)**: Approval queues, supporting documents, multi-step sign-off history, and lifecycle progress.
- **Scenario Simulator / Foresight (`src/app/simulator/`)**: Non-destructive what-if recovery simulation with Gantt comparison and approval handoff.
- **Ordyne Intelligence (`src/app/intelligence/`)**: Conversational workspace generating structured operational blocks from live workspace records.
- **Documents, Risks & Reports (`src/app/documents/`, `src/app/risks/`, `src/app/reports/`)**: Cross-project registries and portfolio health summaries.
- **Settings (`src/app/settings/`)**: Organisation profile, users, notifications, operational health thresholds, integrations, security policies, and theme/date/currency preferences.

## 3. Non-Functional Requirements
- Responsive desktop, tablet, and mobile layouts with accessible keyboard focus states and dark/light theme contrast.
- Instant deterministic recalculations with browser `localStorage` persistence.
