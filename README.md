# TaskFlow

A full-stack project management web app built with **Next.js 16**, **Supabase Auth + Postgres**, and a custom **RLS-secured multi-user data model**.

This project demonstrates end-to-end product building ability:
- product thinking (auth, roles, task lifecycle)
- backend modeling (schema design, constraints, RLS policies)
- frontend implementation (responsive UI, animations, reusable components)
- debugging and production hardening (SSR/hydration handling, null-safe data flows)

---

## Features

- Email/password authentication (sign up, sign in, callback flow)
- Team projects with roles (`admin`, `member`)
- Task creation, assignment, status updates, and priority tracking
- Personal task views (`assigned_to` and `created_by`)
- RLS-based data protection in Supabase
- Responsive dashboard experience with animated UI system

---

## Tech Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4, Radix UI primitives
- **Backend:** Supabase (Auth + Postgres + RLS)
- **State/Data:** Server Components + Supabase client/server SDK
- **Package manager:** `pnpm` (via Corepack)

---

## Project Structure

```text
app/
  page.tsx                        # Landing page
  auth/                           # Login/Sign-up/Callback/Error flows
  (dashboard)/                    # Protected app routes
    dashboard/
    projects/
    tasks/
    settings/
components/                       # Reusable UI + feature components
lib/
  supabase/                       # Client/server Supabase helpers
  types.ts                        # Shared app types
supabase/
  schema.sql                      # DB schema + triggers + RLS policies
```

---

## Prerequisites

- Node.js `>= 20`
- Corepack enabled (`corepack enable`)
- Supabase project (URL + anon key)

---

## Local Setup

1. Install dependencies:

```bash
corepack pnpm install
```

2. Create env file:

```bash
cp .env.example .env.local
```

3. Fill `.env.local` with your Supabase project values.

4. In Supabase SQL Editor, run:

```sql
-- run full file:
supabase/schema.sql
```

5. Optional schema cache refresh:

```sql
select pg_notify('pgrst', 'reload schema');
```

6. Start dev server:

```bash
corepack pnpm dev
```

7. Open:

```text
http://localhost:3000
```

---

## Environment Variables

Required variables:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL=http://127.0.0.1:3000/auth/callback
```

Important:
- `NEXT_PUBLIC_SUPABASE_URL` must be the project base URL (for example `https://<project-ref>.supabase.co`)
- Do **not** use `/rest/v1/` in this value

---

## Database + Security Model

The schema in [`supabase/schema.sql`](supabase/schema.sql) includes:
- `profiles`
- `projects`
- `project_members`
- `tasks`
- audit-style timestamps (`created_at`, `updated_at`)
- profile auto-sync trigger on new auth users

RLS highlights:
- Only authenticated users can read/write relevant rows
- Project access is role/member scoped
- Helper `SECURITY DEFINER` functions are used to avoid recursive RLS checks

---

## Build and Quality Commands

```bash
corepack pnpm dev       # start local server
corepack pnpm build     # production build
corepack pnpm start     # run production server
corepack pnpm lint      # lint checks
corepack pnpm exec tsc --noEmit
```

---

## What This Project Demonstrates

- Secure multi-tenant data access with RLS
- Practical auth + role permission implementation
- Server/client integration in Next.js App Router
- Real-world debugging workflow (RLS recursion, schema cache, hydration mismatch)
- UI system thinking: reusable motion and glass-style design primitives

---

## Troubleshooting

### 1) `Could not find the table 'public.projects' in the schema cache`
- Run `supabase/schema.sql` in Supabase SQL Editor
- Then run `select pg_notify('pgrst', 'reload schema');`

### 2) Hydration mismatch in development
- Browser extensions (for example translator/dark-mode injectors) can mutate DOM before hydration
- Test in incognito or disable such extensions for `localhost`

### 3) Auth error: invalid redirect/path URL
- Ensure env values are clean (no extra spaces)
- Ensure redirect URL matches local app callback:
  - `http://127.0.0.1:3000/auth/callback`

### 4) Empty data with existing rows
- Usually an RLS policy mismatch
- Verify user session is authenticated and project membership rows exist

---

## Notes for Reviewers / Interviewers

If you are evaluating this as an internship submission, the best path is:

1. Run schema + app locally
2. Create 2 users
3. Create project as user A
4. Add user B to project
5. Create/assign tasks
6. Verify role-scoped visibility and task tracking views

This exercises both frontend behavior and backend authorization correctness.

