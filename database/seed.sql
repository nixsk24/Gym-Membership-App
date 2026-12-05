-- =============================================================================
-- IRONPULSE ATHLETICS — Seed Data (INR Pricing & Seeded Accounts)
-- 4 plans, 5 trainers, 18 members, subscriptions, INR payments, 10 upcoming
-- sessions, bookings, attendance logs, 1 member account & 1 staff account
-- =============================================================================

INSERT INTO membership_plans (plan_name, duration_days, price, personal_training_sessions, description)
VALUES
  ('Open Floor', 30, 1999.00, 0, 'Full daily access to calibrated strength racks, Olympic platforms, turf lanes, and locker amenities from 05:00 to 23:00.'),
  ('Performance Club', 30, 3499.00, 2, 'Unlimited small-group conditioning classes, full strength floor access, contrast recovery suite, and 2 monthly 1-on-1 coaching sessions.'),
  ('Quarterly Athlete', 90, 8999.00, 6, '90-day structured strength block with 6 private coaching sessions, full class roster, and unlimited sauna and cold plunge access.'),
  ('Founders Annual', 365, 29999.00, 24, 'Year-round priority booking, 24 personal training sessions, dedicated locker storage, quarterly DEXA & movement assessments, and guest passes.')
ON CONFLICT (plan_name) DO NOTHING;

INSERT INTO trainers (full_name, specialty, email, hourly_rate)
VALUES
  ('Marcus Vance', 'Olympic Weightlifting & Strength', 'marcus.vance@ironpulse.club', 1800.00),
  ('Elena Rostova', 'Metabolic Conditioning & Hyrox', 'elena.rostova@ironpulse.club', 1500.00),
  ('Devon Brooks', 'Powerlifting & Biomechanics', 'devon.brooks@ironpulse.club', 1650.00),
  ('Sora Takahashi', 'Mobility, Kettlebells & Recovery', 'sora.takahashi@ironpulse.club', 1400.00),
  ('Camille Laurent', 'Athletic Speed & Turf Sprints', 'camille.laurent@ironpulse.club', 1600.00)
ON CONFLICT (email) DO NOTHING;

INSERT INTO members (full_name, email, phone, date_of_birth, join_date, emergency_contact)
VALUES
  ('Maya Lin', 'maya.lin@example.com', '+91 98201 44142', '1993-04-18', CURRENT_DATE - INTERVAL '180 days', 'David Lin (+91 98201 44199)'),
  ('Jordan Alvarez', 'jordan.alvarez@example.com', '+91 98201 44188', '1989-11-02', CURRENT_DATE - INTERVAL '150 days', 'Sofia Alvarez (+91 98201 44174)'),
  ('Claire Bennett', 'claire.bennett@example.com', '+91 98201 44131', '1995-07-24', CURRENT_DATE - INTERVAL '120 days', 'Owen Bennett (+91 98201 44122)'),
  ('Liam O''Connor', 'liam.oconnor@example.com', '+91 98201 44165', '1991-02-09', CURRENT_DATE - INTERVAL '95 days', 'Nora O''Connor (+91 98201 44160)'),
  ('Priya Patel', 'priya.patel@example.com', '+91 98450 21194', '1994-09-12', CURRENT_DATE - INTERVAL '85 days', 'Rohan Patel (+91 98450 21190)'),
  ('Noah Kim', 'noah.kim@example.com', '+91 98450 21117', '1988-06-30', CURRENT_DATE - INTERVAL '140 days', 'Grace Kim (+91 98450 21112)'),
  ('Hannah Brooks', 'hannah.brooks@example.com', '+91 98450 21173', '1996-01-15', CURRENT_DATE - INTERVAL '60 days', 'Miles Brooks (+91 98450 21170)'),
  ('Mateo Silva', 'mateo.silva@example.com', '+91 98450 21155', '1992-08-21', CURRENT_DATE - INTERVAL '110 days', 'Lucia Silva (+91 98450 21151)'),
  ('Chloe Park', 'chloe.park@example.com', '+91 98801 33129', '1997-03-04', CURRENT_DATE - INTERVAL '45 days', 'Min Park (+91 98801 33120)'),
  ('Ethan Wright', 'ethan.wright@example.com', '+91 98801 33148', '1986-12-19', CURRENT_DATE - INTERVAL '200 days', 'Lauren Wright (+91 98801 33140)'),
  ('Zoe Morales', 'zoe.morales@example.com', '+91 98801 33182', '1993-10-08', CURRENT_DATE - INTERVAL '30 days', 'Carlos Morales (+91 98801 33180)'),
  ('Daniel Foster', 'daniel.foster@example.com', '+91 98801 33106', '1990-05-27', CURRENT_DATE - INTERVAL '165 days', 'Rachel Foster (+91 98801 33102)'),
  ('Amara Okafor', 'amara.okafor@example.com', '+91 99001 55191', '1994-02-14', CURRENT_DATE - INTERVAL '75 days', 'Chidi Okafor (+91 99001 55198)'),
  ('Lucas Meyer', 'lucas.meyer@example.com', '+91 99001 55137', '1987-09-05', CURRENT_DATE - INTERVAL '130 days', 'Eva Meyer (+91 99001 55134)'),
  ('Sienna Grant', 'sienna.grant@example.com', '+91 99001 55161', '1998-06-11', CURRENT_DATE - INTERVAL '26 days', 'Blake Grant (+91 99001 55169)'),
  ('Caleb Ross', 'caleb.ross@example.com', '+91 99001 55144', '1991-11-29', CURRENT_DATE - INTERVAL '90 days', 'Tessa Ross (+91 99001 55149)'),
  ('Nadia Haddad', 'nadia.haddad@example.com', '+91 99450 66177', '1995-04-03', CURRENT_DATE - INTERVAL '50 days', 'Samir Haddad (+91 99450 66179)'),
  ('Owen Mercer', 'owen.mercer@example.com', '+91 99450 66113', '1985-07-17', CURRENT_DATE - INTERVAL '220 days', 'Kate Mercer (+91 99450 66118)')
ON CONFLICT (email) DO NOTHING;

-- Subscriptions (Active, Expiring within 7 days, and Historical Expired)
INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status)
SELECT m.member_id, p.plan_id, (CURRENT_DATE - INTERVAL '25 days')::DATE, (CURRENT_DATE + INTERVAL '5 days')::DATE, 'Active'
FROM members m, membership_plans p WHERE m.email = 'maya.lin@example.com' AND p.plan_name = 'Performance Club';

INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status)
SELECT m.member_id, p.plan_id, (CURRENT_DATE - INTERVAL '60 days')::DATE, (CURRENT_DATE + INTERVAL '30 days')::DATE, 'Active'
FROM members m, membership_plans p WHERE m.email = 'jordan.alvarez@example.com' AND p.plan_name = 'Quarterly Athlete';

INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status)
SELECT m.member_id, p.plan_id, (CURRENT_DATE - INTERVAL '120 days')::DATE, (CURRENT_DATE + INTERVAL '245 days')::DATE, 'Active'
FROM members m, membership_plans p WHERE m.email = 'claire.bennett@example.com' AND p.plan_name = 'Founders Annual';

INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status)
SELECT m.member_id, p.plan_id, (CURRENT_DATE - INTERVAL '27 days')::DATE, (CURRENT_DATE + INTERVAL '3 days')::DATE, 'Active'
FROM members m, membership_plans p WHERE m.email = 'liam.oconnor@example.com' AND p.plan_name = 'Open Floor';

INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status)
SELECT m.member_id, p.plan_id, (CURRENT_DATE - INTERVAL '15 days')::DATE, (CURRENT_DATE + INTERVAL '15 days')::DATE, 'Active'
FROM members m, membership_plans p WHERE m.email = 'priya.patel@example.com' AND p.plan_name = 'Performance Club';

INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status)
SELECT m.member_id, p.plan_id, (CURRENT_DATE - INTERVAL '88 days')::DATE, (CURRENT_DATE + INTERVAL '2 days')::DATE, 'Active'
FROM members m, membership_plans p WHERE m.email = 'noah.kim@example.com' AND p.plan_name = 'Quarterly Athlete';

INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status)
SELECT m.member_id, p.plan_id, (CURRENT_DATE - INTERVAL '12 days')::DATE, (CURRENT_DATE + INTERVAL '18 days')::DATE, 'Active'
FROM members m, membership_plans p WHERE m.email = 'hannah.brooks@example.com' AND p.plan_name = 'Performance Club';

INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status)
SELECT m.member_id, p.plan_id, (CURRENT_DATE - INTERVAL '10 days')::DATE, (CURRENT_DATE + INTERVAL '20 days')::DATE, 'Active'
FROM members m, membership_plans p WHERE m.email = 'mateo.silva@example.com' AND p.plan_name = 'Open Floor';

INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status)
SELECT m.member_id, p.plan_id, (CURRENT_DATE - INTERVAL '14 days')::DATE, (CURRENT_DATE + INTERVAL '16 days')::DATE, 'Active'
FROM members m, membership_plans p WHERE m.email = 'chloe.park@example.com' AND p.plan_name = 'Performance Club';

INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status)
SELECT m.member_id, p.plan_id, (CURRENT_DATE - INTERVAL '200 days')::DATE, (CURRENT_DATE + INTERVAL '165 days')::DATE, 'Active'
FROM members m, membership_plans p WHERE m.email = 'ethan.wright@example.com' AND p.plan_name = 'Founders Annual';

INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status)
SELECT m.member_id, p.plan_id, (CURRENT_DATE - INTERVAL '24 days')::DATE, (CURRENT_DATE + INTERVAL '6 days')::DATE, 'Active'
FROM members m, membership_plans p WHERE m.email = 'zoe.morales@example.com' AND p.plan_name = 'Performance Club';

INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status)
SELECT m.member_id, p.plan_id, (CURRENT_DATE - INTERVAL '40 days')::DATE, (CURRENT_DATE + INTERVAL '50 days')::DATE, 'Active'
FROM members m, membership_plans p WHERE m.email = 'daniel.foster@example.com' AND p.plan_name = 'Quarterly Athlete';

INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status)
SELECT m.member_id, p.plan_id, (CURRENT_DATE - INTERVAL '8 days')::DATE, (CURRENT_DATE + INTERVAL '22 days')::DATE, 'Active'
FROM members m, membership_plans p WHERE m.email = 'amara.okafor@example.com' AND p.plan_name = 'Performance Club';

INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status)
SELECT m.member_id, p.plan_id, (CURRENT_DATE - INTERVAL '5 days')::DATE, (CURRENT_DATE + INTERVAL '25 days')::DATE, 'Active'
FROM members m, membership_plans p WHERE m.email = 'lucas.meyer@example.com' AND p.plan_name = 'Open Floor';

INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status)
SELECT m.member_id, p.plan_id, (CURRENT_DATE - INTERVAL '26 days')::DATE, (CURRENT_DATE + INTERVAL '4 days')::DATE, 'Active'
FROM members m, membership_plans p WHERE m.email = 'sienna.grant@example.com' AND p.plan_name = 'Performance Club';

INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status)
SELECT m.member_id, p.plan_id, (CURRENT_DATE - INTERVAL '65 days')::DATE, (CURRENT_DATE - INTERVAL '35 days')::DATE, 'Expired'
FROM members m, membership_plans p WHERE m.email = 'caleb.ross@example.com' AND p.plan_name = 'Open Floor';

INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status)
SELECT m.member_id, p.plan_id, (CURRENT_DATE - INTERVAL '50 days')::DATE, (CURRENT_DATE - INTERVAL '20 days')::DATE, 'Expired'
FROM members m, membership_plans p WHERE m.email = 'nadia.haddad@example.com' AND p.plan_name = 'Performance Club';

INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status)
SELECT m.member_id, p.plan_id, (CURRENT_DATE - INTERVAL '30 days')::DATE, (CURRENT_DATE + INTERVAL '60 days')::DATE, 'Active'
FROM members m, membership_plans p WHERE m.email = 'owen.mercer@example.com' AND p.plan_name = 'Quarterly Athlete';

-- Payments (spread across recent months for meaningful monthly INR revenue trend)
INSERT INTO payments (subscription_id, amount, payment_method, payment_date, transaction_ref)
SELECT s.subscription_id, p.price,
  CASE (s.subscription_id % 4)
    WHEN 0 THEN 'UPI'
    WHEN 1 THEN 'Card'
    WHEN 2 THEN 'NetBanking'
    ELSE 'Cash'
  END,
  (s.start_date::TIMESTAMP + INTERVAL '9 hours'),
  'TXN-SEED-' || LPAD(s.subscription_id::TEXT, 5, '0')
FROM subscriptions s
INNER JOIN membership_plans p ON s.plan_id = p.plan_id
ON CONFLICT (transaction_ref) DO NOTHING;

-- Prior-month renewal payments so the monthly chart shows multi-month history
INSERT INTO payments (subscription_id, amount, payment_method, payment_date, transaction_ref)
SELECT s.subscription_id, p.price, 'UPI',
  (DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '2 months' + ((s.subscription_id % 20) * INTERVAL '1 day') + INTERVAL '10 hours'),
  'TXN-HIST2-' || LPAD(s.subscription_id::TEXT, 5, '0')
FROM subscriptions s
INNER JOIN membership_plans p ON s.plan_id = p.plan_id
WHERE s.subscription_id <= 10
ON CONFLICT (transaction_ref) DO NOTHING;

INSERT INTO payments (subscription_id, amount, payment_method, payment_date, transaction_ref)
SELECT s.subscription_id, p.price, 'NetBanking',
  (DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '1 month' + ((s.subscription_id % 22) * INTERVAL '1 day') + INTERVAL '11 hours'),
  'TXN-HIST1-' || LPAD(s.subscription_id::TEXT, 5, '0')
FROM subscriptions s
INNER JOIN membership_plans p ON s.plan_id = p.plan_id
WHERE s.subscription_id <= 13
ON CONFLICT (transaction_ref) DO NOTHING;

-- Current month payments to guarantee non-zero current-month revenue
INSERT INTO payments (subscription_id, amount, payment_method, payment_date, transaction_ref)
SELECT s.subscription_id, p.price, 'UPI',
  (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 day' + ((s.subscription_id % 3) * INTERVAL '2 hours')),
  'TXN-CURR-' || LPAD(s.subscription_id::TEXT, 5, '0')
FROM subscriptions s
INNER JOIN membership_plans p ON s.plan_id = p.plan_id
WHERE s.status = 'Active' AND s.subscription_id <= 6
ON CONFLICT (transaction_ref) DO NOTHING;

-- Upcoming Workout Sessions (10 upcoming classes relative to CURRENT_DATE)
INSERT INTO workout_sessions (trainer_id, title, session_date, start_time, end_time, max_capacity)
SELECT t.trainer_id, 'Olympic Barbell Foundations', CURRENT_DATE, '07:00', '08:00', 8
FROM trainers t WHERE t.email = 'marcus.vance@ironpulse.club';

INSERT INTO workout_sessions (trainer_id, title, session_date, start_time, end_time, max_capacity)
SELECT t.trainer_id, 'MetCon 45: Erg & Turf Intervals', CURRENT_DATE, '08:30', '09:15', 10
FROM trainers t WHERE t.email = 'elena.rostova@ironpulse.club';

INSERT INTO workout_sessions (trainer_id, title, session_date, start_time, end_time, max_capacity)
SELECT t.trainer_id, 'Lower Body Strength & Force Lab', CURRENT_DATE, '17:30', '18:30', 6
FROM trainers t WHERE t.email = 'devon.brooks@ironpulse.club';

INSERT INTO workout_sessions (trainer_id, title, session_date, start_time, end_time, max_capacity)
SELECT t.trainer_id, 'Kettlebell Conditioning & Core', CURRENT_DATE + INTERVAL '1 day', '07:30', '08:30', 10
FROM trainers t WHERE t.email = 'sora.takahashi@ironpulse.club';

INSERT INTO workout_sessions (trainer_id, title, session_date, start_time, end_time, max_capacity)
SELECT t.trainer_id, 'Sled Power & Turf Acceleration', CURRENT_DATE + INTERVAL '1 day', '12:00', '12:45', 8
FROM trainers t WHERE t.email = 'camille.laurent@ironpulse.club';

INSERT INTO workout_sessions (trainer_id, title, session_date, start_time, end_time, max_capacity)
SELECT t.trainer_id, 'Snatch & Clean Technical Clinic', CURRENT_DATE + INTERVAL '1 day', '18:00', '19:00', 6
FROM trainers t WHERE t.email = 'marcus.vance@ironpulse.club';

INSERT INTO workout_sessions (trainer_id, title, session_date, start_time, end_time, max_capacity)
SELECT t.trainer_id, 'Hyrox Engine Builder', CURRENT_DATE + INTERVAL '2 days', '06:30', '07:30', 12
FROM trainers t WHERE t.email = 'elena.rostova@ironpulse.club';

INSERT INTO workout_sessions (trainer_id, title, session_date, start_time, end_time, max_capacity)
SELECT t.trainer_id, 'Mobility, Breathwork & Contrast Prep', CURRENT_DATE + INTERVAL '2 days', '17:00', '17:45', 10
FROM trainers t WHERE t.email = 'sora.takahashi@ironpulse.club';

INSERT INTO workout_sessions (trainer_id, title, session_date, start_time, end_time, max_capacity)
SELECT t.trainer_id, 'Squat & Deadlift Biomechanics', CURRENT_DATE + INTERVAL '3 days', '09:00', '10:00', 6
FROM trainers t WHERE t.email = 'devon.brooks@ironpulse.club';

INSERT INTO workout_sessions (trainer_id, title, session_date, start_time, end_time, max_capacity)
SELECT t.trainer_id, 'Friday Turf Relay Conditioning', CURRENT_DATE + INTERVAL '3 days', '17:30', '18:30', 12
FROM trainers t WHERE t.email = 'camille.laurent@ironpulse.club';

-- Session Bookings
INSERT INTO session_bookings (session_id, member_id)
SELECT ws.session_id, m.member_id
FROM workout_sessions ws, members m
WHERE ws.title = 'Olympic Barbell Foundations'
  AND m.email IN (
    'maya.lin@example.com', 'jordan.alvarez@example.com', 'claire.bennett@example.com',
    'priya.patel@example.com', 'noah.kim@example.com', 'ethan.wright@example.com'
  )
ON CONFLICT DO NOTHING;

INSERT INTO session_bookings (session_id, member_id)
SELECT ws.session_id, m.member_id
FROM workout_sessions ws, members m
WHERE ws.title = 'MetCon 45: Erg & Turf Intervals'
  AND m.email IN (
    'maya.lin@example.com', 'hannah.brooks@example.com', 'chloe.park@example.com',
    'zoe.morales@example.com', 'amara.okafor@example.com', 'sienna.grant@example.com',
    'daniel.foster@example.com'
  )
ON CONFLICT DO NOTHING;

INSERT INTO session_bookings (session_id, member_id)
SELECT ws.session_id, m.member_id
FROM workout_sessions ws, members m
WHERE ws.title = 'Lower Body Strength & Force Lab'
  AND m.email IN (
    'jordan.alvarez@example.com', 'liam.oconnor@example.com', 'mateo.silva@example.com',
    'ethan.wright@example.com', 'lucas.meyer@example.com', 'owen.mercer@example.com'
  )
ON CONFLICT DO NOTHING;

INSERT INTO session_bookings (session_id, member_id)
SELECT ws.session_id, m.member_id
FROM workout_sessions ws, members m
WHERE ws.title = 'Kettlebell Conditioning & Core'
  AND m.email IN ('claire.bennett@example.com', 'priya.patel@example.com', 'hannah.brooks@example.com', 'amara.okafor@example.com')
ON CONFLICT DO NOTHING;

INSERT INTO session_bookings (session_id, member_id)
SELECT ws.session_id, m.member_id
FROM workout_sessions ws, members m
WHERE ws.title = 'Sled Power & Turf Acceleration'
  AND m.email IN ('noah.kim@example.com', 'zoe.morales@example.com', 'daniel.foster@example.com', 'owen.mercer@example.com')
ON CONFLICT DO NOTHING;

INSERT INTO session_bookings (session_id, member_id)
SELECT ws.session_id, m.member_id
FROM workout_sessions ws, members m
WHERE ws.title = 'Hyrox Engine Builder'
  AND m.email IN ('maya.lin@example.com', 'chloe.park@example.com', 'sienna.grant@example.com', 'jordan.alvarez@example.com', 'claire.bennett@example.com')
ON CONFLICT DO NOTHING;

-- Attendance Logs (mix of open check-ins today and recent completed visits)
INSERT INTO attendance_logs (member_id, check_in_time, check_out_time)
SELECT member_id, NOW() - INTERVAL '48 minutes', NULL FROM members WHERE email = 'maya.lin@example.com';

INSERT INTO attendance_logs (member_id, check_in_time, check_out_time)
SELECT member_id, NOW() - INTERVAL '32 minutes', NULL FROM members WHERE email = 'jordan.alvarez@example.com';

INSERT INTO attendance_logs (member_id, check_in_time, check_out_time)
SELECT member_id, NOW() - INTERVAL '19 minutes', NULL FROM members WHERE email = 'claire.bennett@example.com';

INSERT INTO attendance_logs (member_id, check_in_time, check_out_time)
SELECT member_id, NOW() - INTERVAL '4 hours', NOW() - INTERVAL '2 hours 40 minutes' FROM members WHERE email = 'priya.patel@example.com';

INSERT INTO attendance_logs (member_id, check_in_time, check_out_time)
SELECT member_id, NOW() - INTERVAL '5 hours', NOW() - INTERVAL '3 hours 45 minutes' FROM members WHERE email = 'ethan.wright@example.com';

INSERT INTO attendance_logs (member_id, check_in_time, check_out_time)
SELECT member_id, NOW() - INTERVAL '1 day 3 hours', NOW() - INTERVAL '1 day 1 hour 50 minutes' FROM members WHERE email = 'maya.lin@example.com';

INSERT INTO attendance_logs (member_id, check_in_time, check_out_time)
SELECT member_id, NOW() - INTERVAL '1 day 5 hours', NOW() - INTERVAL '1 day 3 hours 30 minutes' FROM members WHERE email = 'noah.kim@example.com';

INSERT INTO attendance_logs (member_id, check_in_time, check_out_time)
SELECT member_id, NOW() - INTERVAL '2 days 2 hours', NOW() - INTERVAL '2 days 45 minutes' FROM members WHERE email = 'hannah.brooks@example.com';

-- =============================================================================
-- Seeded Member & Staff Accounts (scrypt salted hashes)
-- =============================================================================
INSERT INTO user_accounts (email, password_hash, role, member_id, full_name, staff_title, is_active)
SELECT
  'maya.lin@example.com',
  '5ecbab3ce2bb859c297adf05cbb2f62d:4ad65761999ea8123c87189db862a1cc54c0443b45289fc8a9af8424053e073e1ace4adb8c621c792ad1a08f6419eb3df05b36c8143b04dbe9e6717ab3ed6f4f',
  'customer',
  m.member_id,
  m.full_name,
  NULL,
  TRUE
FROM members m
WHERE m.email = 'maya.lin@example.com'
ON CONFLICT (email) DO NOTHING;

INSERT INTO user_accounts (email, password_hash, role, member_id, full_name, staff_title, is_active)
VALUES (
  'admin@ironpulse.club',
  'cd81d0fa16aac887c794630aa4045843:29b7eaf8e66b92745a52f48d2d5afafd51a1cd4d3ec5dfe6401c75c740450d564f6aeb0ff7d0197924e41257230e40e1c6a536c0873b014b74da8b2a9c5f5906',
  'staff',
  NULL,
  'Arjun Mehta',
  'Club Director',
  TRUE
)
ON CONFLICT (email) DO NOTHING;
