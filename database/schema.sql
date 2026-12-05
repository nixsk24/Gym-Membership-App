-- =============================================================================
-- IRONPULSE ATHLETICS — 3NF PostgreSQL Relational Schema
-- Tables: membership_plans, members, subscriptions, payments,
--         trainers, workout_sessions, session_bookings, attendance_logs
-- =============================================================================

CREATE TABLE IF NOT EXISTS membership_plans (
  plan_id SERIAL PRIMARY KEY,
  plan_name VARCHAR(80) NOT NULL UNIQUE,
  duration_days INTEGER NOT NULL CHECK (duration_days > 0),
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  personal_training_sessions INTEGER NOT NULL DEFAULT 0 CHECK (personal_training_sessions >= 0),
  description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS members (
  member_id SERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  phone VARCHAR(32) NOT NULL,
  date_of_birth DATE NOT NULL,
  join_date DATE NOT NULL DEFAULT CURRENT_DATE,
  emergency_contact VARCHAR(160) NOT NULL
);

CREATE TABLE IF NOT EXISTS subscriptions (
  subscription_id SERIAL PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES members(member_id) ON DELETE CASCADE,
  plan_id INTEGER NOT NULL REFERENCES membership_plans(plan_id) ON DELETE RESTRICT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL CHECK (end_date >= start_date),
  status VARCHAR(20) NOT NULL CHECK (status IN ('Active', 'Pending', 'Expired', 'Cancelled'))
);

CREATE TABLE IF NOT EXISTS payments (
  payment_id SERIAL PRIMARY KEY,
  subscription_id INTEGER NOT NULL REFERENCES subscriptions(subscription_id) ON DELETE CASCADE,
  amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
  payment_method VARCHAR(32) NOT NULL CHECK (payment_method IN ('UPI', 'Card', 'NetBanking', 'Cash', 'ACH', 'Apple Pay', 'Corporate')),
  payment_date TIMESTAMP NOT NULL DEFAULT NOW(),
  transaction_ref VARCHAR(64) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS trainers (
  trainer_id SERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  specialty VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  hourly_rate NUMERIC(8, 2) NOT NULL CHECK (hourly_rate > 0)
);

CREATE TABLE IF NOT EXISTS workout_sessions (
  session_id SERIAL PRIMARY KEY,
  trainer_id INTEGER NOT NULL REFERENCES trainers(trainer_id) ON DELETE RESTRICT,
  title VARCHAR(140) NOT NULL,
  session_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL CHECK (end_time > start_time),
  max_capacity INTEGER NOT NULL CHECK (max_capacity > 0)
);

CREATE TABLE IF NOT EXISTS session_bookings (
  booking_id SERIAL PRIMARY KEY,
  session_id INTEGER NOT NULL REFERENCES workout_sessions(session_id) ON DELETE CASCADE,
  member_id INTEGER NOT NULL REFERENCES members(member_id) ON DELETE CASCADE,
  booked_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, member_id)
);

CREATE TABLE IF NOT EXISTS attendance_logs (
  log_id SERIAL PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES members(member_id) ON DELETE CASCADE,
  check_in_time TIMESTAMP NOT NULL DEFAULT NOW(),
  check_out_time TIMESTAMP NULL CHECK (check_out_time IS NULL OR check_out_time >= check_in_time)
);

CREATE TABLE IF NOT EXISTS user_accounts (
  account_id SERIAL PRIMARY KEY,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('customer', 'staff')),
  member_id INTEGER NULL REFERENCES members(member_id) ON DELETE CASCADE,
  full_name VARCHAR(120) NOT NULL,
  staff_title VARCHAR(80) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  CHECK (
    (role = 'customer' AND member_id IS NOT NULL) OR
    (role = 'staff' AND member_id IS NULL)
  )
);

-- =============================================================================
-- Performance Indexes
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_subscriptions_member_status ON subscriptions(member_id, status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_end_date ON subscriptions(end_date);
CREATE INDEX IF NOT EXISTS idx_payments_date ON payments(payment_date);
CREATE INDEX IF NOT EXISTS idx_payments_subscription ON payments(subscription_id);
CREATE INDEX IF NOT EXISTS idx_sessions_date_trainer ON workout_sessions(session_date, trainer_id);
CREATE INDEX IF NOT EXISTS idx_bookings_session ON session_bookings(session_id);
CREATE INDEX IF NOT EXISTS idx_bookings_member ON session_bookings(member_id);
CREATE INDEX IF NOT EXISTS idx_attendance_member_checkin ON attendance_logs(member_id, check_in_time DESC);
CREATE INDEX IF NOT EXISTS idx_user_accounts_role ON user_accounts(role, is_active);

-- =============================================================================
-- PL/pgSQL Trigger: Enforce Workout Session Capacity Atomically
-- =============================================================================
CREATE OR REPLACE FUNCTION fn_enforce_session_capacity()
RETURNS TRIGGER AS $$
DECLARE
  v_capacity INTEGER;
  v_booked INTEGER;
BEGIN
  SELECT max_capacity INTO v_capacity
  FROM workout_sessions
  WHERE session_id = NEW.session_id
  FOR UPDATE;

  IF v_capacity IS NULL THEN
    RAISE EXCEPTION 'Workout session % does not exist.', NEW.session_id;
  END IF;

  SELECT COUNT(*) INTO v_booked
  FROM session_bookings
  WHERE session_id = NEW.session_id;

  IF v_booked >= v_capacity THEN
    RAISE EXCEPTION 'Session capacity reached (% / % seats filled).', v_booked, v_capacity;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_enforce_session_capacity ON session_bookings;

CREATE TRIGGER trg_enforce_session_capacity
BEFORE INSERT ON session_bookings
FOR EACH ROW
EXECUTE FUNCTION fn_enforce_session_capacity();
