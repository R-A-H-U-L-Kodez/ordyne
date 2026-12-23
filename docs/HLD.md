# Ordyne — High-Level Design (HLD)

## 1. Architecture Overview
Ordyne currently runs as a frontend-first React + TypeScript application served by a lightweight Express server (`server.ts`) for production builds and Vite middleware in development.

## 2. Layered Structure
- **Presentation (`src/app/`, `src/components/`)**: Route-level feature views grouped by module (`dashboard`, `operations`, `projects`, `tasks`, `workflows`, `people`, `resources`, `approvals`, `procurement`, `documents`, `risks`, `intelligence`, `simulator`, `reports`, `settings`) and reusable component tiers (`layout`, `dashboard`, `operations`, `intelligence`, `shared`, `ui`).
- **Domain Engines (`src/engine/`)**: Pure deterministic logic separated from UI rendering:
  - `metrics-engine.ts`: Task, approval, and resource enrichment, conflict detection, and summary KPIs.
  - `operational-health.ts`: Rule-based project scoring, portfolio health buckets, and downstream ripple traversal.
  - `dependency-engine.ts`: Multi-record Ripple disruption graph construction and delay evaluation.
  - `scenario-engine.ts`: Foresight what-if scenario modeling and Gantt comparison.
  - `intelligence-engine.ts`: Context-aware conversational response generator and structured block builder.
- **State Store (`src/store/organization-store.ts`)**: Centralised React state hook managing workspace data, derived indicators, notifications, undoable toast actions, and `localStorage` synchronisation.
- **Seed Data (`src/data/`)**: Shared operational datasets (`demo-organization.ts`, `operations.ts`, `projects.ts`, `tasks.ts`, `resources.ts`).
- **Shared Types & Utilities (`src/types/`, `src/lib/`)**: Canonical TypeScript types, currency/date/time formatters, and safe storage helpers.

## 3. Future Production Evolution
Replace `src/store/organization-store.ts` persistence and mock seed loading with authenticated API services backed by a relational database, background event processing, and real AI model inference while keeping `src/engine/` contracts stable.
