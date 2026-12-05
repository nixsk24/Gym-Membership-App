-- =============================================================================
-- IRONPULSE ATHLETICS — Reporting & Analytics Views
-- =============================================================================

CREATE OR REPLACE VIEW vw_active_member_profiles AS
SELECT
  m.member_id,
  m.full_name,
  m.email,
  m.phone,
  m.join_date,
  s.subscription_id,
  p.plan_id,
  p.plan_name,
  p.price,
  s.start_date,
  s.end_date,
  s.status
FROM members m
INNER JOIN subscriptions s ON m.member_id = s.member_id
INNER JOIN membership_plans p ON s.plan_id = p.plan_id
WHERE s.status = 'Active';

CREATE OR REPLACE VIEW vw_monthly_revenue_by_plan AS
SELECT
  TO_CHAR(DATE_TRUNC('month', pay.payment_date), 'YYYY-MM') AS billing_month,
  p.plan_id,
  p.plan_name,
  COUNT(pay.payment_id)::INTEGER AS payment_count,
  SUM(pay.amount)::NUMERIC(12, 2) AS total_revenue
FROM payments pay
INNER JOIN subscriptions s ON pay.subscription_id = s.subscription_id
INNER JOIN membership_plans p ON s.plan_id = p.plan_id
GROUP BY DATE_TRUNC('month', pay.payment_date), p.plan_id, p.plan_name;

CREATE OR REPLACE VIEW vw_trainer_workload AS
WITH session_stats AS (
  SELECT
    ws.trainer_id,
    COUNT(ws.session_id)::INTEGER AS total_sessions,
    COALESCE(SUM(ws.max_capacity), 0)::INTEGER AS total_capacity_seats
  FROM workout_sessions ws
  GROUP BY ws.trainer_id
),
booking_stats AS (
  SELECT
    ws.trainer_id,
    COUNT(sb.booking_id)::INTEGER AS total_bookings
  FROM workout_sessions ws
  LEFT JOIN session_bookings sb ON ws.session_id = sb.session_id
  GROUP BY ws.trainer_id
)
SELECT
  t.trainer_id,
  t.full_name AS trainer_name,
  t.specialty,
  t.hourly_rate,
  COALESCE(ss.total_sessions, 0)::INTEGER AS total_sessions,
  COALESCE(bs.total_bookings, 0)::INTEGER AS total_bookings,
  COALESCE(ss.total_capacity_seats, 0)::INTEGER AS total_capacity_seats,
  CASE
    WHEN COALESCE(ss.total_capacity_seats, 0) = 0 THEN 0::NUMERIC(5, 1)
    ELSE ROUND((COALESCE(bs.total_bookings, 0)::NUMERIC / ss.total_capacity_seats::NUMERIC) * 100, 1)
  END AS utilization_pct
FROM trainers t
LEFT JOIN session_stats ss ON t.trainer_id = ss.trainer_id
LEFT JOIN booking_stats bs ON t.trainer_id = bs.trainer_id;

CREATE OR REPLACE VIEW vw_expiring_subscriptions AS
SELECT
  s.subscription_id,
  m.member_id,
  m.full_name,
  m.email,
  m.phone,
  p.plan_name,
  p.price AS renewal_price,
  s.end_date,
  (s.end_date - CURRENT_DATE)::INTEGER AS days_remaining
FROM subscriptions s
INNER JOIN members m ON s.member_id = m.member_id
INNER JOIN membership_plans p ON s.plan_id = p.plan_id
WHERE s.status = 'Active'
  AND s.end_date >= CURRENT_DATE
  AND s.end_date <= (CURRENT_DATE + INTERVAL '7 days');
