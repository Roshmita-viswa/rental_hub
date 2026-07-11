# DriveEase

DriveEase is a Vehicle Rental Booking Platform where users can rent cars, bikes, and scooters online.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/driveease run dev` — run the frontend (port 20898)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS + shadcn/ui + Wouter routing
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for API)
- `lib/db/src/schema/` — DB schema (users.ts, vehicles.ts, bookings.ts)
- `artifacts/api-server/src/routes/` — API route handlers (auth, vehicles, bookings, dashboard)
- `artifacts/api-server/src/lib/auth.ts` — Auth helpers (token store, password hash)
- `artifacts/driveease/src/` — React frontend
- `lib/api-client-react/src/generated/` — Generated React Query hooks (do not edit)
- `lib/api-zod/src/generated/` — Generated Zod schemas (do not edit)

## Architecture decisions

- Auth uses in-memory token store + SHA-256 hashed passwords with a salt. Simple and stateless enough for this app.
- `numeric` columns (pricePerDay, totalCost) are returned as strings from Postgres; routes serialize them to numbers with `parseFloat()`.
- Vehicle availability and booking date-conflict checks are server-side enforced.
- Admin vs user role distinction is enforced at the route middleware level (`requireAdmin`).
- OpenAPI-first: the spec gates codegen which gates the frontend; DB work runs in parallel after the frontend build is launched.

## Product

- **Home/Landing** — Hero with Browse Vehicles and Create Account CTAs
- **Vehicles** — Search and filter by type (car/bike/scooter), price range, availability
- **Vehicle Detail** — Full specs, date range picker, live cost calculation, Book Now
- **Dashboard** — Active and past bookings, user stats, cancel booking
- **Admin** — Fleet stats, revenue, bookings table, vehicle CRUD management
- **Auth** — Register, Login, Logout with JWT-style token in localStorage

## Seed Data

- **Admin**: admin@driveease.com / admin123
- **User 1**: jane@example.com / password123
- **User 2**: bob@example.com / password123
- 6 vehicles (2 cars, 2 bikes, 2 scooters) + 3 sample bookings

## Gotchas

- Run `pnpm run typecheck:libs` after any `lib/db/src/schema/` change before typechecking artifacts, to update the lib declarations.
- After any OpenAPI spec change, run `pnpm --filter @workspace/api-spec run codegen` before using updated types.
- Never use `console.log` in server code — use `req.log` in route handlers or the singleton `logger`.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
