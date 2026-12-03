-- IronPulse Athletics Reporting Views

CREATE OR REPLACE VIEW vw_active_member_profiles AS
SELECT
  m.member_id,
  m.full_name,
  m.email,
  m.phone,
  m.member_status,
  m.joined_at,
  s.subscription_id,
  s.start_date,
  s.end_date,
  s.status AS subscription_status,
  s.auto_renew,
  p.plan_id,
  p.plan_code,
  p.plan_name,
  p.monthly_price,
  p.access_level
FROM members m
LEFT JOIN LATERAL (
  SELECT sub.*
  FROM subscriptions sub
  WHERE sub.member_id = m.member_id
  ORDER BY (sub.status = 'active') DESC, sub.end_date DESC
  LIMIT 1
) s ON TRUE
LEFT JOIN membership_plans p ON p.plan_id = s.plan_id;

CREATE OR REPLACE VIEW vw_monthly_revenue_by_plan AS
SELECT
  TO_CHAR(pay.paid_at, 'YYYY-MM') AS billing_month,
  p.plan_id,
  p.plan_name,
  COUNT(pay.payment_id) AS payment_count,
  SUM(pay.amount) AS total_revenue
FROM payments pay
JOIN subscriptions s ON s.subscription_id = pay.subscription_id
JOIN membership_plans p ON p.plan_id = s.plan_id
WHERE pay.payment_status = 'paid'
GROUP BY TO_CHAR(pay.paid_at, 'YYYY-MM'), p.plan_id, p.plan_name
ORDER BY billing_month DESC, total_revenue DESC;

CREATE OR REPLACE VIEW vw_trainer_workload AS
SELECT
  t.trainer_id,
  t.full_name AS trainer_name,
  t.specialty,
  COUNT(DISTINCT ws.session_id) AS scheduled_sessions,
  COALESCE(SUM(ws.max_capacity), 0) AS total_capacity,
  COUNT(sb.booking_id) FILTER (WHERE sb.booking_status IN ('confirmed', 'attended')) AS total_bookings
FROM trainers t
LEFT JOIN workout_sessions ws ON ws.trainer_id = t.trainer_id
LEFT JOIN session_bookings sb ON sb.session_id = ws.session_id
GROUP BY t.trainer_id, t.full_name, t.specialty;

CREATE OR REPLACE VIEW vw_expiring_subscriptions AS
SELECT
  s.subscription_id,
  m.member_id,
  m.full_name,
  m.email,
  p.plan_name,
  p.monthly_price,
  s.end_date,
  (s.end_date - CURRENT_DATE) AS days_remaining,
  s.auto_renew
FROM subscriptions s
JOIN members m ON m.member_id = s.member_id
JOIN membership_plans p ON p.plan_id = s.plan_id
WHERE s.status = 'active'
  AND s.end_date <= CURRENT_DATE + INTERVAL '14 days'
ORDER BY s.end_date ASC;
