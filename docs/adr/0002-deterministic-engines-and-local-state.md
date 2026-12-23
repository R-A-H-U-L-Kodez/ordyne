# ADR-0002: Deterministic Domain Engines & Local Persistence for Prototype

- **Status:** Accepted
- **Context:** The prototype must demonstrate interconnected operations, Ripple impact analysis, Foresight simulation, and contextual intelligence without requiring live backend databases or external LLM APIs.
- **Decision:** Implement pure TypeScript engines in `src/engine/` operating over shared datasets in `src/data/` managed by `src/store/organization-store.ts` with browser `localStorage` persistence.
- **Consequences:** Fast, predictable, offline-capable demonstrations with clean interfaces ready for future API/database replacement.
