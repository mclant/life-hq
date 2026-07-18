# Life HQ

A Vite + React app for coordinating focused AI roles across your life.

## Stack

- Vite
- TanStack Router
- TanStack Query
- shadcn-style components
- Supabase Auth + Postgres

## Local Setup

1. Create a Supabase project.
2. Run `supabase/migrations/20260717220000_initial_schema.sql` in the Supabase SQL editor.
3. Copy `.env.example` to `.env.local`.
4. Add your Supabase project URL and anon key.
5. Install dependencies and run the app:

```bash
npm install
npm run dev
```

## Data Model

Every user has exactly one `executive_teams` row. The first required role is the user's `Chief of Staff`, stored in `roles` with `is_core_role = true`. Other roles can be created from `role_templates`, or as fully custom roles with user-provided instructions.
