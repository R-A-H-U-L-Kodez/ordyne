# Ordyne — Data Model & Future Database Schema

## Current Prototype Persistence
State is persisted client-side in `localStorage` under two keys:
- `ordyne_workspace_state_v2`: `projects`, `operationalApprovals`, `resources`, `savedScenarios`, `reviewedAttentionIds`, `selectedOrganisation`.
- `ordyne_enterprise_settings_v5`: `organisation`, `users`, `notifications`, `operationalRules`, `integrations`, `security`, `preferences`.
- `ordyne_intelligence_conversations_v3`: Intelligence chat history.

## Core Entities (`src/types/index.ts`)
- **Organisation / Settings**: `OrganisationName`, `OrganisationSettings`, `WorkspaceTeamMember`, `OperationalRulesConfig`, `NotificationSettings`, `UiPreferencesSettings`.
- **Project (`ConstructionProject`)**: Milestones, tasks, project resources, documents, risks, activity entries, budget allocated/spent.
- **Task (`ProjectTask`)**: Status group, priority, blocker reason, assignee, start/due dates, dependency IDs, activity log.
- **Approval (`OperationalApproval`)**: Category, status, amount (INR base), linked task, documents, workflow steps, lifecycle metadata, history.
- **Resource (`EnterpriseResource`)**: Kind (`People` | `Equipment` | `Contractors`), availability override, maintenance dates, `ResourceAllocation[]`.
- **Scenario (`SimulatorScenario`)**: Disruption reference, intervention type, inputs, saved status.

## Future Relational Schema Considerations
All records carry organisation scoping (`organisation_id`) to enable strict multi-tenant row-level isolation when migrating to PostgreSQL.
