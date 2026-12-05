-- =============================================================================
-- IRONPULSE ATHLETICS — Seed Data
-- 4 plans, 5 trainers, 24 members, subscriptions, payments, 12 upcoming sessions,
-- bookings, and attendance logs (relative to CURRENT_DATE for evergreen freshness)
-- =============================================================================

INSERT INTO membership_plans (plan_name, duration_days, price, personal_training_sessions, description)
VALUES
  ('Open Floor', 30, 119.00, 0, 'Full daily access to calibrated strength racks, Olympic platforms, turf lanes, and locker amenities from 05:00 to 23:00.'),
  ('Performance Club', 30, 189.00, 2, 'Unlimited small-group conditioning classes, full strength floor access, contrast recovery suite, and 2 monthly 1-on-1 coaching sessions.'),
  ('Quarterly Athlete', 90, 510.00, 6, '90-day structured strength block with 6 private coaching sessions, full class roster, and unlimited sauna and cold plunge access.'),
  ('Founders Annual', 365, 1890.00, 24, 'Year-round priority booking, 24 personal training sessions, dedicated locker storage, quarterly DEXA & movement assessments, and guest passes.')
ON CONFLICT (plan_name) DO NOTHING;

INSERT INTO trainers (full_name, specialty, email, hourly_rate)
VALUES
  ('Marcus Vance', 'Olympic Weightlifting & Strength', 'marcus.vance@ironpulse.club', 115.00),
  ('Elena Rostova', 'Metabolic Conditioning & Hyrox', 'elena.rostova@ironpulse.club', 105.00),
  ('Devon Brooks', 'Powerlifting & Biomechanics', 'devon.brooks@ironpulse.club', 110.00),
  ('Sora Takahashi', 'Mobility, Kettlebells & Recovery', 'sora.takahashi@ironpulse.club', 98.00),
  ('Camille Laurent', 'Athletic Speed & Turf Sprints', 'camille.laurent@ironpulse.club', 108.00)
ON CONFLICT (email) DO NOTHING;

INSERT INTO members (full_name, email, phone, date_of_birth, join_date, emergency_contact)
VALUES
  ('Maya Lin', 'maya.lin@example.com', '(415) 555-0142', '1993-04-18', CURRENT_DATE - INTERVAL '180 days', 'David Lin (415) 555-0199'),
  ('Jordan Alvarez', 'jordan.alvarez@example.com', '(415) 555-0188', '1989-11-02', CURRENT_DATE - INTERVAL '150 days', 'Sofia Alvarez (415) 555-0174'),
  ('Claire Bennett', 'claire.bennett@example.com', '(415) 555-0131', '1995-07-24', CURRENT_DATE - INTERVAL '120 days', 'Owen Bennett (415) 555-0122'),
  ('Liam O''Connor', 'liam.oconnor@example.com', '(415) 555-0165', '1991-02-09', CURRENT_DATE - INTERVAL '95 days', 'Nora O''Connor (415) 555-0160'),
  ('Priya Patel', 'priya.patel@example.com', '(415) 555-0194', '1994-09-12', CURRENT_DATE - INTERVAL '85 days', 'Rohan Patel (415) 555-0190'),
  ('Noah Kim', 'noah.kim@example.com', '(415) 555-0117', '1988-06-30', CURRENT_DATE - INTERVAL '140 days', 'Grace Kim (415) 555-0112'),
  ('Hannah Brooks', 'hannah.brooks@example.com', '(415) 555-0173', '1996-01-15', CURRENT_DATE - INTERVAL '60 days', 'Miles Brooks (415) 555-0170'),
  ('Mateo Silva', 'mateo.silva@example.com', '(415) 555-0155', '1992-08-21', CURRENT_DATE - INTERVAL '110 days', 'Lucia Silva (415) 555-0151'),
  ('Chloe Park', 'chloe.park@example.com', '(415) 555-0129', '1997-03-04', CURRENT_DATE - INTERVAL '45 days', 'Min Park (415) 555-0120'),
  ('Ethan Wright', 'ethan.wright@example.com', '(415) 555-0148', '1986-12-19', CURRENT_DATE - INTERVAL '200 days', 'Lauren Wright (415) 555-0140'),
  ('Zoe Morales', 'zoe.morales@example.com', '(415) 555-0182', '1993-10-08', CURRENT_DATE - INTERVAL '30 days', 'Carlos Morales (415) 555-0180'),
  ('Daniel Foster', 'daniel.foster@example.com', '(415) 555-0106', '1990-05-27', CURRENT_DATE - INTERVAL '165 days', 'Rachel Foster (415) 555-0102'),
  ('Amara Okafor', 'amara.okafor@example.com', '(415) 555-0191', '1994-02-14', CURRENT_DATE - INTERVAL '75 days', 'Chidi Okafor (415) 555-0198'),
  ('Lucas Meyer', 'lucas.meyer@example.com', '(415) 555-0137', '1987-09-05', CURRENT_DATE - INTERVAL '130 days', 'Eva Meyer (415) 555-0134'),
  ('Sienna Grant', 'sienna.grant@example.com', '(415) 555-0161', '1998-06-11', CURRENT_DATE - INTERVAL '26 days', 'Blake Grant (415) 555-0169'),
  ('Caleb Ross', 'caleb.ross@example.com', '(415) 555-0144', '1991-11-29', CURRENT_DATE - INTERVAL '90 days', 'Tessa Ross (415) 555-0149'),
  ('Nadia Haddad', 'nadia.haddad@example.com', '(415) 555-0177', '1995-04-03', CURRENT_DATE - INTERVAL '50 days', 'Samir Haddad (415) 555-0179'),
  ('Owen Mercer', 'owen.mercer@example.com', '(415) 555-0113', '1985-07-17', CURRENT_DATE - INTERVAL '220 days', 'Kate Mercer (415) 555-0118')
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

-- Payments (spread across recent months for meaningful monthly revenue trend)
INSERT INTO payments (subscription_id, amount, payment_method, payment_date, transaction_ref)
SELECT s.subscription_id, p.price,
  CASE (s.subscription_id % 4)
    WHEN 0 THEN 'Card'
    WHEN 1 THEN 'Apple Pay'
    WHEN 2 THEN 'ACH'
    ELSE 'Corporate'
  END,
  (s.start_date::TIMESTAMP + INTERVAL '9 hours'),
  'TXN-SEED-' || LPAD(s.subscription_id::TEXT, 5, '0')
FROM subscriptions s
INNER JOIN membership_plans p ON s.plan_id = p.plan_id
ON CONFLICT (transaction_ref) DO NOTHING;

-- Additional prior-month renewal payments so the monthly chart shows multi-month history
INSERT INTO payments (subscription_id, amount, payment_method, payment_date, transaction_ref)
SELECT s.subscription_id, p.price, 'Card',
  (DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '2 months' + ((s.subscription_id % 20) * INTERVAL '1 day') + INTERVAL '10 hours'),
  'TXN-HIST2-' || LPAD(s.subscription_id::TEXT, 5, '0')
FROM subscriptions s
INNER JOIN membership_plans p ON s.plan_id = p.plan_id
WHERE s.subscription_id <= 10
ON CONFLICT (transaction_ref) DO NOTHING;

INSERT INTO payments (subscription_id, amount, payment_method, payment_date, transaction_ref)
SELECT s.subscription_id, p.price, 'ACH',
  (DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '1 month' + ((s.subscription_id % 22) * INTERVAL '1 day') + INTERVAL '11 hours'),
  'TXN-HIST1-' || LPAD(s.subscription_id::TEXT, 5, '0')
FROM subscriptions s
INNER JOIN membership_plans p ON s.plan_id = p.plan_id
WHERE s.subscription_id <= 13
ON CONFLICT (transaction_ref) DO NOTHING;

-- Current month payments to guarantee non-zero current-month revenue
INSERT INTO payments (subscription_id, amount, payment_method, payment_date, transaction_ref)
SELECT s.subscription_id, p.price, 'Card',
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

-- Session Bookings (including one near-capacity and one full class to showcase live capacity enforcement)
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
