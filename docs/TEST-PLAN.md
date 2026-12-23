# Ordyne — Test Plan

## 1. Automated Verification
- **Type Check**: `npm run lint` (`tsc --noEmit`) validates all TypeScript types and module import paths.
- **Production Build**: `npm run build` (`vite build`) verifies bundling, CSS compilation, and asset resolution from `public/branding/`.

## 2. Manual Functional Verification Checklist
- **Navigation & Responsive Layout**: Verify top navigation switches across views on desktop and scrolls horizontally on mobile with clear touch targets.
- **Dashboard Sync**: Confirm KPI cards, Operational Health gauge, Priority Attention, and Live Operations Activity react to changes in Tasks, Approvals, and Resources.
- **Tasks & Undo Toasts**: Update task status, set blocker reason, verify toast with working Undo action.
- **Approvals Lifecycle**: Create an approval, submit a decision, verify linked project/task updates and Undo rollback.
- **Resources & Timeline**: Assign/update/remove resource allocations, confirm conflict detection and timeline scroll affordances.
- **Ripple & Foresight**: Trace a disruption in Ripple, launch Foresight, verify baseline schedule stays unchanged until approval submission.
- **Theme & Persistence**: Toggle light/dark themes, edit Settings rules/currency/date format, and reload to verify `localStorage` persistence.
