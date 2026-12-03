-- IronPulse Athletics Reference Analytical Queries

-- 1. INNER JOIN: Active members with their current plan and latest payment
SELECT m.member_id, m.full_name, p.plan_name, s.end_date, pay.amount, pay.paid_at
FROM members m
INNER JOIN subscriptions s ON s.member_id = m.member_id AND s.status = 'active'
INNER JOIN membership_plans p ON p.plan_id = s.plan_id
INNER JOIN payments pay ON pay.subscription_id = s.subscription_id
ORDER BY pay.paid_at DESC;

-- 2. LEFT JOIN: All workout sessions with current booked count and remaining spots
SELECT ws.session_id, ws.title, t.full_name AS trainer_name, ws.session_date,
       ws.max_capacity,
       COUNT(sb.booking_id) FILTER (WHERE sb.booking_status IN ('confirmed', 'attended')) AS booked_count,
       ws.max_capacity - COUNT(sb.booking_id) FILTER (WHERE sb.booking_status IN ('confirmed', 'attended')) AS spots_remaining
FROM workout_sessions ws
LEFT JOIN trainers t ON t.trainer_id = ws.trainer_id
LEFT JOIN session_bookings sb ON sb.session_id = ws.session_id
GROUP BY ws.session_id, t.full_name
ORDER BY ws.session_date, ws.start_time;

-- 3. Scalar & Correlated NOT EXISTS Subquery: Active members without upcoming bookings
SELECT m.member_id, m.full_name, m.email,
       (SELECT MAX(al.check_in_time) FROM attendance_logs al WHERE al.member_id = m.member_id) AS last_visit
FROM members m
WHERE m.member_status = 'active'
  AND NOT EXISTS (
    SELECT 1 FROM session_bookings sb
    WHERE sb.member_id = m.member_id AND sb.booking_status = 'confirmed'
  );

-- 4. GROUP BY + HAVING: High-volume plans generating over $1,000 total collected revenue
SELECT p.plan_name, COUNT(pay.payment_id) AS transactions, SUM(pay.amount) AS gross_revenue
FROM membership_plans p
JOIN subscriptions s ON s.plan_id = p.plan_id
JOIN payments pay ON pay.subscription_id = s.subscription_id
WHERE pay.payment_status = 'paid'
GROUP BY p.plan_name
HAVING SUM(pay.amount) > 1000
ORDER BY gross_revenue DESC;

-- 5. Window Function: Rank trainers by utilization rate across scheduled classes
SELECT trainer_name, specialty, scheduled_sessions, total_bookings, total_capacity,
       ROUND((total_bookings::NUMERIC / NULLIF(total_capacity, 0)) * 100, 1) AS utilization_pct,
       RANK() OVER (ORDER BY total_bookings DESC) AS demand_rank
FROM vw_trainer_workload;
