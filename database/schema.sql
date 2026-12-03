-- ============================================================================
-- IRONPULSE ATHLETICS — PostgreSQL 3NF Relational Schema
-- Normalized across 8 tables with PKs, FKs, CHECK/UNIQUE constraints,
-- B-Tree indexes, and PL/pgSQL capacity-enforcement trigger.
-- ============================================================================

DROP VIEW IF EXISTS vw_expiring_subscriptions;
DROP VIEW IF EXISTS vw_trainer_workload;
DROP VIEW IF EXISTS vw_monthly_revenue_by_plan;
DROP VIEW IF EXISTS vw_active_member_profiles;

DROP TRIGGER IF EXISTS trg_enforce_session_capacity ON session_bookings;
DROP FUNCTION IF EXISTS fn_enforce_session_capacity();

DROP TABLE IF EXISTS attendance_logs CASCADE;
DROP TABLE IF EXISTS session_bookings CASCADE;
DROP TABLE IF EXISTS workout_sessions CASCADE;
DROP TABLE IF EXISTS trainers CASCADE;
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS subscriptions CASCADE;
DROP TABLE IF EXISTS membership_plans CASCADE;
DROP TABLE IF EXISTS members CASCADE;

-- 1. Members (Core Identity — 1NF/2NF/3NF: no plan, pricing, or attendance data)
CREATE TABLE members (
  member_id         SERIAL PRIMARY KEY,
  full_name         VARCHAR(120) NOT NULL,
  email             VARCHAR(160) NOT NULL UNIQUE,
  phone             VARCHAR(32)  NOT NULL,
  date_of_birth     DATE         NOT NULL,
  join_date         DATE         NOT NULL DEFAULT CURRENT_DATE,
  emergency_contact VARCHAR(120) NOT NULL
);

-- 2. Membership Plans (Reference Catalog — eliminates transitive fee dependencies)
CREATE TABLE membership_plans (
  plan_id                   SERIAL PRIMARY KEY,
  plan_name                 VARCHAR(80)   NOT NULL UNIQUE,
  duration_days             INTEGER       NOT NULL CHECK (duration_days > 0),
  price                     NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  personal_training_sessions INTEGER      NOT NULL DEFAULT 0 CHECK (personal_training_sessions >= 0),
  description               TEXT          NOT NULL
);

-- 3. Subscriptions (Associative Entity linking Members and Membership Plans)
CREATE TABLE subscriptions (
  subscription_id SERIAL PRIMARY KEY,
  member_id       INTEGER     NOT NULL REFERENCES members(member_id) ON DELETE CASCADE,
  plan_id         INTEGER     NOT NULL REFERENCES membership_plans(plan_id) ON DELETE RESTRICT,
  start_date      DATE        NOT NULL,
  end_date        DATE        NOT NULL,
  status          VARCHAR(20) NOT NULL DEFAULT 'Active'
                  CHECK (status IN ('Active', 'Expired', 'Pending', 'Cancelled')),
  CHECK (end_date > start_date)
);

-- 4. Payments (Historical Audit Ledger)
CREATE TABLE payments (
  payment_id      SERIAL PRIMARY KEY,
  subscription_id INTEGER       NOT NULL REFERENCES subscriptions(subscription_id) ON DELETE CASCADE,
  amount          NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  payment_method  VARCHAR(32)   NOT NULL CHECK (payment_method IN ('Card', 'UPI', 'Bank Transfer', 'Cash')),
  payment_date    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  transaction_ref VARCHAR(80)   NOT NULL UNIQUE
);

-- 5. Trainers (Coaching Roster)
CREATE TABLE trainers (
  trainer_id  SERIAL PRIMARY KEY,
  full_name   VARCHAR(120)  NOT NULL,
  specialty   VARCHAR(120)  NOT NULL,
  email       VARCHAR(160)  NOT NULL UNIQUE,
  hourly_rate NUMERIC(10,2) NOT NULL CHECK (hourly_rate > 0)
);

-- 6. Workout Sessions (Scheduled Classes & Group Coaching Slots)
CREATE TABLE workout_sessions (
  session_id   SERIAL PRIMARY KEY,
  trainer_id   INTEGER      NOT NULL REFERENCES trainers(trainer_id) ON DELETE RESTRICT,
  title        VARCHAR(140) NOT NULL,
  session_date DATE         NOT NULL,
  start_time   TIME         NOT NULL,
  end_time     TIME         NOT NULL,
  max_capacity INTEGER      NOT NULL CHECK (max_capacity > 0),
  CHECK (end_time > start_time)
);

-- 7. Session Bookings (M:N Resolution Table between Workout Sessions & Members)
CREATE TABLE session_bookings (
  booking_id SERIAL PRIMARY KEY,
  session_id INTEGER     NOT NULL REFERENCES workout_sessions(session_id) ON DELETE CASCADE,
  member_id  INTEGER     NOT NULL REFERENCES members(member_id) ON DELETE CASCADE,
  booked_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, member_id)
);

-- 8. Attendance Logs (Atomic Facility Check-In / Check-Out Events)
CREATE TABLE attendance_logs (
  log_id         SERIAL PRIMARY KEY,
  member_id      INTEGER     NOT NULL REFERENCES members(member_id) ON DELETE CASCADE,
  check_in_time  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  check_out_time TIMESTAMPTZ NULL,
  CHECK (check_out_time IS NULL OR check_out_time >= check_in_time)
);

-- ============================================================================
-- INDEXES (Foreign Keys, Date Ranges & Lookup Optimization)
-- ============================================================================
CREATE INDEX idx_subscriptions_member_status ON subscriptions(member_id, status);
CREATE INDEX idx_subscriptions_end_date      ON subscriptions(end_date);
CREATE INDEX idx_payments_sub_date           ON payments(subscription_id, payment_date);
CREATE INDEX idx_workout_sessions_date       ON workout_sessions(session_date, trainer_id);
CREATE INDEX idx_session_bookings_session    ON session_bookings(session_id, member_id);
CREATE INDEX idx_attendance_member_time      ON attendance_logs(member_id, check_in_time DESC);

-- ============================================================================
-- TRIGGER: Enforce Workout Session Capacity Before Booking Insert
-- ============================================================================
CREATE OR REPLACE FUNCTION fn_enforce_session_capacity()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_max_capacity INTEGER;
  v_current_count INTEGER;
BEGIN
  -- Lock the parent session row to prevent race conditions under concurrent bookings
  SELECT max_capacity
  INTO v_max_capacity
  FROM workout_sessions
  WHERE session_id = NEW.session_id
  FOR UPDATE;

  IF v_max_capacity IS NULL THEN
    RAISE EXCEPTION 'Workout session % does not exist.', NEW.session_id;
  END IF;

  SELECT COUNT(*)
  INTO v_current_count
  FROM session_bookings
  WHERE session_id = NEW.session_id;

  IF v_current_count >= v_max_capacity THEN
    RAISE EXCEPTION 'Session capacity reached (% / % spots filled).', v_current_count, v_max_capacity;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_enforce_session_capacity
BEFORE INSERT ON session_bookings
FOR EACH ROW
EXECUTE FUNCTION fn_enforce_session_capacity();
