# IRONPULSE ATHLETICS — Gym Membership & Fitness Club Platform

Full-stack **Gym Membership & Fitness Club Website** powered by **Node.js + Express**, **PostgreSQL** (`pg` via `DATABASE_URL`, with automatic embedded PostgreSQL fallback when `DATABASE_URL` is unset), and **React + Tailwind CSS**.

All billing and trainer rates operate in **INR (`₹`)**, and all database design artifacts (3NF schema, capacity trigger, indexes, reporting views, analytical queries, and seed data) live in `database/` without exposing raw SQL in the user interface.

---

## 1. Seeded Accounts

- **Member Account:** `maya.lin@example.com` / `Member@123`
- **Staff Account (via `Staff Login` link in the top-right corner):** `admin@ironpulse.club` / `Staff@123` *(no Staff Sign Up)*

---

## 2. Folder Structure

```text
ironpulse-athletics/
├── database/
│   ├── schema.sql          # 9 3NF tables incl. user_accounts, FK/CHECK/UNIQUE rules, indexes, and PL/pgSQL capacity trigger
│   ├── views.sql           # vw_active_member_profiles, vw_monthly_revenue_by_plan, vw_trainer_workload, vw_expiring_subscriptions
│   ├── queries.sql         # Reference SELECT queries (INNER/LEFT JOIN, NOT EXISTS, GROUP BY + HAVING, window functions)
│   └── seed.sql            # INR membership tiers, trainers, 18 members, subscriptions, INR payments, 10 classes & accounts
├── src/
│   ├── assets/images/      # Club facility & coaching staff photography
│   ├── db/
│   │   └── database.ts     # pg.Pool connection via DATABASE_URL + embedded PGlite fallback + transaction helper
│   ├── lib/
│   │   └── auth.ts         # scrypt password hashing, HMAC-SHA256 Bearer tokens, role middleware
│   ├── utils/
│   │   └── currency.ts     # en-IN INR (₹) currency formatter
│   ├── components/
│   │   ├── AuthView.tsx                # Customer Sign In / Sign Up & separate Staff Login
│   │   ├── HomeAndPlansView.tsx        # Hero, facility zones, dynamic INR tiers & enrollment modal
│   │   ├── TrainersAndClassesView.tsx  # Coaching roster, class schedule & authenticated slot reservation
│   │   ├── MemberPortalView.tsx        # Customer-scoped registration details, plans, receipts, classes & attendance
│   │   └── AdminDashboardView.tsx      # Staff overview KPIs, active staff & trainers, directory & Add Member
│   ├── types.ts
│   └── App.tsx
├── server.ts               # Express REST API + scrypt auth + ACID transactions + Vite server
├── .env.example            # DATABASE_URL template
└── package.json
```

---

## 3. Connecting PostgreSQL & Running Locally

### Option A: Connect a Local or Cloud PostgreSQL Database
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
   On startup, `server.ts` verifies schema initialization and executes `database/schema.sql`, `database/views.sql`, and `database/seed.sql` inside PostgreSQL.

### Option B: Zero-Config Local Preview
If `DATABASE_URL` is left empty, the backend automatically initializes an embedded PostgreSQL engine (`@electric-sql/pglite`) persisted under `database/.pgdata` using the exact same `database/schema.sql`, `database/views.sql`, and `database/seed.sql` files.

### Production Build
```bash
npm run build
NODE_ENV=production npm start
```
