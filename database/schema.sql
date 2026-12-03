-- IronPulse Athletics 3NF Schema, Constraints, Indexes, and Capacity Trigger

CREATE TABLE IF NOT EXISTS membership_plans (
  plan_id SERIAL PRIMARY KEY,
  plan_code VARCHAR(32) NOT NULL UNIQUE,
  plan_name VARCHAR(100) NOT NULL,
  monthly_price NUMERIC(10, 2) NOT NULL CHECK (monthly_price > 0),
  duration_days INTEGER NOT NULL CHECK (duration_days > 0),
  access_level VARCHAR(64) NOT NULL,
  class_credits_per_month INTEGER NOT NULL CHECK (class_credits_per_month >= 0),
  guest_passes_per_month INTEGER NOT NULL DEFAULT 0 CHECK (guest_passes_per_month >= 0),
  description TEXT NOT NULL,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS members (
  member_id SERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  phone VARCHAR(40) NOT NULL,
  emergency_contact VARCHAR(160) NOT NULL,
  date_of_birth DATE,
  joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  member_status VARCHAR(24) NOT NULL DEFAULT 'active' CHECK (member_status IN ('active', 'frozen', 'inactive'))
);

CREATE TABLE IF NOT EXISTS subscriptions (
  subscription_id SERIAL PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES members(member_id) ON DELETE CASCADE,
  plan_id INTEGER NOT NULL REFERENCES membership_plans(plan_id) ON DELETE RESTRICT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL CHECK (end_date >= start_date),
  status VARCHAR(24) NOT NULL CHECK (status IN ('active', 'expired', 'cancelled')),
  auto_renew BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS payments (
  payment_id SERIAL PRIMARY KEY,
  subscription_id INTEGER NOT NULL REFERENCES subscriptions(subscription_id) ON DELETE CASCADE,
  member_id INTEGER NOT NULL REFERENCES members(member_id) ON DELETE CASCADE,
  amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
  payment_method VARCHAR(32) NOT NULL CHECK (payment_method IN ('card', 'ach', 'apple_pay', 'desk')),
  payment_status VARCHAR(24) NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('paid', 'refunded', 'pending')),
  receipt_code VARCHAR(40) NOT NULL UNIQUE,
  paid_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS trainers (
  trainer_id SERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  specialty VARCHAR(120) NOT NULL,
  certification VARCHAR(160) NOT NULL,
  years_experience INTEGER NOT NULL CHECK (years_experience >= 0),
  bio TEXT NOT NULL,
  hourly_rate NUMERIC(10, 2) NOT NULL CHECK (hourly_rate > 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS workout_sessions (
  session_id SERIAL PRIMARY KEY,
  trainer_id INTEGER NOT NULL REFERENCES trainers(trainer_id) ON DELETE RESTRICT,
  title VARCHAR(140) NOT NULL,
  category VARCHAR(64) NOT NULL,
  studio_zone VARCHAR(80) NOT NULL,
  session_date DATE NOT NULL,
  start_time VARCHAR(16) NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  max_capacity INTEGER NOT NULL CHECK (max_capacity > 0),
  intensity_level VARCHAR(24) NOT NULL CHECK (intensity_level IN ('Foundation', 'Intermediate', 'High Output'))
);

CREATE TABLE IF NOT EXISTS session_bookings (
  booking_id SERIAL PRIMARY KEY,
  session_id INTEGER NOT NULL REFERENCES workout_sessions(session_id) ON DELETE CASCADE,
  member_id INTEGER NOT NULL REFERENCES members(member_id) ON DELETE CASCADE,
  booking_status VARCHAR(24) NOT NULL DEFAULT 'confirmed' CHECK (booking_status IN ('confirmed', 'cancelled', 'attended')),
  booked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (session_id, member_id)
);

CREATE TABLE IF NOT EXISTS attendance_logs (
  attendance_id SERIAL PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES members(member_id) ON DELETE CASCADE,
  check_in_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  zone_entered VARCHAR(80) NOT NULL,
  check_in_method VARCHAR(32) NOT NULL DEFAULT 'portal_pass' CHECK (check_in_method IN ('portal_pass', 'front_desk', 'nfc_band'))
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_member_status ON subscriptions(member_id, status, end_date);
CREATE INDEX IF NOT EXISTS idx_payments_member_paid ON payments(member_id, paid_at DESC);
CREATE INDEX IF NOT EXISTS idx_sessions_date_trainer ON workout_sessions(session_date, trainer_id);
CREATE INDEX IF NOT EXISTS idx_bookings_session_status ON session_bookings(session_id, booking_status);
CREATE INDEX IF NOT EXISTS idx_attendance_member_time ON attendance_logs(member_id, check_in_time DESC);

CREATE OR REPLACE FUNCTION fn_enforce_session_capacity()
RETURNS TRIGGER AS $$
DECLARE
  v_max_capacity INTEGER;
  v_current_booked INTEGER;
BEGIN
  IF NEW.booking_status <> 'confirmed' THEN
    RETURN NEW;
  END IF;

  SELECT max_capacity INTO v_max_capacity
  FROM workout_sessions
  WHERE session_id = NEW.session_id
  FOR UPDATE;

  IF v_max_capacity IS NULL THEN
    RAISE EXCEPTION 'Workout session % does not exist', NEW.session_id;
  END IF;

  SELECT COUNT(*) INTO v_current_booked
  FROM session_bookings
  WHERE session_id = NEW.session_id
    AND booking_status IN ('confirmed', 'attended');

  IF v_current_booked >= v_max_capacity THEN
    RAISE EXCEPTION 'Session capacity reached (% / %)', v_current_booked, v_max_capacity;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_enforce_session_capacity ON session_bookings;
CREATE TRIGGER trg_enforce_session_capacity
BEFORE INSERT ON session_bookings
FOR EACH ROW
EXECUTE FUNCTION fn_enforce_session_capacity();
