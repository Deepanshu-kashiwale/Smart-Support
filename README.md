# Kindred — Smart Support & Lead Triage Hub

A lightweight MERN-style support inbox for small teams. Submit a customer inquiry, classify it with Gemini, save it to Supabase Postgres, and work it through New, Reviewed, and Resolved.

## Stack

- **Frontend:** React 18, Vite, Lucide icons
- **API:** Node.js, Express, Supabase REST API
- **Database:** Supabase Postgres
- **Triage:** Gemini `generateContent` API with JSON response mode and validated schema

## Architecture

`client/` contains the responsive React inbox and inquiry form. `server/` exposes a REST API, validates inputs, calls the triage service, and stores inquiries in Supabase Postgres through the Supabase REST API. The API uses a server-only Supabase secret key; it is never exposed to the browser. Row Level Security is enabled on the table.

The LLM output is schema-checked before it can be saved. A missing key, request timeout, rate limit, provider error, or malformed output produces a safe `Needs Manual Review` result with Medium urgency and still saves the inquiry.

## Run locally

1. Create a Supabase project. In its **SQL Editor**, run [`server/schema.sql`](server/schema.sql) to create the persistent table, indexes, and the `service_role` grants needed by the API. Re-run it after changing the schema; it is safe to apply again.
2. From **Project Settings → API**, copy the Project URL and server-side secret key. Set them as `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `.env`. Add `GEMINI_API_KEY` for AI classification (it can stay blank to try fallback behavior).
3. From the repository root, run `npm install`.
4. Run `npm run dev`. The Vite UI is at `http://localhost:5173`; the API is at `http://localhost:4000`.
5. Check `http://localhost:4000/api/health` for API and database status.

## API

- `GET /api/health` — API/database health
- `GET /api/inquiries` — newest 500 saved inquiries
- `POST /api/inquiries` — validate, triage, and persist a message. Body: `{ "name", "email", "phone", "message" }`
- `PATCH /api/inquiries/:id/status` — set status to `New`, `Reviewed`, or `Resolved`

## Check the fallback

Leave `GEMINI_API_KEY` empty, restart the server, and submit a message. It is persisted with category `Needs Manual Review`, urgency `Medium`, a concise message summary, and a safe acknowledgement draft. To exercise malformed-output handling, provide an invalid Gemini key or model; provider errors are logged without exposing the key or failing the submission. The 12-second request timeout follows the same path.

## Deployment

The root `render.yaml` defines a Render API service and static frontend. Connect the GitHub repository in Render and create the Blueprint. During setup, provide `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `GEMINI_API_KEY`; Render wires the frontend API URL and backend CORS origin between the services. These values stay server-side. Run `server/schema.sql` in the Supabase SQL Editor first. Do not add secret keys to frontend variables or commit `.env`.

### Deploy frontend and API as separate Vercel projects

- Frontend project root: `client`. Set `VITE_API_URL` to the API project's public origin, for example `https://your-api.vercel.app` (the client appends `/api`).
- API project root: `server`. Vercel detects the Express app exported from `src/index.js`. Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, and `CLIENT_ORIGIN` on the API project. `CLIENT_ORIGIN` must match the frontend origin exactly, such as `https://your-site.vercel.app`.
- Add the variables to Vercel's Production environment and redeploy both projects after changing them.

Alternatively, deploy the API using `npm ci` and `npm run start -w server`, and the frontend using `npm ci` and `npm run build -w client` (publish `client/dist`). Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `CLIENT_ORIGIN`, and `VITE_API_URL` in the hosting environments.

## Bug fixed

The original persistence path coupled writes to MongoDB. This app now writes to Supabase Postgres, and LLM failures are isolated behind a bounded, validated service: a timeout or non-JSON answer falls back to manual review so the inquiry can still be stored.
