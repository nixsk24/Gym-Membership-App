-- =============================================================================
-- IRONPULSE ATHLETICS — Reference Analytical Queries
-- =============================================================================

-- 1. Active member roster with current plan details (INNER JOIN)
SELECT m.member_id, m.full_name, m.email, p.plan_name, s.start_date, s.end_date
FROM members m
INNER JOIN subscriptions s ON m.member_id = s.member_id
INNER JOIN membership_plans p ON s.plan_id = p.plan_id
WHERE s.status = 'Active'
ORDER BY s.end_date ASC;

-- 2. Monthly revenue ranked by plan using window functions
SELECT
  billing_month,
  plan_name,
  payment_count,
  total_revenue,
  RANK() OVER (PARTITION BY billing_month ORDER BY total_revenue DESC) AS revenue_rank
FROM vw_monthly_revenue_by_plan
ORDER BY billing_month DESC, revenue_rank ASC;

-- 3. Trainers with utilization above 40% (GROUP BY + HAVING)
SELECT
  t.full_name,
  t.specialty,
  COUNT(DISTINCT ws.session_id) AS sessions_scheduled,
  COUNT(sb.booking_id) AS total_bookings
FROM trainers t
LEFT JOIN workout_sessions ws ON t.trainer_id = ws.trainer_id
LEFT JOIN session_bookings sb ON ws.session_id = sb.session_id
GROUP BY t.trainer_id, t.full_name, t.specialty
HAVING COUNT(sb.booking_id) >= 4
ORDER BY total_bookings DESC;

-- 4. Active members who have not yet booked an upcoming class (NOT EXISTS subquery)
SELECT m.member_id, m.full_name, m.email
FROM vw_active_member_profiles m
WHERE NOT EXISTS (
  SELECT 1
  FROM session_bookings sb
  INNER JOIN workout_sessions ws ON sb.session_id = ws.session_id
  WHERE sb.member_id = m.member_id
    AND ws.session_date >= CURRENT_DATE
);
