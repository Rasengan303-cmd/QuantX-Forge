# QuantX Forge

Two 100% independent projects in one repository:

- **`backend/`** — Standalone Node.js (ESM) + Express 5 API structured into `config/`, `routes/`, `controllers/`, `services/`, `middleware/`, `schema.sql`, and `migrations/`. Connects to Cloudflare **D1** (REST API) and Cloudflare **R2** (S3 API), with an optional local SQLite/disk dev mode (`DEV_LOCAL_STORAGE=true`).
- **`frontend/`** — Standalone **Astro + TypeScript** SSR web app with modular components, typed client scripts, SEO-friendly server-rendered product pages (`/product/[slug]`), and a protected Admin panel (`/admin`).

Each folder has its own `package.json`, `package-lock.json`, `node_modules/`, `.env.example`, and `Dockerfile` — either one can be copied or deployed completely on its own.

## Run Locally

### 1. Backend (`http://localhost:8787`)

```bash
cd backend
cp .env.example .env    # fill credentials (or set DEV_LOCAL_STORAGE=true for offline dev)
npm install
npm run dev
```

### 2. Frontend (`http://localhost:4321`)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

During development, Astro automatically proxies `/api/*` and `/cdn/*` requests to `http://127.0.0.1:8787`.

## Scripts

### Backend (`cd backend`)
- `npm run dev` — Start with `node --watch index.js`
- `npm start` — Start in production (`node index.js`)
- `npm test` — Run 32 contract tests (in-memory SQLite + R2 fakes)

### Frontend (`cd frontend`)
- `npm run dev` — Start Astro SSR dev server
- `npm run check` — Run Astro + TypeScript strict typecheck
- `npm run build` — Build production SSR bundle (`dist/server/entry.mjs`)
- `npm start` — Run built production server

## Docker Compose

```bash
docker compose up -d --build
```
