# W87

A dark futuristic mobile-first social network app with posts, profiles, notifications, and direct messages.

## Run & Operate

- `pnpm --filter @workspace/w87 run dev` — run the frontend (Vite, reads PORT + BASE_PATH from workflow)
- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Wouter (routing) + Framer Motion + TailwindCSS v4
- API: Express 5
- DB: PostgreSQL + Drizzle ORM (Replit-managed)
- Auth: Supabase (email/password) — frontend via `@supabase/supabase-js`, backend verifies JWT
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/api-client-react/src/generated/` — generated React Query hooks (from codegen)
- `lib/api-zod/src/generated/` — generated Zod schemas for server validation
- `lib/db/src/schema/` — Drizzle table definitions: users, posts, follows, likes, notifications, conversations, messages
- `artifacts/api-server/src/routes/` — Express route handlers (feed, posts, users, notifications, messages)
- `artifacts/api-server/src/middlewares/auth.ts` — Supabase JWT verification middleware
- `artifacts/api-server/src/lib/supabase.ts` — Supabase admin client
- `artifacts/w87/src/` — Frontend React app
  - `pages/` — auth, home, profile, notifications, messages, conversation, post-detail
  - `components/bottom-nav.tsx` — mobile bottom navigation
  - `hooks/use-auth.ts` — Supabase session + auto-profile creation
  - `lib/supabase.ts` — Supabase browser client

## Architecture decisions

- **Supabase for auth only** — Supabase handles user identity and JWT issuance; user profile data (username, bio, follower counts) lives in Replit's Postgres via Drizzle
- **Auto-registration** — `use-auth.ts` calls `POST /api/users/register` after every Supabase login to ensure a profile row exists, idempotently
- **Mobile-first layout** — max content width 480px centered on desktop, bottom nav bar on all protected routes
- **Dark mode only** — `dark` class forced on `<html>` in `main.tsx`; no light/dark toggle

## Product

W87 is a mobile-first social network with:
- Home feed of posts (with like, reply, share)
- User profiles with follow/unfollow
- Notifications (likes, replies, follows)
- Direct messages (conversations + message threads)
- Supabase email/password authentication

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always re-run `pnpm --filter @workspace/api-spec run codegen` after changing `openapi.yaml`
- Tailwind v4: `@apply dark` is invalid — force `dark` class via JS on `document.documentElement`
- `VITE_` prefix required for frontend env vars (Supabase URL/key exposed as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`)
- Backend uses `NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` for the admin client

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
