# ADR-0001: Modular Frontend & Feature-Aligned Directory Structure

- **Status:** Accepted
- **Context:** As Ordyne expanded across operational views, intelligence engines, and reusable UI primitives, grouping code cleanly by domain (`app/`, `components/`, `data/`, `engine/`, `store/`, `types/`, `lib/`) improves discoverability and prepares the codebase for future full-stack growth.
- **Decision:** Adopt the canonical `ordyne/` structure while preserving the existing Vite + React + Express runtime (`server.ts`, `index.html`, port `3000`).
- **Consequences:** All modules have clear single-responsibility boundaries; public branding assets live under `public/branding/`.
