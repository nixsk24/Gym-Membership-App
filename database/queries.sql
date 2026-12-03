-- ============================================================================
-- IRONPULSE ATHLETICS — Reference Analytical SQL Queries (Academic Viva Pack)
-- Demonstrates INNER JOIN, LEFT JOIN, Scalar/Correlated Subqueries,
-- GROUP BY + HAVING, and SQL Window Functions against the 3NF schema.
-- ============================================================================

-- 1. INNER JOIN: Active Subscriptions with Member & Plan Catalog Details
SELECT
  m.member_id,
  m.full_name,
  m.email,
  p.plan_name,
  p.price,
  s.start_date,
  s.end_date,
  (s.end_date - CURRENT_DATE) AS days_remaining
FROM subscriptions s
INNER JOIN members m ON s.member_id = m.member_id
INNER JOIN membership_plans p ON s.plan_id = p.plan_id
WHERE s.status = 'Active'
ORDER BY s.end_date ASC;

-- 2. LEFT JOIN: All Trainers & Session Enrollment Counts (including 0-booking classes)
SELECT
  t.trainer_id,
  t.full_name AS trainer_name,
  t.specialty,
  COUNT(DISTINCT ws.session_id) AS scheduled_classes,
  COUNT(sb.booking_id) AS enrolled_athletes
FROM trainers t
LEFT JOIN workout_sessions ws ON t.trainer_id = ws.trainer_id
LEFT JOIN session_bookings sb ON ws.session_id = sb.session_id
GROUP BY t.trainer_id, t.full_name, t.specialty
ORDER BY enrolled_athletes DESC, t.full_name ASC;

-- 3. Scalar Subquery: Active Members Paying Above Average Plan Price
SELECT
  m.member_id,
  m.full_name,
  p.plan_name,
  p.price,
  ROUND((
    SELECT AVG(p2.price)
    FROM subscriptions s2
    INNER JOIN membership_plans p2 ON s2.plan_id = p2.plan_id
    WHERE s2.status = 'Active'
  ), 2) AS avg_active_plan_price
FROM subscriptions s
INNER JOIN members m ON s.member_id = m.member_id
INNER JOIN membership_plans p ON s.plan_id = p.plan_id
WHERE s.status = 'Active'
  AND p.price > (
    SELECT AVG(p3.price)
    FROM subscriptions s3
    INNER JOIN membership_plans p3 ON s3.plan_id = p3.plan_id
    WHERE s3.status = 'Active'
  )
ORDER BY p.price DESC;

-- 4. Correlated Subquery (NOT EXISTS): Active Members With No Check-In in Past 14 Days
SELECT
  m.member_id,
  m.full_name,
  m.email,
  p.plan_name,
  s.end_date,
  (
    SELECT MAX(a2.check_in_time)::DATE
    FROM attendance_logs a2
    WHERE a2.member_id = m.member_id
  ) AS last_visit_date
FROM members m
INNER JOIN subscriptions s ON m.member_id = s.member_id AND s.status = 'Active'
INNER JOIN membership_plans p ON s.plan_id = p.plan_id
WHERE NOT EXISTS (
  SELECT 1
  FROM attendance_logs a
  WHERE a.member_id = m.member_id
    AND a.check_in_time >= (CURRENT_DATE - INTERVAL '14 days')
)
ORDER BY last_visit_date ASC NULLS FIRST;

-- 5. GROUP BY + HAVING: Membership Plans Exceeding $1,000 Cumulative Revenue
SELECT
  p.plan_name,
  COUNT(pay.payment_id) AS total_transactions,
  ROUND(SUM(pay.amount), 2) AS cumulative_revenue,
  ROUND(AVG(pay.amount), 2) AS avg_ticket
FROM membership_plans p
INNER JOIN subscriptions s ON p.plan_id = s.plan_id
INNER JOIN payments pay ON s.subscription_id = pay.subscription_id
GROUP BY p.plan_id, p.plan_name
HAVING SUM(pay.amount) > 1000
ORDER BY cumulative_revenue DESC;

-- 6. Window Function: Monthly Revenue Ranking & Running Total per Plan
SELECT
  billing_month,
  plan_name,
  total_revenue,
  RANK() OVER (PARTITION BY billing_month ORDER BY total_revenue DESC) AS monthly_plan_rank,
  SUM(total_revenue) OVER (PARTITION BY plan_name ORDER BY billing_month) AS running_plan_revenue
FROM vw_monthly_revenue_by_plan
ORDER BY billing_month DESC, monthly_plan_rank ASC;
