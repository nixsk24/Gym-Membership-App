export interface SqlPreset {
  id: string;
  title: string;
  category: 'Joins' | 'Subqueries' | 'Aggregation & HAVING' | 'Views' | 'Indexes & Plans';
  concept: string;
  description: string;
  sql: string;
}

export const SQL_PRESETS: SqlPreset[] = [
  {
    id: 'inner-join-active',
    title: 'Active Subscriptions & Trainer Assignment',
    category: 'Joins',
    concept: 'INNER JOIN + LEFT JOIN (Multi-Table 3NF Reconstruction)',
    description: 'Reconstructs normalized member, plan, subscription, and optional trainer data without storing redundant fees.',
    sql: `SELECT
  m.member_id,
  m.full_name AS member_name,
  p.plan_name,
  p.monthly_fee,
  s.start_date,
  s.end_date,
  COALESCE(t.full_name, 'Self-Guided') AS trainer_name
FROM subscriptions s
INNER JOIN members m ON s.member_id = m.member_id
INNER JOIN membership_plans p ON s.plan_id = p.plan_id
LEFT JOIN trainers t ON s.assigned_trainer_id = t.trainer_id
WHERE s.status = 'Active'
ORDER BY s.end_date ASC;`,
  },
  {
    id: 'left-join-trainer-load',
    title: 'All Trainers & Session Utilization',
    category: 'Joins',
    concept: 'LEFT JOIN + Conditional Aggregation',
    description: 'Lists every trainer (even those on leave with zero active bookings) alongside client count and completed sessions.',
    sql: `SELECT
  t.trainer_id,
  t.full_name,
  t.specialization,
  t.status,
  COUNT(DISTINCT CASE WHEN s.status = 'Active' THEN s.subscription_id END) AS active_clients,
  COUNT(DISTINCT CASE WHEN ws.session_status = 'Completed' THEN ws.session_id END) AS completed_pt,
  COUNT(DISTINCT CASE WHEN ws.session_status = 'Scheduled' THEN ws.session_id END) AS upcoming_pt
FROM trainers t
LEFT JOIN subscriptions s ON t.trainer_id = s.assigned_trainer_id
LEFT JOIN workout_sessions ws ON t.trainer_id = ws.trainer_id
GROUP BY t.trainer_id, t.full_name, t.specialization, t.status
ORDER BY active_clients DESC, t.full_name ASC;`,
  },
  {
    id: 'subquery-above-avg',
    title: 'Members Paying Above Average Plan Fee',
    category: 'Subqueries',
    concept: 'Scalar Subquery in WHERE Clause',
    description: 'Finds active members whose plan monthly fee exceeds the average fee across all active subscriptions.',
    sql: `SELECT
  m.full_name AS member_name,
  p.plan_name,
  p.monthly_fee,
  ROUND((SELECT AVG(p2.monthly_fee)
         FROM subscriptions s2
         INNER JOIN membership_plans p2 ON s2.plan_id = p2.plan_id
         WHERE s2.status = 'Active'), 2) AS avg_active_fee
FROM subscriptions s
INNER JOIN members m ON s.member_id = m.member_id
INNER JOIN membership_plans p ON s.plan_id = p.plan_id
WHERE s.status = 'Active'
  AND p.monthly_fee > (
    SELECT AVG(p3.monthly_fee)
    FROM subscriptions s3
    INNER JOIN membership_plans p3 ON s3.plan_id = p3.plan_id
    WHERE s3.status = 'Active'
  )
ORDER BY p.monthly_fee DESC, m.full_name ASC;`,
  },
  {
    id: 'subquery-not-exists-churn',
    title: 'Active Members With No Check-In in 14+ Days',
    category: 'Subqueries',
    concept: 'Correlated Subquery with NOT EXISTS',
    description: 'Identifies active members who have zero check-ins recorded on or after 2026-11-18 (14+ days prior to 2026-12-02).',
    sql: `SELECT
  m.member_id,
  m.full_name,
  m.email,
  p.plan_name,
  s.end_date,
  (SELECT MAX(substr(a2.check_in_at, 1, 10))
   FROM attendance_logs a2
   WHERE a2.member_id = m.member_id) AS last_visit_date
FROM members m
INNER JOIN subscriptions s ON m.member_id = s.member_id AND s.status = 'Active'
INNER JOIN membership_plans p ON s.plan_id = p.plan_id
WHERE NOT EXISTS (
  SELECT 1
  FROM attendance_logs a
  WHERE a.member_id = m.member_id
    AND substr(a.check_in_at, 1, 10) >= date('2026-12-02', '-14 days')
)
ORDER BY last_visit_date ASC;`,
  },
  {
    id: 'subquery-in-loyal-payers',
    title: 'Multi-Cycle Repeat Payers (IN Subquery)',
    category: 'Subqueries',
    concept: 'IN Subquery + Correlated Total',
    description: 'Filters members whose subscriptions have at least 3 completed payments settled across billing cycles.',
    sql: `SELECT
  m.member_id,
  m.full_name,
  m.joined_date,
  COUNT(pay.payment_id) AS settled_invoices,
  ROUND(SUM(pay.amount_paid), 2) AS lifetime_paid
FROM members m
INNER JOIN subscriptions s ON m.member_id = s.member_id
INNER JOIN payments pay ON s.subscription_id = pay.subscription_id
WHERE pay.payment_status = 'Completed'
  AND m.member_id IN (
    SELECT s2.member_id
    FROM subscriptions s2
    INNER JOIN payments p2 ON s2.subscription_id = p2.subscription_id
    WHERE p2.payment_status = 'Completed'
    GROUP BY s2.member_id
    HAVING COUNT(p2.payment_id) >= 3
  )
GROUP BY m.member_id, m.full_name, m.joined_date
ORDER BY lifetime_paid DESC;`,
  },
  {
    id: 'having-high-revenue-plans',
    title: 'Plans Exceeding $600 Settled Revenue',
    category: 'Aggregation & HAVING',
    concept: 'GROUP BY + HAVING + Aggregate Functions',
    description: 'Aggregates settled invoices per plan and uses HAVING to isolate plans above $600 cumulative revenue.',
    sql: `SELECT
  p.plan_name,
  p.tier_level,
  COUNT(pay.payment_id) AS total_invoices,
  ROUND(SUM(pay.amount_paid), 2) AS total_revenue,
  ROUND(AVG(pay.amount_paid), 2) AS avg_payment,
  MIN(pay.amount_paid) AS min_payment,
  MAX(pay.amount_paid) AS max_payment
FROM membership_plans p
INNER JOIN subscriptions s ON p.plan_id = s.plan_id
INNER JOIN payments pay ON s.subscription_id = pay.subscription_id
WHERE pay.payment_status = 'Completed'
GROUP BY p.plan_id, p.plan_name, p.tier_level
HAVING SUM(pay.amount_paid) > 600
ORDER BY total_revenue DESC;`,
  },
  {
    id: 'peak-checkin-hours',
    title: 'Peak Facility Check-In Hours',
    category: 'Aggregation & HAVING',
    concept: 'Temporal Extraction + GROUP BY + HAVING',
    description: 'Groups attendance logs by check-in hour to highlight peak gym rush windows (>= 3 visits).',
    sql: `SELECT
  strftime('%H:00', check_in_at) AS hour_slot,
  COUNT(*) AS total_checkins,
  COUNT(DISTINCT member_id) AS unique_members,
  SUM(CASE WHEN zone_accessed = 'Free Weights' THEN 1 ELSE 0 END) AS free_weights_visits,
  SUM(CASE WHEN zone_accessed = 'Cardio' THEN 1 ELSE 0 END) AS cardio_visits
FROM attendance_logs
GROUP BY strftime('%H', check_in_at)
HAVING COUNT(*) >= 3
ORDER BY total_checkins DESC, hour_slot ASC;`,
  },
  {
    id: 'view-monthly-revenue',
    title: 'View: Monthly Revenue by Plan',
    category: 'Views',
    concept: 'SQL VIEW Query (v_monthly_revenue_by_plan)',
    description: 'Queries the pre-compiled v_monthly_revenue_by_plan view to display monthly recurring collections.',
    sql: `SELECT
  billing_month,
  plan_name,
  tier_level,
  payment_count,
  total_revenue,
  avg_ticket
FROM v_monthly_revenue_by_plan
ORDER BY billing_month DESC, total_revenue DESC;`,
  },
  {
    id: 'view-churn-risk',
    title: 'View: Churn & Renewal Risk Watchlist',
    category: 'Views',
    concept: 'SQL VIEW Query (v_churn_risk_members)',
    description: 'Queries v_churn_risk_members combining expiry proximity and attendance inactivity signals.',
    sql: `SELECT
  member_id,
  member_name,
  plan_name,
  end_date,
  days_until_expiry,
  last_visit_date,
  days_since_last_visit,
  risk_reason
FROM v_churn_risk_members
ORDER BY days_until_expiry ASC, days_since_last_visit DESC;`,
  },
  {
    id: 'explain-index-usage',
    title: 'Index Proof: Attendance Query Plan',
    category: 'Indexes & Plans',
    concept: 'EXPLAIN QUERY PLAN (Composite Index Verification)',
    description: 'Demonstrates SQLite optimizer using idx_attendance_member_checkin instead of a full table scan.',
    sql: `EXPLAIN QUERY PLAN
SELECT attendance_id, check_in_at, zone_accessed
FROM attendance_logs
WHERE member_id = 1
  AND check_in_at >= '2026-11-01'
ORDER BY check_in_at DESC;`,
  },
];
