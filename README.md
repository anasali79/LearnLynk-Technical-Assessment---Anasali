# LearnLynk – Technical Assessment

## Overview
This repository contains a complete solution for the LearnLynk technical assessment, implementing a task management system with Supabase backend and Next.js frontend.

## Tech Stack
- **Database:** Supabase PostgreSQL
- **API:** Supabase Edge Functions (Deno/TypeScript)
- **Frontend:** Next.js 13+ with React + TypeScript
- **Styling:** CSS-in-JS with animations
- **Authentication:** Supabase RLS policies

## Project Structure
```
├── backend/
│   ├── schema.sql                  # Database schema (leads, applications, tasks)
│   ├── rls_policies.sql            # Row-level security policies
│   ├── seed_sample.sql             # Sample data for testing
│   └── edge-functions/
│       └── create-task/            # Edge Function to create tasks
│           ├── index.ts
│           └── package.json
├── frontend/
│   ├── pages/
│   │   └── dashboard/
│   │       └── today.tsx           # Task dashboard page (/dashboard/today)
*** Begin Patch
*** Update File: C:/Users/blaca/OneDrive/Desktop/learnlynk-techtest-anasali/README.md
@@
# LearnLynk – Technical Assessment (Detailed)

This repository contains a complete solution for the LearnLynk technical assessment. It includes:

- A Postgres schema designed for leads → applications → tasks
- Row-level security (RLS) example policies
- A Supabase Edge Function for server-side task creation
- A Next.js frontend page showing "Today's Tasks" with an animated glass UI

Use this README to set up the project locally, deploy the edge function, seed the DB for testing, and understand how the pieces fit together.

## Table of contents

1. Overview & tech stack
2. Project structure
3. Local setup (frontend)
4. Apply database schema & RLS
5. Edge function (create-task) — deploy and test
6. Seed data examples
7. Frontend details — /dashboard/today
8. API examples (curl)
9. Stripe integration plan (detailed)
10. Security notes
11. TODOs & submission checklist

---

## 1) Overview & tech stack

- Database: Supabase Postgres
- Backend/API: Supabase Edge Functions (Deno/TypeScript)
- Frontend: Next.js 13 (Pages Router) + React + TypeScript
- Styling: CSS Modules (animated glassmorphism for the tasks page)
- Auth / Access Control: Demonstrated via Postgres RLS policies

This project is a compact demo: the frontend shows tasks due today and allows marking them complete. The edge function demonstrates server-side validation and insertion using the service-role key.

## 2) Project structure

```
├── backend/
│   ├── schema.sql                  # Database schema (enums, tables, indexes)
│   ├── rls_policies.sql            # Row-level security policies
│   ├── seed_sample.sql             # Sample seed statements for testing
│   └── edge-functions/
│       └── create-task/            # Edge Function to create tasks
│           ├── index.ts
│           └── package.json
├── frontend/
│   ├── pages/
│   │   └── dashboard/
│   │       └── today.tsx           # Task dashboard page (/dashboard/today)
│   ├── lib/
│   │   └── supabaseClient.ts       # Supabase client initialization
│   ├── styles/
│   │   └── today.module.css        # CSS module for the Tasks page
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.local                  # Local environment variables (not committed)
└── README.md
```

## 3) Local setup (frontend)

Prerequisites:

- Node.js 16+ and npm
- Supabase project (you will need your project URL and anon/service keys)

Install and run the frontend:

```powershell
cd C:\Users\blaca\OneDrive\Desktop\learnlynk-techtest-anasali\frontend
npm install
```

Create `frontend/.env.local` (DO NOT commit):

```env
NEXT_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
```

Start the dev server:

```powershell
npm run dev
```

If port 3000 is in use, Next.js will try the next one (e.g., 3001). Open the printed local URL and navigate to `/dashboard/today`.

## 4) Apply database schema & RLS

Open Supabase Dashboard → SQL Editor. Run the SQL files in this order:

1. `backend/schema.sql` — creates enums, tables (`leads`, `applications`, `tasks`), constraints and helpful indexes.
2. `backend/rls_policies.sql` — enables row-level security and policies for `leads` and related access patterns.

Notes on `schema.sql`:

- There are enums for `task_type_enum` and `task_status_enum` (call, email, review / pending, completed, canceled).
- `tasks` table references `applications` and stores `tenant_id` and `application_id` to keep multi-tenant constraints simple.

Notes on `rls_policies.sql`:

- Policies use JWT claims accessed via `current_setting('request.jwt.claims.*', true)` — if your auth uses different claim names or `auth.uid()`, you may need to adapt the policies.
- Example policies include SELECT and INSERT rules for counselors and admins.

If you want to run the SQL from the CLI, you can use the Supabase CLI or psql against the project's database connection string.

## 5) Edge function (create-task)

The Edge Function is a small Deno/TypeScript handler that:

- Accepts JSON: `{ application_id, task_type, due_at }`
- Validates `task_type` against allowed enum values
- Validates that `due_at` is a valid future timestamp
- Looks up `application` to obtain `tenant_id` (to satisfy fk/tenant constraints)
- Inserts a row into `tasks` using a server-side Supabase client created with the service-role key

Deploy via Supabase Dashboard (recommended):

1. Dashboard → Edge Functions → New Function → name `create-task` (TypeScript)
2. Paste `backend/edge-functions/create-task/index.ts` into the editor and deploy
3. In the function settings, set environment variables:
	 - `SUPABASE_URL` = your Supabase URL
	 - `SUPABASE_SERVICE_ROLE_KEY` = service role key (keep secret)

Or deploy via CLI (requires supabase CLI + Docker):

```powershell
cd backend/edge-functions/create-task
supabase login
supabase functions deploy create-task --project-ref <PROJECT_REF>
```

Response contract (edge function):

- On success: 200 `{ success: true, task_id: '<uuid>' }`
- On validation error: 400 `{ success: false, error: 'message' }`
- On server error: 500 `{ success: false, error: 'internal error' }`

## 6) Seed data examples

Quick SQL to insert a demo task (run in Supabase SQL editor):

```sql
-- insert a sample tenant/application and task (adjust to your schema)
with app as (
	insert into applications (id, tenant_id, lead_id, created_at)
	values (gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), now())
	returning id, tenant_id
)
insert into tasks (tenant_id, application_id, type, due_at, status)
select tenant_id, id, 'call', now() + interval '2 hours', 'pending' from app
returning id, application_id, type, due_at, status;
```

Simpler, single-statement task insert (if foreign keys are relaxed for testing):

```sql
insert into tasks (tenant_id, application_id, type, due_at)
values (gen_random_uuid(), gen_random_uuid(), 'call', now() + interval '2 hours')
returning id, application_id, type, due_at, status;
```

## 7) Frontend details — `/dashboard/today`

- Page: `frontend/pages/dashboard/today.tsx`
- Client: uses `frontend/lib/supabaseClient.ts` (built from `NEXT_PUBLIC_SUPABASE_*` env vars)
- Behavior:
	- Queries tasks due today where `status != 'completed'`
	- Renders animated cards with a glass UI and a `Mark Complete` button
	- Button updates the status via the REST API (`/rest/v1/tasks`) or via RPC depending on your setup
	- The component includes skeleton loading and accessible buttons (aria-labels)

Implementation notes:

- The frontend intentionally uses public anon keys — in a production app add auth and server-side APIs for sensitive actions.
- The page uses a CSS Module (`today.module.css`) to avoid SSR hydration mismatches.

## 8) API examples

Create task using edge function (curl):

```bash
curl -X POST https://<project>.functions.supabase.co/create-task \
	-H "Authorization: Bearer <SERVICE_ROLE_KEY>" \
	-H "Content-Type: application/json" \
	-d '{
		"application_id": "a691d0a4-c983-49d8-bb49-fb28dd72529b",
		"task_type": "call",
		"due_at": "2025-01-15T14:30:00Z"
	}'
```

Query tasks by REST (Supabase auto-generated REST):

```bash
curl "https://<project>.supabase.co/rest/v1/tasks?status=eq.pending" \
	-H "apikey: <ANON_KEY>" \
	-H "Authorization: Bearer <ANON_KEY>"
```

Mark task complete (PATCH via REST):

```bash
curl -X PATCH "https://<project>.supabase.co/rest/v1/tasks?id=eq.<task-id>" \
	-H "apikey: <ANON_KEY>" \
	-H "Authorization: Bearer <ANON_KEY>" \
	-H "Content-Type: application/json" \
	-d '{"status":"completed"}'
```

Notes:

- For write operations you may want to use a server-side endpoint or Edge Function that uses the service-role key and enforces any business rules; exposing the service role key to clients is unsafe.

## 9) Stripe integration plan (detailed)

This outlines a secure, production-ready approach for charging application fees using Stripe Checkout.

1) Database: create a `payment_requests` table

- Columns: id (uuid pk), application_id (fk), tenant_id, amount_cents, currency, status (pending/succeeded/failed), stripe_session_id, stripe_payment_intent_id, created_at, updated_at

2) Payment flow (server-side orchestration)

- Frontend requests a new payment by calling a server endpoint (Edge Function or backend API) with `application_id` and `amount`.
- Server creates a `payment_requests` row with status `pending` and a unique internal id.
- Server calls Stripe's API (server-side) to create a Checkout Session with `amount`, `currency`, and `metadata` containing `payment_request_id` and `application_id`.
- Server stores the returned `session.id` and `checkout_url` in the `payment_requests` row and returns the `checkout_url` to the frontend.
- Frontend redirects the user to Stripe-hosted Checkout.

3) Webhooks

- Configure a webhook endpoint (server-side) to receive events such as `checkout.session.completed` or `payment_intent.succeeded`.
- Verify webhook signatures using the Stripe endpoint secret.
- On success, update the `payment_requests` record (status -> succeeded; save `payment_intent` id). Then, in a transaction, update the related `applications` record (set `paid = true` or move the application to the next stage).
- Store processed Stripe event IDs to avoid duplicate processing (idempotency).

4) Security & reliability

- Keep all Stripe secret keys only on the server. Use Stripe Checkout to reduce PCI scope.
- Implement retries for webhook processing and alerting for repeated failures.
- Use database transactions to keep payment and application state consistent.

## 10) Security notes

1. Never commit `frontend/.env.local` or any file containing real keys. Add `.env.local` to `.gitignore` (already present in the repo template).
2. If a service role key is ever exposed, rotate it immediately in the Supabase dashboard.
3. Use the service role key only server-side (edge functions, backend jobs). The browser/client should only use the anon key.
4. Review RLS policies carefully before enabling sensitive operations in production.

