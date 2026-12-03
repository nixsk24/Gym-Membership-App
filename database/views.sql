-- ============================================================================
-- IRONPULSE ATHLETICS — PostgreSQL Reporting Views
-- Powering Staff / Admin Overview, Revenue, Trainer Load & Renewal Insights
-- ============================================================================

-- 1. Active Member Profiles (latest active/pending subscription + plan details)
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
  p.price AS plan_price,
  p.duration_days,
  s.start_date,
  s.end_date,
  (s.end_date - CURRENT_DATE) AS days_remaining,
  s.status AS subscription_status,
  (
    SELECT MAX(a.check_in_time)
    FROM attendance_logs a
    WHERE a.member_id = m.member_id
  ) AS last_check_in
FROM members m
INNER JOIN subscriptions s
  ON s.member_id = m.member_id
INNER JOIN membership_plans p
  ON p.plan_id = s.plan_id
WHERE s.status = 'Active';

-- 2. Monthly Revenue by Membership Plan
CREATE OR REPLACE VIEW vw_monthly_revenue_by_plan AS
SELECT
  TO_CHAR(DATE_TRUNC('month', pay.payment_date), 'YYYY-MM') AS billing_month,
  p.plan_id,
  p.plan_name,
  COUNT(pay.payment_id)::INTEGER AS payment_count,
  ROUND(SUM(pay.amount), 2) AS total_revenue,
  ROUND(AVG(pay.amount), 2) AS average_payment
FROM payments pay
INNER JOIN subscriptions s
  ON pay.subscription_id = s.subscription_id
INNER JOIN membership_plans p
  ON s.plan_id = p.plan_id
GROUP BY DATE_TRUNC('month', pay.payment_date), p.plan_id, p.plan_name;

-- 3. Trainer Workload & Session Booking Utilization
CREATE OR REPLACE VIEW vw_trainer_workload AS
SELECT
  t.trainer_id,
  t.full_name AS trainer_name,
  t.specialty,
  t.hourly_rate,
  COUNT(DISTINCT ws.session_id)::INTEGER AS total_sessions,
  COUNT(sb.booking_id)::INTEGER AS total_bookings,
  COALESCE(SUM(ws.max_capacity), 0)::INTEGER AS total_capacity_seats,
  CASE
    WHEN COALESCE(SUM(ws.max_capacity), 0) = 0 THEN 0
    ELSE ROUND((COUNT(sb.booking_id)::NUMERIC / SUM(ws.max_capacity)::NUMERIC) * 100, 1)
  END AS utilization_pct
FROM trainers t
LEFT JOIN workout_sessions ws
  ON t.trainer_id = ws.trainer_id
LEFT JOIN session_bookings sb
  ON ws.session_id = sb.session_id
GROUP BY t.trainer_id, t.full_name, t.specialty, t.hourly_rate;

-- 4. Subscriptions Expiring Within 7 Days
CREATE OR REPLACE VIEW vw_expiring_subscriptions AS
SELECT
  s.subscription_id,
  m.member_id,
  m.full_name,
  m.email,
  m.phone,
  p.plan_name,
  p.price AS renewal_price,
  s.start_date,
  s.end_date,
  (s.end_date - CURRENT_DATE)::INTEGER AS days_remaining
FROM subscriptions s
INNER JOIN members m
  ON s.member_id = m.member_id
INNER JOIN membership_plans p
  ON s.plan_id = p.plan_id
WHERE s.status = 'Active'
  AND s.end_date >= CURRENT_DATE
  AND s.end_date <= (CURRENT_DATE + INTERVAL '7 days');
