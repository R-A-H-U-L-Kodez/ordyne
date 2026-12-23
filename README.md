# Ordyne

**Intelligence Behind Every Operation.**

Ordyne is an operational intelligence platform by Reditus Labs that connects operations, projects, tasks, workflows, resources, approvals, Ripple dependency analysis, Foresight scenario simulation, and operational intelligence in one unified workspace.

## Project Structure

```text
ordyne/
├── public/
│   ├── images/
│   ├── icons/
│   └── branding/
├── src/
│   ├── app/            # Route-level workspace modules (dashboard, operations, projects, tasks, workflows, people, resources, approvals, procurement, documents, risks, intelligence, simulator, reports, settings)
│   ├── components/     # Reusable UI tiers (layout, dashboard, operations, intelligence, shared, ui)
│   ├── data/           # Shared demo datasets (demo-organization, operations, projects, tasks, resources)
│   ├── engine/         # Deterministic domain engines (metrics, operational health, intelligence, dependency, scenario)
│   ├── store/          # Central workspace store (organization-store.ts)
│   ├── types/          # Canonical TypeScript types
│   └── lib/            # Formatting and persistence helpers
├── docs/               # Product, architecture, QA, deployment, handover, case study & ADRs
└── README.md
```

## Development

```bash
npm install
npm run dev      # Start dev server on http://localhost:3000
npm run lint     # TypeScript check (tsc --noEmit)
npm run build    # Production Vite build
npm run start    # Serve production build via server.ts
```

## Documentation

- [Case Study](docs/CASE-STUDY.md)
- [Product Requirements](docs/PRD.md)
- [High-Level Design](docs/HLD.md)
- [Database Schema](docs/DATABASE-SCHEMA.md)
- [API Specification](docs/API-SPEC.md)
- [Test Plan](docs/TEST-PLAN.md)
- [Deployment Runbook](docs/DEPLOYMENT.md)
- [Handover](docs/HANDOVER.md)
