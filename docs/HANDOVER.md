# Ordyne — Handover Document

## Repository Layout
Refer to `README.md` for the full folder tree across `public/`, `src/`, and `docs/`.

## Key Entry Points
- `server.ts`: Express server entry point (dev middleware + production static serving).
- `src/main.tsx`: React root mount with `SafeResizeObserver` loop guard and error boundary.
- `src/App.tsx`: Top-level shell coordinating navigation, modals, notifications, and views.
- `src/store/organization-store.ts`: Central workspace state hook, derived indicators, and mutation handlers.

## Ownership & Approval
- **Product Owner / CEO**: Rahul Balaskandan
- **CTO Review**: Pending (Ronnie A Jeffrey)
- **COO Review**: Pending (John Jusvin J)
