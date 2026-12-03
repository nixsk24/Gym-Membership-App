-- ============================================================================
-- IronLedger: Gym Membership & Operations Management System
-- Normalized Relational Schema (3NF) — SQLite 3
-- ============================================================================

PRAGMA foreign_keys = ON;

-- Clean drop order for deterministic reset/re-seeding
DROP VIEW IF EXISTS v_churn_risk_members;
DROP VIEW IF EXISTS v_trainer_workload;
DROP VIEW IF EXISTS v_monthly_revenue_by_plan;
DROP VIEW IF EXISTS v_active_member_subscriptions;

DROP TABLE IF EXISTS equipment_maintenance;
DROP TABLE IF EXISTS attendance_logs;
DROP TABLE IF EXISTS workout_sessions;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS subscriptions;
DROP TABLE IF EXISTS members;
DROP TABLE IF EXISTS trainers;
DROP TABLE IF EXISTS membership_plans;

-- ----------------------------------------------------------------------------
-- 1. Membership_Plans (Reference Catalog — eliminates transitive plan fee
--    dependencies from Subscriptions and Members)
-- ----------------------------------------------------------------------------
CREATE TABLE membership_plans (
  plan_id         INTEGER PRIMARY KEY AUTOINCREMENT,
  plan_name       TEXT    NOT NULL UNIQUE,
  duration_days   INTEGER NOT NULL CHECK (duration_days > 0),
  monthly_fee     REAL    NOT NULL CHECK (monthly_fee >= 0),
  max_pt_sessions INTEGER NOT NULL DEFAULT 0 CHECK (max_pt_sessions >= 0),
  tier_level      TEXT    NOT NULL CHECK (tier_level IN ('Basic', 'Standard', 'Performance', 'Executive')),
  description     TEXT    NOT NULL,
  is_active       INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

-- ----------------------------------------------------------------------------
-- 2. Trainers (Personal Trainers & Specialists)
-- ----------------------------------------------------------------------------
CREATE TABLE trainers (
  trainer_id      INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name       TEXT    NOT NULL,
  email           TEXT    NOT NULL UNIQUE,
  phone           TEXT    NOT NULL UNIQUE,
  specialization  TEXT    NOT NULL,
  hourly_rate     REAL    NOT NULL CHECK (hourly_rate > 0),
  hire_date       TEXT    NOT NULL,
  status          TEXT    NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'On Leave', 'Inactive'))
);

-- ----------------------------------------------------------------------------
-- 3. Members (Core Member Identity — no plan, fee, or derived attendance data)
-- ----------------------------------------------------------------------------
CREATE TABLE members (
  member_id         INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name         TEXT NOT NULL,
  email             TEXT NOT NULL UNIQUE,
  phone             TEXT NOT NULL UNIQUE,
  date_of_birth     TEXT NOT NULL,
  gender            TEXT NOT NULL CHECK (gender IN ('Female', 'Male', 'Non-Binary', 'Prefer Not to Say')),
  emergency_contact TEXT NOT NULL,
  joined_date       TEXT NOT NULL,
  member_status     TEXT NOT NULL DEFAULT 'Active' CHECK (member_status IN ('Active', 'Paused', 'Inactive'))
);

-- ----------------------------------------------------------------------------
-- 4. Subscriptions (Associative Entity linking Members, Plans, and Trainers)
-- ----------------------------------------------------------------------------
CREATE TABLE subscriptions (
  subscription_id     INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id           INTEGER NOT NULL REFERENCES members(member_id) ON DELETE CASCADE,
  plan_id             INTEGER NOT NULL REFERENCES membership_plans(plan_id) ON DELETE RESTRICT,
  assigned_trainer_id INTEGER     NULL REFERENCES trainers(trainer_id) ON DELETE SET NULL,
  start_date          TEXT    NOT NULL,
  end_date            TEXT    NOT NULL,
  status              TEXT    NOT NULL DEFAULT 'Active'
                      CHECK (status IN ('Active', 'Expired', 'Pending_Payment', 'Cancelled')),
  auto_renew          INTEGER NOT NULL DEFAULT 0 CHECK (auto_renew IN (0, 1)),
  created_at          TEXT    NOT NULL DEFAULT (datetime('now')),
  CHECK (end_date > start_date)
);

-- ----------------------------------------------------------------------------
-- 5. Payments (Historical Audit Ledger — stores settled amount & method)
-- ----------------------------------------------------------------------------
CREATE TABLE payments (
  payment_id      INTEGER PRIMARY KEY AUTOINCREMENT,
  subscription_id INTEGER NOT NULL REFERENCES subscriptions(subscription_id) ON DELETE CASCADE,
  amount_paid     REAL    NOT NULL CHECK (amount_paid > 0),
  payment_date    TEXT    NOT NULL,
  payment_method  TEXT    NOT NULL CHECK (payment_method IN ('UPI', 'Card', 'Cash', 'NetBanking')),
  invoice_ref     TEXT    NOT NULL UNIQUE,
  payment_status  TEXT    NOT NULL DEFAULT 'Completed'
                  CHECK (payment_status IN ('Completed', 'Refunded', 'Pending'))
);

-- ----------------------------------------------------------------------------
-- 6. Workout_Sessions (1-on-1 Personal Training Bookings)
-- ----------------------------------------------------------------------------
CREATE TABLE workout_sessions (
  session_id      INTEGER PRIMARY KEY AUTOINCREMENT,
  trainer_id      INTEGER NOT NULL REFERENCES trainers(trainer_id) ON DELETE RESTRICT,
  member_id       INTEGER NOT NULL REFERENCES members(member_id) ON DELETE CASCADE,
  session_date    TEXT    NOT NULL,
  start_time      TEXT    NOT NULL,
  end_time        TEXT    NOT NULL,
  focus_area      TEXT    NOT NULL,
  session_status  TEXT    NOT NULL DEFAULT 'Scheduled'
                  CHECK (session_status IN ('Scheduled', 'Completed', 'Cancelled')),
  CHECK (end_time > start_time)
);

-- ----------------------------------------------------------------------------
-- 7. Attendance_Logs (Atomic Facility Check-In / Check-Out Events)
-- ----------------------------------------------------------------------------
CREATE TABLE attendance_logs (
  attendance_id   INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id       INTEGER NOT NULL REFERENCES members(member_id) ON DELETE CASCADE,
  check_in_at     TEXT    NOT NULL,
  check_out_at    TEXT        NULL,
  zone_accessed   TEXT    NOT NULL CHECK (zone_accessed IN ('Cardio', 'Free Weights', 'Functional', 'Group Studio', 'Recovery')),
  CHECK (check_out_at IS NULL OR check_out_at >= check_in_at)
);

-- ----------------------------------------------------------------------------
-- 8. Equipment_Maintenance (Gym Asset & Service Schedule Registry)
-- ----------------------------------------------------------------------------
CREATE TABLE equipment_maintenance (
  equipment_id      INTEGER PRIMARY KEY AUTOINCREMENT,
  equipment_name    TEXT    NOT NULL,
  serial_number     TEXT    NOT NULL UNIQUE,
  zone              TEXT    NOT NULL CHECK (zone IN ('Cardio', 'Free Weights', 'Functional', 'Group Studio', 'Recovery')),
  purchase_date     TEXT    NOT NULL,
  last_service_date TEXT    NOT NULL,
  next_service_due  TEXT    NOT NULL,
  condition_status  TEXT    NOT NULL DEFAULT 'Operational'
                    CHECK (condition_status IN ('Operational', 'Maintenance Due', 'Under Repair')),
  service_cost      REAL    NOT NULL DEFAULT 0 CHECK (service_cost >= 0)
);

-- ============================================================================
-- INDEXES (Accelerating FK Joins, Date Range Filters & Overlap Lookups)
-- ============================================================================
CREATE INDEX idx_subscriptions_member_status ON subscriptions(member_id, status);
CREATE INDEX idx_subscriptions_end_date      ON subscriptions(end_date);
CREATE INDEX idx_attendance_member_checkin   ON attendance_logs(member_id, check_in_at);
CREATE INDEX idx_payments_sub_date           ON payments(subscription_id, payment_date);
CREATE INDEX idx_sessions_trainer_date       ON workout_sessions(trainer_id, session_date, start_time, end_time);

-- ============================================================================
-- TRIGGERS (Enforcing Business Rules Beyond Declarative CHECK Constraints)
-- ============================================================================

-- Trigger 1: Prevent overlapping trainer workout sessions on INSERT
CREATE TRIGGER trg_prevent_trainer_overlap_insert
BEFORE INSERT ON workout_sessions
FOR EACH ROW
WHEN NEW.session_status != 'Cancelled'
BEGIN
  SELECT RAISE(ABORT, 'Trainer schedule conflict: overlapping workout session exists for this trainer and time slot')
  WHERE EXISTS (
    SELECT 1
    FROM workout_sessions ws
    WHERE ws.trainer_id = NEW.trainer_id
      AND ws.session_date = NEW.session_date
      AND ws.session_status != 'Cancelled'
      AND NEW.start_time < ws.end_time
      AND NEW.end_time > ws.start_time
  );
END;

-- Trigger 2: Prevent overlapping trainer workout sessions on UPDATE
CREATE TRIGGER trg_prevent_trainer_overlap_update
BEFORE UPDATE ON workout_sessions
FOR EACH ROW
WHEN NEW.session_status != 'Cancelled'
BEGIN
  SELECT RAISE(ABORT, 'Trainer schedule conflict: overlapping workout session exists for this trainer and time slot')
  WHERE EXISTS (
    SELECT 1
    FROM workout_sessions ws
    WHERE ws.trainer_id = NEW.trainer_id
      AND ws.session_date = NEW.session_date
      AND ws.session_status != 'Cancelled'
      AND ws.session_id != OLD.session_id
      AND NEW.start_time < ws.end_time
      AND NEW.end_time > ws.start_time
  );
END;

-- Trigger 3: Enforce chronological check-out on Attendance_Logs updates
CREATE TRIGGER trg_validate_checkout_after_checkin
BEFORE UPDATE OF check_out_at ON attendance_logs
FOR EACH ROW
WHEN NEW.check_out_at IS NOT NULL AND NEW.check_out_at < NEW.check_in_at
BEGIN
  SELECT RAISE(ABORT, 'Invalid check-out timestamp: check_out_at cannot precede check_in_at');
END;

-- Trigger 4: Prevent recording payments against Cancelled subscriptions
CREATE TRIGGER trg_validate_payment_subscription_insert
BEFORE INSERT ON payments
FOR EACH ROW
BEGIN
  SELECT RAISE(ABORT, 'Payment rejected: cannot apply payment to a Cancelled subscription')
  WHERE EXISTS (
    SELECT 1
    FROM subscriptions s
    WHERE s.subscription_id = NEW.subscription_id
      AND s.status = 'Cancelled'
  );
END;

-- ============================================================================
-- VIEWS (Reusable Virtual Relations for Analytics & Operations)
-- ============================================================================

-- View 1: Active & Pending Member Subscriptions with Normalized Plan & Trainer Info
CREATE VIEW v_active_member_subscriptions AS
SELECT
  m.member_id,
  m.full_name AS member_name,
  m.email,
  m.member_status,
  s.subscription_id,
  p.plan_name,
  p.tier_level,
  p.monthly_fee,
  s.start_date,
  s.end_date,
  CAST(ROUND(julianday(s.end_date) - julianday('2026-12-02')) AS INTEGER) AS days_remaining,
  s.status AS subscription_status,
  COALESCE(t.full_name, 'Unassigned') AS trainer_name
FROM subscriptions s
INNER JOIN members m ON s.member_id = m.member_id
INNER JOIN membership_plans p ON s.plan_id = p.plan_id
LEFT JOIN trainers t ON s.assigned_trainer_id = t.trainer_id
WHERE s.status IN ('Active', 'Pending_Payment');

-- View 2: Monthly Revenue Rollup by Membership Plan
CREATE VIEW v_monthly_revenue_by_plan AS
SELECT
  strftime('%Y-%m', pay.payment_date) AS billing_month,
  p.plan_name,
  p.tier_level,
  COUNT(pay.payment_id) AS payment_count,
  ROUND(SUM(pay.amount_paid), 2) AS total_revenue,
  ROUND(AVG(pay.amount_paid), 2) AS avg_ticket
FROM payments pay
INNER JOIN subscriptions s ON pay.subscription_id = s.subscription_id
INNER JOIN membership_plans p ON s.plan_id = p.plan_id
WHERE pay.payment_status = 'Completed'
GROUP BY strftime('%Y-%m', pay.payment_date), p.plan_id, p.plan_name, p.tier_level;

-- View 3: Trainer Client Load & Session Utilization
CREATE VIEW v_trainer_workload AS
SELECT
  t.trainer_id,
  t.full_name AS trainer_name,
  t.specialization,
  t.status AS trainer_status,
  t.hourly_rate,
  COUNT(DISTINCT CASE WHEN s.status = 'Active' THEN s.subscription_id END) AS active_clients,
  COUNT(DISTINCT CASE WHEN ws.session_status = 'Completed' THEN ws.session_id END) AS completed_sessions,
  COUNT(DISTINCT CASE WHEN ws.session_status = 'Scheduled' THEN ws.session_id END) AS scheduled_sessions
FROM trainers t
LEFT JOIN subscriptions s ON t.trainer_id = s.assigned_trainer_id
LEFT JOIN workout_sessions ws ON t.trainer_id = ws.trainer_id
GROUP BY t.trainer_id, t.full_name, t.specialization, t.status, t.hourly_rate;

-- View 4: Churn & Renewal Risk Watchlist (No visit >= 14 days OR Expiring <= 14 days)
CREATE VIEW v_churn_risk_members AS
SELECT
  m.member_id,
  m.full_name AS member_name,
  m.email,
  m.phone,
  p.plan_name,
  s.end_date,
  CAST(ROUND(julianday(s.end_date) - julianday('2026-12-02')) AS INTEGER) AS days_until_expiry,
  MAX(substr(a.check_in_at, 1, 10)) AS last_visit_date,
  COALESCE(
    CAST(ROUND(julianday('2026-12-02') - julianday(MAX(substr(a.check_in_at, 1, 10)))) AS INTEGER),
    999
  ) AS days_since_last_visit,
  CASE
    WHEN julianday(s.end_date) - julianday('2026-12-02') <= 14
      AND COALESCE(julianday('2026-12-02') - julianday(MAX(substr(a.check_in_at, 1, 10))), 999) >= 14
      THEN 'Expiring & Inactive'
    WHEN julianday(s.end_date) - julianday('2026-12-02') <= 14
      THEN 'Expiring Soon'
    ELSE 'Inactive 14+ Days'
  END AS risk_reason
FROM members m
INNER JOIN subscriptions s ON m.member_id = s.member_id AND s.status = 'Active'
INNER JOIN membership_plans p ON s.plan_id = p.plan_id
LEFT JOIN attendance_logs a ON m.member_id = a.member_id
GROUP BY m.member_id, m.full_name, m.email, m.phone, p.plan_name, s.end_date
HAVING days_until_expiry <= 14 OR days_since_last_visit >= 14;
