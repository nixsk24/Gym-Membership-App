# IronLedger — Gym Membership & Operations Management System (DBMS Micro-Project)

A full-stack relational database micro-project built for a 3–4 student team using **Node.js (v22 `node:sqlite`)**, **Express**, **React**, and **Tailwind CSS**, backed by a **3NF SQLite schema** with triggers, views, indexes, and ACID transactions.

---

## 1. Project Folder Structure

```text
ironledger-dbms/
├── db/
│   ├── schema.sql          # 8 3NF tables, CHECK/UNIQUE/FK rules, 5 indexes, 4 triggers, 4 views
│   ├── seed.sql            # 32 members, 5 plans, 6 trainers, 38 subscriptions, 72 payments, 110+ check-ins
│   └── gym_ops.db          # Auto-generated on first boot from schema.sql + seed.sql
├── src/
│   ├── db/
│   │   ├── database.ts     # SQLite connection manager, reset utility & read-only query validator
│   │   └── presets.ts      # 10 analytical SQL queries mapped to DBMS rubric topics
│   ├── components/
│   │   ├── OverviewDashboard.tsx    # KPIs, monthly revenue, peak hours, trainer load & churn watchlist
│   │   ├── OperationsWorkspace.tsx  # Member CRUD, check-in/out, atomic payments & overlap trigger demo
│   │   ├── ErSchemaView.tsx         # Interactive SVG ER diagram, PRAGMA inspector & 3NF guide
│   │   ├── SqlLabView.tsx           # Live SQL query runner + EXPLAIN QUERY PLAN
│   │   └── VivaGuideView.tsx        # Rubric-to-code viva presentation checklist
│   ├── types.ts
│   └── App.tsx
├── server.ts               # Express REST API + Vite middleware + ACID transactions
└── package.json
```

---

## 2. Step-by-Step Run Instructions

1. **Prerequisites:** Node.js **v22.5+** (built-in `node:sqlite` requires zero C++ compiler toolchains).
2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Start the development server (port 3000):**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`. On startup, `server.ts` automatically creates `db/gym_ops.db` and executes `db/schema.sql` and `db/seed.sql`.
4. **Build and run in production mode:**
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

---

## 3. DBMS Viva / Rubric Mapping

| Rubric Concept | Where Implemented | How to Demonstrate |
| --- | --- | --- |
| **ER Model & Constraints** | `db/schema.sql` (8 tables, PK/FK, `CHECK`, `UNIQUE`, `ON DELETE`) | Open **ER & Schema** tab and click any table box to inspect live `PRAGMA` keys and DDL. |
| **Normalization (1NF → 2NF → 3NF)** | `db/schema.sql` (`membership_plans` separated from `subscriptions`) | Review the 3NF breakdown in **ER & Schema**; note `monthly_fee` is not duplicated in `subscriptions`. |
| **INNER & LEFT JOIN** | `src/db/presets.ts`, `server.ts` (`/api/members`, `/api/dashboard`) | Run **All Trainers & Session Utilization** in **SQL Lab** to see `LEFT JOIN` include trainers on leave. |
| **Subqueries (`IN`, `NOT EXISTS`, Scalar)** | `src/db/presets.ts` | Run **Active Members With No Check-In in 14+ Days** (`NOT EXISTS`) or **Above Average Plan Fee**. |
| **Aggregations (`GROUP BY`, `HAVING`)** | `src/db/presets.ts`, `server.ts` (`/api/dashboard`) | Run **Plans Exceeding $600 Settled Revenue** or **Peak Facility Check-In Hours**. |
| **SQL Views** | `db/schema.sql` (`v_active_member_subscriptions`, `v_monthly_revenue_by_plan`, `v_trainer_workload`, `v_churn_risk_members`) | Inspect view DDL in **ER & Schema** and query them in **Overview** / **SQL Lab**. |
| **Indexes & Query Plans** | `db/schema.sql` (`idx_attendance_member_checkin`, etc.) | Click **Explain Query Plan** in **SQL Lab** on the attendance index preset. |
| **ACID Transactions** | `server.ts` (`POST /api/payments`, `POST /api/members`) | Go to **Operations → Billing → Record Payment Transaction** to commit an atomic `INSERT + UPDATE`. |
| **SQL Triggers** | `db/schema.sql` (`trg_prevent_trainer_overlap_insert`, `trg_validate_checkout_after_checkin`) | Go to **Operations → PT & Assets** and click **Test Overlap Trigger** to observe live `ABORT` enforcement. |
