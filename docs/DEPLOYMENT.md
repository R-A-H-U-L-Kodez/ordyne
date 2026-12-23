# Ordyne — Deployment Runbook

## Runtime Architecture
- **Development**: `npm run dev` (`NODE_ENV=development tsx server.ts` mounting Vite middlewares on port `3000`).
- **Build**: `npm run build` (outputs static assets and SPA bundle to `dist/`).
- **Production Start**: `npm run start` (`node server.ts` serving `dist/` and `/api/health` on `process.env.PORT || 3000`).

## Environment Variables
Define non-secret runtime values in `.env.example`. Do not commit credentials.

## Health Verification
Confirm `GET /api/health` returns `200 OK` with `{ "status": "ok" }` and `GET /` serves `dist/index.html` with branding assets resolving at `/branding/ordyne-logo.png` and `/branding/ordyne-mark.png`.
