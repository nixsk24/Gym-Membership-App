# IRONPULSE ATHLETICS — Gym Membership & Fitness Club Platform

Full-stack **Gym Membership & Fitness Club Website** powered by **Node.js + Express**, **PostgreSQL** (`pg` via `DATABASE_URL`, with automatic embedded PostgreSQL fallback when `DATABASE_URL` is unset), and **React + Tailwind CSS**.

All database design artifacts (3NF schema, capacity trigger, indexes, reporting views, analytical queries, and seed data) live in `database/` and power the REST API endpoints without exposing raw SQL in the user interface.

---

## 1. Folder Structure

```text
ironpulse-athletics/
├── database/
│   ├── schema.sql          # 8 3NF tables, FK/CHECK/UNIQUE rules, indexes, and PL/pgSQL capacity trigger
│   ├── views.sql           # vw_active_member_profiles, vw_monthly_revenue_by_plan, vw_trainer_workload, vw_expiring_subscriptions
│   ├── queries.sql         # Reference SELECT queries (INNER/LEFT JOIN, scalar/correlated subqueries, GROUP BY + HAVING, window functions)
│   └── seed.sql            # 32 members, 4 plans, 5 trainers, 36 subscriptions, 55 payments, 12 sessions, 42 bookings, attendance logs
├── src/
│   ├── assets/images/      # Club facility & coaching staff photography
│   ├── db/
│   │   └── database.ts     # pg.Pool connection via DATABASE_URL + embedded PGlite fallback + transaction helper
│   ├── components/
│   │   ├── HomeAndPlansView.tsx        # Hero, facility zones, dynamic membership tiers & Join Now checkout
│   │   ├── TrainersAndClassesView.tsx  # Coaching roster, class schedule & trigger-enforced booking
│   │   ├── MemberPortalView.tsx        # Email lookup, renewal dates, receipts, bookings & club check-in
│   │   └── AdminDashboardView.tsx      # Staff overview KPIs, member directory, renewals & attendance rosters
│   ├── types.ts
│   └── App.tsx
├── server.ts               # Express REST API + ACID transactions + Vite server
├── .env.example            # DATABASE_URL template
└── package.json
```

---

## 2. Connecting PostgreSQL & Running Locally

### Option A: Connect a Local or Cloud PostgreSQL Database (Neon, Supabase, RDS, Local Postgres)
1. Create a PostgreSQL database (for example, `createdb ironpulse_db`).
2. Copy `.env.example` to `.env` and set `DATABASE_URL`:
   ```env
   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/ironpulse_db"
   ```
3. Install dependencies and start the server:
   ```bash
   npm install
   npm run dev
   ```
   On startup, `server.ts` verifies if `members` exists and automatically executes `database/schema.sql`, `database/views.sql`, and `database/seed.sql` inside PostgreSQL.

   *(Alternatively, you can load them manually with `psql`:)*
   ```bash
   psql "$DATABASE_URL" -f database/schema.sql
   psql "$DATABASE_URL" -f database/views.sql
   psql "$DATABASE_URL" -f database/seed.sql
   ```

### Option B: Zero-Config Local Preview
If `DATABASE_URL` is left empty, the backend automatically initializes an embedded PostgreSQL engine (`@electric-sql/pglite`) persisted under `database/.pgdata` using the exact same `database/schema.sql`, `database/views.sql`, and `database/seed.sql` files.

### Production Build
```bash
npm run build
NODE_ENV=production npm start
```

---

## 3. Database Features & API Mapping

- **3NF Normalization (`database/schema.sql`):** Separates `membership_plans`, `members`, `subscriptions`, `payments`, `trainers`, `workout_sessions`, `session_bookings`, and `attendance_logs` with `CHECK`, `UNIQUE`, and `ON DELETE` rules.
- **Trigger Enforcement (`trg_enforce_session_capacity`):** `BEFORE INSERT` PL/pgSQL trigger locks `workout_sessions` (`FOR UPDATE`) and rejects bookings once `max_capacity` is reached (`POST /api/sessions/:id/book`).
- **ACID Transactions (`withTransaction` in `server.ts`):** `POST /api/join` and `POST /api/admin/renew` wrap `subscriptions` and `payments` mutations inside `BEGIN ... COMMIT / ROLLBACK`.
- **SQL Views (`database/views.sql`):** `vw_active_member_profiles`, `vw_monthly_revenue_by_plan`, `vw_trainer_workload`, and `vw_expiring_subscriptions` power `GET /api/admin/overview` and `GET /api/admin/attendance`.
- **Standalone Evaluation Queries (`database/queries.sql`):** Run `psql "$DATABASE_URL" -f database/queries.sql` to demonstrate `INNER JOIN`, `LEFT JOIN`, scalar & `NOT EXISTS` subqueries, `GROUP BY + HAVING`, and window functions.
