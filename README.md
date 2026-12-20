# Kindred — Smart Support & Lead Triage Hub

A lightweight React, Express, and PostgreSQL support inbox for small teams. Submit a customer inquiry, classify it with Gemini, save it to PostgreSQL, and work it through New, Reviewed, and Resolved.

## Stack

- **Frontend:** React 18, Vite, Lucide icons
- **API:** Node.js, Express, `pg`
- **Database:** PostgreSQL (local for development; Supabase Postgres can be used in production)
- **Triage:** Gemini `generateContent` API with JSON response mode and validated schema

## Architecture

`client/` contains the responsive React inbox and inquiry form. `server/` exposes a REST API, validates inputs, calls the triage service, and stores inquiries in PostgreSQL through the `pg` connection pool. The database URL stays in the server environment and is never exposed to the browser.

The LLM output is schema-checked before it can be saved. A missing key, request timeout, rate limit, provider error, or malformed output produces a safe `Needs Manual Review` result with Medium urgency and still saves the inquiry.

## Run locally

1. Start the local PostgreSQL service and create a database named `smart_support` (for example, from pgAdmin or with `createdb -U postgres smart_support`).
2. Copy `server/.env.example` to `server/.env`. Set `DATABASE_URL` with your local Postgres username and password. The template points to `127.0.0.1:5432/smart_support`.
3. Copy `client/.env.example` to `client/.env`. The default API URL is `http://localhost:4000`. Keep browser-visible settings in `client/.env` and secrets/database credentials in `server/.env`.
4. From the repository root, run `npm install`, then `npm run db:setup -w server` to create the table and indexes.
5. Run `npm run dev`. The Vite UI is at `http://localhost:5173`; the API is at `http://localhost:4000`.
6. Check `http://localhost:4000/api/health` for API and database status.

## API

- `GET /api/health` — API/database health
- `GET /api/inquiries` — newest 500 saved inquiries
- `POST /api/inquiries` — validate, triage, and persist a message. Body: `{ "name", "email", "phone", "message" }`
- `PATCH /api/inquiries/:id/status` — set status to `New`, `Reviewed`, or `Resolved`

## Check the fallback

Leave `GEMINI_API_KEY` empty in `server/.env`, restart the server, and submit a message. It is persisted with category `Needs Manual Review`, urgency `Medium`, a concise message summary, and a safe acknowledgement draft. To exercise malformed-output handling, provide an invalid Gemini key or model; provider errors are logged without exposing the key or failing the submission. The 12-second request timeout follows the same path.

## Deployment

The root `render.yaml` defines a Render API service and static frontend. Connect the GitHub repository in Render and create the Blueprint. Configure `DATABASE_URL`, `GEMINI_API_KEY`, and `CLIENT_ORIGIN` on the API service. Configure `VITE_API_URL` on the static site to the API's public origin (for example, `https://your-api.onrender.com`). `VITE_API_URL` is embedded into the frontend at build time, so set it before building/redeploying the site. Keep database credentials only on the API service; do not commit either local `.env` file.

Before sending traffic to a new PostgreSQL database, run `npm run db:setup -w server` locally with `server/.env` pointing to that database, or execute `server/schema.sql` once through the provider's SQL console. Set `DATABASE_URL` to the provider's direct or pooled PostgreSQL URI as appropriate. Use the provider's required SSL mode (often `?sslmode=require`) in production. Confirm `/api/health` reports `database: connected` after deployment.

### Deploy frontend and API as separate Vercel projects

- Frontend project root: `client`. Set `VITE_API_URL` to the API project's public origin, for example `https://your-api.vercel.app` (the client appends `/api`).
- API project root: `server`. Vercel detects the Express app exported from `src/index.js`. Set `DATABASE_URL`, `GEMINI_API_KEY`, and `CLIENT_ORIGIN` on the API project. `DATABASE_URL` should be the provider's PostgreSQL URI (for Supabase, use its Postgres connection string with SSL required). `CLIENT_ORIGIN` must match the frontend origin exactly, such as `https://your-site.vercel.app`.
- Add the variables to Vercel's Production environment and redeploy both projects after changing them.

Alternatively, deploy the API using `npm ci` and `npm run start -w server`, and the frontend using `npm ci` and `npm run build -w client` (publish `client/dist`). Set `DATABASE_URL`, `GEMINI_API_KEY`, `CLIENT_ORIGIN`, and `VITE_API_URL` in the hosting environments. For Supabase, use its PostgreSQL connection URI with SSL required; the Supabase API keys are no longer used by this backend.

## Bug fixed

LLM failures are isolated behind a bounded, validated service: a timeout or non-JSON answer falls back to manual review so the inquiry can still be stored in PostgreSQL.
