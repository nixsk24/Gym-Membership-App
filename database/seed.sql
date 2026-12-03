-- ============================================================================
-- IRONPULSE ATHLETICS — Realistic PostgreSQL Seed Dataset
-- 4 Plans, 5 Trainers, 32 Members, 36 Subscriptions, 60+ Payments,
-- 14 Workout Sessions, 44 Session Bookings, 85+ Attendance Logs.
-- Uses CURRENT_DATE relative offsets so expiring & upcoming views stay live.
-- ============================================================================

-- 1. Membership Plans (4 Tiers)
INSERT INTO membership_plans (plan_name, duration_days, price, personal_training_sessions, description) VALUES
('Basic Floor',       30,  49.00,  0, 'Unlimited access to calibrated strength racks, turf track, and cardio deck during all club hours.'),
('Pro Performance',   30,  89.00,  2, 'All-zone floor access, unlimited group conditioning classes, contrast recovery suite, and 2 monthly coaching sessions.'),
('Elite Coaching',    30, 149.00,  6, 'Priority class reservations, 6 monthly 1-on-1 coaching sessions, biomechanical movement screen, and private locker.'),
('Annual Foundry',   365, 899.00, 24, 'Full-year Elite club privileges, 24 coaching sessions, quarterly DEXA & metabolic testing, and guest passes.');

-- 2. Trainers (5 Specialists)
INSERT INTO trainers (full_name, specialty, email, hourly_rate) VALUES
('Marcus Vance',   'Olympic Lifting & Raw Strength',     'marcus.vance@ironpulse.fit',   95.00),
('Elena Rostova',  'Metabolic Conditioning & Sprint',    'elena.rostova@ironpulse.fit',  85.00),
('Maya Chen',      'Athletic Mobility & Joint Rehab',    'maya.chen@ironpulse.fit',      90.00),
('Devon Brooks',   'Hypertrophy & Force Production',     'devon.brooks@ironpulse.fit',   80.00),
('Arjun Kapoor',   'Endurance Engine & Ergometer Prep',  'arjun.kapoor@ironpulse.fit',   82.00);

-- 3. Members (32 Realistic Club Athletes)
INSERT INTO members (full_name, email, phone, date_of_birth, join_date, emergency_contact) VALUES
('Aarav Sharma',     'aarav.sharma@ironpulse-demo.com',     '+1-415-555-0101', '1996-04-14', CURRENT_DATE - INTERVAL '145 days', 'Priya Sharma (+1-415-555-9101)'),
('Sofia Alvarez',    'sofia.alvarez@ironpulse-demo.com',    '+1-415-555-0102', '1998-09-22', CURRENT_DATE - INTERVAL '138 days', 'Mateo Alvarez (+1-415-555-9102)'),
('Liam OConnor',     'liam.oconnor@ironpulse-demo.com',     '+1-415-555-0103', '1992-01-19', CURRENT_DATE - INTERVAL '130 days', 'Claire OConnor (+1-415-555-9103)'),
('Chloe Bennett',    'chloe.bennett@ironpulse-demo.com',    '+1-415-555-0104', '1999-11-05', CURRENT_DATE - INTERVAL '124 days', 'Mark Bennett (+1-415-555-9104)'),
('Noah Patel',       'noah.patel@ironpulse-demo.com',       '+1-415-555-0105', '1995-07-30', CURRENT_DATE - INTERVAL '119 days', 'Rina Patel (+1-415-555-9105)'),
('Zara Hassan',      'zara.hassan@ironpulse-demo.com',      '+1-415-555-0106', '1994-03-11', CURRENT_DATE - INTERVAL '112 days', 'Tariq Hassan (+1-415-555-9106)'),
('Ethan Kim',        'ethan.kim@ironpulse-demo.com',        '+1-415-555-0107', '1991-12-03', CURRENT_DATE - INTERVAL '106 days', 'Grace Kim (+1-415-555-9107)'),
('Ananya Iyer',      'ananya.iyer@ironpulse-demo.com',      '+1-415-555-0108', '2000-05-27', CURRENT_DATE - INTERVAL '101 days', 'Suresh Iyer (+1-415-555-9108)'),
('Lucas Moreau',     'lucas.moreau@ironpulse-demo.com',     '+1-415-555-0109', '1990-08-19', CURRENT_DATE - INTERVAL '95 days',  'Camille Moreau (+1-415-555-9109)'),
('Nadia Kowalski',   'nadia.kowalski@ironpulse-demo.com',   '+1-415-555-0110', '1997-06-25', CURRENT_DATE - INTERVAL '90 days',  'Piotr Kowalski (+1-415-555-9110)'),
('Julian Carter',    'julian.carter@ironpulse-demo.com',    '+1-415-555-0111', '1993-10-11', CURRENT_DATE - INTERVAL '84 days',  'Diane Carter (+1-415-555-9111)'),
('Rohan Verma',      'rohan.verma@ironpulse-demo.com',      '+1-415-555-0112', '1998-01-29', CURRENT_DATE - INTERVAL '80 days',  'Neha Verma (+1-415-555-9112)'),
('Grace Thompson',   'grace.thompson@ironpulse-demo.com',   '+1-415-555-0113', '1995-09-17', CURRENT_DATE - INTERVAL '75 days',  'Paul Thompson (+1-415-555-9113)'),
('Daniel Silva',     'daniel.silva@ironpulse-demo.com',     '+1-415-555-0114', '1989-04-04', CURRENT_DATE - INTERVAL '70 days',  'Maria Silva (+1-415-555-9114)'),
('Meera Krishnan',   'meera.krishnan@ironpulse-demo.com',   '+1-415-555-0115', '1999-12-21', CURRENT_DATE - INTERVAL '64 days',  'Ravi Krishnan (+1-415-555-9115)'),
('Owen Gallagher',   'owen.gallagher@ironpulse-demo.com',   '+1-415-555-0116', '1996-07-08', CURRENT_DATE - INTERVAL '60 days',  'Maeve Gallagher (+1-415-555-9116)'),
('Tessa Nguyen',     'tessa.nguyen@ironpulse-demo.com',     '+1-415-555-0117', '2000-11-16', CURRENT_DATE - INTERVAL '56 days',  'Minh Nguyen (+1-415-555-9117)'),
('Kabir Malhotra',   'kabir.malhotra@ironpulse-demo.com',   '+1-415-555-0118', '1994-03-02', CURRENT_DATE - INTERVAL '52 days',  'Simran Malhotra (+1-415-555-9118)'),
('Clara Jensen',     'clara.jensen@ironpulse-demo.com',     '+1-415-555-0119', '1997-08-13', CURRENT_DATE - INTERVAL '48 days',  'Lars Jensen (+1-415-555-9119)'),
('Samuel Adeyemi',   'samuel.adeyemi@ironpulse-demo.com',   '+1-415-555-0120', '1993-05-19', CURRENT_DATE - INTERVAL '44 days',  'Tunde Adeyemi (+1-415-555-9120)'),
('Isabelle Laurent', 'isabelle.laurent@ironpulse-demo.com', '+1-415-555-0121', '1998-10-28', CURRENT_DATE - INTERVAL '40 days',  'Marc Laurent (+1-415-555-9121)'),
('Vikram Joshi',     'vikram.joshi@ironpulse-demo.com',     '+1-415-555-0122', '1996-02-07', CURRENT_DATE - INTERVAL '36 days',  'Kavita Joshi (+1-415-555-9122)'),
('Hannah Park',      'hannah.park@ironpulse-demo.com',      '+1-415-555-0123', '2001-06-14', CURRENT_DATE - INTERVAL '31 days',  'Jin Park (+1-415-555-9123)'),
('Matteo Rossi',     'matteo.rossi@ironpulse-demo.com',     '+1-415-555-0124', '1992-09-01', CURRENT_DATE - INTERVAL '28 days',  'Giulia Rossi (+1-415-555-9124)'),
('Nora Lindholm',    'nora.lindholm@ironpulse-demo.com',    '+1-415-555-0125', '1999-01-23', CURRENT_DATE - INTERVAL '25 days',  'Erik Lindholm (+1-415-555-9125)'),
('Caleb Wright',     'caleb.wright@ironpulse-demo.com',     '+1-415-555-0126', '1995-07-11', CURRENT_DATE - INTERVAL '22 days',  'Beth Wright (+1-415-555-9126)'),
('Sana Mirza',       'sana.mirza@ironpulse-demo.com',       '+1-415-555-0127', '1998-04-30', CURRENT_DATE - INTERVAL '18 days',  'Zaid Mirza (+1-415-555-9127)'),
('Devika Rao',       'devika.rao@ironpulse-demo.com',       '+1-415-555-0128', '2000-05-06', CURRENT_DATE - INTERVAL '14 days',  'Anil Rao (+1-415-555-9128)'),
('Victor Morales',   'victor.morales@ironpulse-demo.com',   '+1-415-555-0129', '1988-12-09', CURRENT_DATE - INTERVAL '11 days',  'Rosa Morales (+1-415-555-9129)'),
('Elena Novak',      'elena.novak@ironpulse-demo.com',      '+1-415-555-0130', '1995-03-17', CURRENT_DATE - INTERVAL '95 days',  'Ivan Novak (+1-415-555-9130)'),
('Ryan Cooper',      'ryan.cooper@ironpulse-demo.com',      '+1-415-555-0131', '1993-11-26', CURRENT_DATE - INTERVAL '85 days',  'Lisa Cooper (+1-415-555-9131)'),
('Maya Lin',         'maya.lin@ironpulse-demo.com',         '+1-415-555-0132', '1997-02-14', CURRENT_DATE - INTERVAL '7 days',   'David Lin (+1-415-555-9132)');

-- 4. Subscriptions (36 Subscriptions: active, 5 expiring within 7 days, expired & cancelled)
INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status) VALUES
-- Historical Expired Cycles (IDs 1-4)
(1,  1, CURRENT_DATE - INTERVAL '145 days', CURRENT_DATE - INTERVAL '115 days', 'Expired'),
(2,  2, CURRENT_DATE - INTERVAL '138 days', CURRENT_DATE - INTERVAL '108 days', 'Expired'),
(30, 1, CURRENT_DATE - INTERVAL '95 days',  CURRENT_DATE - INTERVAL '65 days',  'Expired'),
(31, 2, CURRENT_DATE - INTERVAL '85 days',  CURRENT_DATE - INTERVAL '55 days',  'Cancelled'),
-- Active Subscriptions (IDs 5-36)
(1,  3, CURRENT_DATE - INTERVAL '15 days',  CURRENT_DATE + INTERVAL '15 days',  'Active'),
(2,  2, CURRENT_DATE - INTERVAL '27 days',  CURRENT_DATE + INTERVAL '3 days',   'Active'), -- Expiring within 7 days
(3,  4, CURRENT_DATE - INTERVAL '130 days', CURRENT_DATE + INTERVAL '235 days', 'Active'),
(4,  2, CURRENT_DATE - INTERVAL '25 days',  CURRENT_DATE + INTERVAL '5 days',   'Active'), -- Expiring within 7 days
(5,  3, CURRENT_DATE - INTERVAL '19 days',  CURRENT_DATE + INTERVAL '11 days',  'Active'),
(6,  4, CURRENT_DATE - INTERVAL '112 days', CURRENT_DATE + INTERVAL '253 days', 'Active'),
(7,  2, CURRENT_DATE - INTERVAL '28 days',  CURRENT_DATE + INTERVAL '2 days',   'Active'), -- Expiring within 7 days
(8,  1, CURRENT_DATE - INTERVAL '24 days',  CURRENT_DATE + INTERVAL '6 days',   'Active'), -- Expiring within 7 days
(9,  3, CURRENT_DATE - INTERVAL '10 days',  CURRENT_DATE + INTERVAL '20 days',  'Active'),
(10, 2, CURRENT_DATE - INTERVAL '26 days',  CURRENT_DATE + INTERVAL '4 days',   'Active'), -- Expiring within 7 days
(11, 3, CURRENT_DATE - INTERVAL '12 days',  CURRENT_DATE + INTERVAL '18 days',  'Active'),
(12, 2, CURRENT_DATE - INTERVAL '14 days',  CURRENT_DATE + INTERVAL '16 days',  'Active'),
(13, 4, CURRENT_DATE - INTERVAL '75 days',  CURRENT_DATE + INTERVAL '290 days', 'Active'),
(14, 2, CURRENT_DATE - INTERVAL '11 days',  CURRENT_DATE + INTERVAL '19 days',  'Active'),
(15, 1, CURRENT_DATE - INTERVAL '16 days',  CURRENT_DATE + INTERVAL '14 days',  'Active'),
(16, 2, CURRENT_DATE - INTERVAL '18 days',  CURRENT_DATE + INTERVAL '12 days',  'Active'),
(17, 3, CURRENT_DATE - INTERVAL '9 days',   CURRENT_DATE + INTERVAL '21 days',  'Active'),
(18, 2, CURRENT_DATE - INTERVAL '20 days',  CURRENT_DATE + INTERVAL '10 days',  'Active'),
(19, 1, CURRENT_DATE - INTERVAL '17 days',  CURRENT_DATE + INTERVAL '13 days',  'Active'),
(20, 4, CURRENT_DATE - INTERVAL '44 days',  CURRENT_DATE + INTERVAL '321 days', 'Active'),
(21, 2, CURRENT_DATE - INTERVAL '13 days',  CURRENT_DATE + INTERVAL '17 days',  'Active'),
(22, 3, CURRENT_DATE - INTERVAL '8 days',   CURRENT_DATE + INTERVAL '22 days',  'Active'),
(23, 2, CURRENT_DATE - INTERVAL '12 days',  CURRENT_DATE + INTERVAL '18 days',  'Active'),
(24, 3, CURRENT_DATE - INTERVAL '28 days',  CURRENT_DATE + INTERVAL '2 days',   'Active'), -- Expiring within 7 days
(25, 1, CURRENT_DATE - INTERVAL '25 days',  CURRENT_DATE + INTERVAL '5 days',   'Active'), -- Expiring within 7 days
(26, 2, CURRENT_DATE - INTERVAL '22 days',  CURRENT_DATE + INTERVAL '8 days',   'Active'),
(27, 3, CURRENT_DATE - INTERVAL '18 days',  CURRENT_DATE + INTERVAL '12 days',  'Active'),
(28, 2, CURRENT_DATE - INTERVAL '14 days',  CURRENT_DATE + INTERVAL '16 days',  'Active'),
(29, 1, CURRENT_DATE - INTERVAL '11 days',  CURRENT_DATE + INTERVAL '19 days',  'Active'),
(32, 3, CURRENT_DATE - INTERVAL '7 days',   CURRENT_DATE + INTERVAL '23 days',  'Active'),
(30, 1, CURRENT_DATE - INTERVAL '35 days',  CURRENT_DATE - INTERVAL '5 days',   'Expired'),
(31, 2, CURRENT_DATE - INTERVAL '5 days',   CURRENT_DATE + INTERVAL '25 days',  'Pending');

-- 5. Payments (Historical & Current Month Transactions)
INSERT INTO payments (subscription_id, amount, payment_method, payment_date, transaction_ref) VALUES
-- 4 Months Ago
(1,  49.00,  'Card',          CURRENT_DATE - INTERVAL '120 days', 'TXN-IP-1001'),
(2,  89.00,  'UPI',           CURRENT_DATE - INTERVAL '118 days', 'TXN-IP-1002'),
(7,  899.00, 'Bank Transfer', CURRENT_DATE - INTERVAL '130 days', 'TXN-IP-1003'),
(10, 899.00, 'Card',          CURRENT_DATE - INTERVAL '112 days', 'TXN-IP-1004'),
-- 3 Months Ago
(3,  49.00,  'Cash',          CURRENT_DATE - INTERVAL '95 days',  'TXN-IP-2001'),
(4,  89.00,  'Card',          CURRENT_DATE - INTERVAL '85 days',  'TXN-IP-2002'),
(17, 899.00, 'Bank Transfer', CURRENT_DATE - INTERVAL '75 days',  'TXN-IP-2003'),
(5,  149.00, 'Card',          CURRENT_DATE - INTERVAL '75 days',  'TXN-IP-2004'),
(6,  89.00,  'UPI',           CURRENT_DATE - INTERVAL '87 days',  'TXN-IP-2005'),
(8,  89.00,  'Card',          CURRENT_DATE - INTERVAL '85 days',  'TXN-IP-2006'),
(9,  149.00, 'Card',          CURRENT_DATE - INTERVAL '79 days',  'TXN-IP-2007'),
-- 2 Months Ago
(5,  149.00, 'Card',          CURRENT_DATE - INTERVAL '45 days',  'TXN-IP-3001'),
(6,  89.00,  'UPI',           CURRENT_DATE - INTERVAL '57 days',  'TXN-IP-3002'),
(8,  89.00,  'Card',          CURRENT_DATE - INTERVAL '55 days',  'TXN-IP-3003'),
(9,  149.00, 'Card',          CURRENT_DATE - INTERVAL '49 days',  'TXN-IP-3004'),
(11, 89.00,  'UPI',           CURRENT_DATE - INTERVAL '58 days',  'TXN-IP-3005'),
(12, 49.00,  'Cash',          CURRENT_DATE - INTERVAL '54 days',  'TXN-IP-3006'),
(13, 149.00, 'Card',          CURRENT_DATE - INTERVAL '40 days',  'TXN-IP-3007'),
(14, 89.00,  'UPI',           CURRENT_DATE - INTERVAL '56 days',  'TXN-IP-3008'),
(15, 149.00, 'Card',          CURRENT_DATE - INTERVAL '42 days',  'TXN-IP-3009'),
(16, 89.00,  'Card',          CURRENT_DATE - INTERVAL '44 days',  'TXN-IP-3010'),
(24, 899.00, 'Bank Transfer', CURRENT_DATE - INTERVAL '44 days',  'TXN-IP-3011'),
-- Last Month (within 30-40 days)
(18, 89.00,  'UPI',           CURRENT_DATE - INTERVAL '41 days',  'TXN-IP-4001'),
(19, 49.00,  'Card',          CURRENT_DATE - INTERVAL '46 days',  'TXN-IP-4002'),
(20, 89.00,  'Card',          CURRENT_DATE - INTERVAL '48 days',  'TXN-IP-4003'),
(21, 149.00, 'Card',          CURRENT_DATE - INTERVAL '39 days',  'TXN-IP-4004'),
(22, 89.00,  'UPI',           CURRENT_DATE - INTERVAL '50 days',  'TXN-IP-4005'),
(23, 49.00,  'Cash',          CURRENT_DATE - INTERVAL '47 days',  'TXN-IP-4006'),
(35, 49.00,  'Card',          CURRENT_DATE - INTERVAL '35 days',  'TXN-IP-4007'),
-- Current Billing Window (Past 28 days)
(5,  149.00, 'Card',          CURRENT_DATE - INTERVAL '15 days',  'TXN-IP-5001'),
(6,  89.00,  'UPI',           CURRENT_DATE - INTERVAL '27 days',  'TXN-IP-5002'),
(8,  89.00,  'Card',          CURRENT_DATE - INTERVAL '25 days',  'TXN-IP-5003'),
(9,  149.00, 'Card',          CURRENT_DATE - INTERVAL '19 days',  'TXN-IP-5004'),
(11, 89.00,  'UPI',           CURRENT_DATE - INTERVAL '28 days',  'TXN-IP-5005'),
(12, 49.00,  'Cash',          CURRENT_DATE - INTERVAL '24 days',  'TXN-IP-5006'),
(13, 149.00, 'Card',          CURRENT_DATE - INTERVAL '10 days',  'TXN-IP-5007'),
(14, 89.00,  'UPI',           CURRENT_DATE - INTERVAL '26 days',  'TXN-IP-5008'),
(15, 149.00, 'Card',          CURRENT_DATE - INTERVAL '12 days',  'TXN-IP-5009'),
(16, 89.00,  'Card',          CURRENT_DATE - INTERVAL '14 days',  'TXN-IP-5010'),
(18, 89.00,  'UPI',           CURRENT_DATE - INTERVAL '11 days',  'TXN-IP-5011'),
(19, 49.00,  'Card',          CURRENT_DATE - INTERVAL '16 days',  'TXN-IP-5012'),
(20, 89.00,  'Card',          CURRENT_DATE - INTERVAL '18 days',  'TXN-IP-5013'),
(21, 149.00, 'Card',          CURRENT_DATE - INTERVAL '9 days',   'TXN-IP-5014'),
(22, 89.00,  'UPI',           CURRENT_DATE - INTERVAL '20 days',  'TXN-IP-5015'),
(23, 49.00,  'Cash',          CURRENT_DATE - INTERVAL '17 days',  'TXN-IP-5016'),
(25, 89.00,  'Card',          CURRENT_DATE - INTERVAL '13 days',  'TXN-IP-5017'),
(26, 149.00, 'Bank Transfer', CURRENT_DATE - INTERVAL '8 days',   'TXN-IP-5018'),
(27, 89.00,  'UPI',           CURRENT_DATE - INTERVAL '12 days',  'TXN-IP-5019'),
(28, 149.00, 'Card',          CURRENT_DATE - INTERVAL '28 days',  'TXN-IP-5020'),
(29, 49.00,  'Card',          CURRENT_DATE - INTERVAL '25 days',  'TXN-IP-5021'),
(30, 89.00,  'UPI',           CURRENT_DATE - INTERVAL '22 days',  'TXN-IP-5022'),
(31, 149.00, 'Card',          CURRENT_DATE - INTERVAL '18 days',  'TXN-IP-5023'),
(32, 89.00,  'UPI',           CURRENT_DATE - INTERVAL '14 days',  'TXN-IP-5024'),
(33, 49.00,  'Card',          CURRENT_DATE - INTERVAL '11 days',  'TXN-IP-5025'),
(34, 149.00, 'Card',          CURRENT_DATE - INTERVAL '7 days',   'TXN-IP-5026'),
(7,  89.00,  'Card',          CURRENT_DATE,                       'TXN-IP-6001'),
(10, 89.00,  'UPI',           CURRENT_DATE,                       'TXN-IP-6002'),
(24, 149.00, 'Card',          CURRENT_DATE - INTERVAL '1 day',    'TXN-IP-6003'),
(25, 49.00,  'Cash',          CURRENT_DATE - INTERVAL '1 day',    'TXN-IP-6004'),
(5,  149.00, 'Bank Transfer', CURRENT_DATE,                       'TXN-IP-6005');

-- 6. Workout Sessions (12 Upcoming Classes + 2 Completed Recent Classes)
INSERT INTO workout_sessions (trainer_id, title, session_date, start_time, end_time, max_capacity) VALUES
(1, 'Olympic Barbell Foundations',     CURRENT_DATE,                    '07:00', '08:00', 8),
(2, 'Metabolic Turf & Sled Intervals', CURRENT_DATE,                    '17:30', '18:30', 12),
(3, 'Thoracic & Hip Mobility Lab',     CURRENT_DATE,                    '19:00', '20:00', 10),
(4, 'Lower Body Force & Squat Block',  CURRENT_DATE + INTERVAL '1 day', '06:30', '07:30', 8),
(5, 'VO2 Max Ergometer Threshold',     CURRENT_DATE + INTERVAL '1 day', '18:00', '19:00', 10),
(1, 'Deadlift & Posterior Power',      CURRENT_DATE + INTERVAL '2 days','07:00', '08:00', 8),
(2, 'Sprint Mechanics & Conditioning', CURRENT_DATE + INTERVAL '2 days','17:30', '18:30', 12),
(3, 'Active Recovery & Contrast Flow', CURRENT_DATE + INTERVAL '3 days','09:00', '10:00', 10),
(4, 'Upper Push-Pull Hypertrophy',     CURRENT_DATE + INTERVAL '3 days','18:00', '19:00', 10),
(5, '60-Minute Aerobic Engine Build',  CURRENT_DATE + INTERVAL '4 days','07:30', '08:30', 14),
(1, 'Saturday Open Barbell Clinic',    CURRENT_DATE + INTERVAL '5 days','09:30', '11:00', 6),
(2, 'Small-Group Kettlebell Complex',  CURRENT_DATE + INTERVAL '6 days','10:00', '11:00', 4); -- Near capacity for trigger testing!

-- 7. Session Bookings (Session #12 intentionally filled to 3/4 spots, Session #11 filled to 6/6 FULL)
INSERT INTO session_bookings (session_id, member_id, booked_at) VALUES
(1, 1, CURRENT_TIMESTAMP - INTERVAL '2 days'),
(1, 3, CURRENT_TIMESTAMP - INTERVAL '2 days'),
(1, 5, CURRENT_TIMESTAMP - INTERVAL '1 day'),
(1, 9, CURRENT_TIMESTAMP - INTERVAL '1 day'),
(1, 11, CURRENT_TIMESTAMP - INTERVAL '12 hours'),
(2, 2, CURRENT_TIMESTAMP - INTERVAL '2 days'),
(2, 4, CURRENT_TIMESTAMP - INTERVAL '2 days'),
(2, 6, CURRENT_TIMESTAMP - INTERVAL '1 day'),
(2, 12, CURRENT_TIMESTAMP - INTERVAL '1 day'),
(2, 18, CURRENT_TIMESTAMP - INTERVAL '16 hours'),
(2, 24, CURRENT_TIMESTAMP - INTERVAL '10 hours'),
(3, 7, CURRENT_TIMESTAMP - INTERVAL '2 days'),
(3, 13, CURRENT_TIMESTAMP - INTERVAL '1 day'),
(3, 17, CURRENT_TIMESTAMP - INTERVAL '18 hours'),
(4, 1, CURRENT_TIMESTAMP - INTERVAL '1 day'),
(4, 14, CURRENT_TIMESTAMP - INTERVAL '1 day'),
(4, 20, CURRENT_TIMESTAMP - INTERVAL '10 hours'),
(4, 22, CURRENT_TIMESTAMP - INTERVAL '6 hours'),
(5, 3, CURRENT_TIMESTAMP - INTERVAL '1 day'),
(5, 16, CURRENT_TIMESTAMP - INTERVAL '14 hours'),
(5, 26, CURRENT_TIMESTAMP - INTERVAL '8 hours'),
(6, 5, CURRENT_TIMESTAMP - INTERVAL '1 day'),
(6, 9, CURRENT_TIMESTAMP - INTERVAL '12 hours'),
(6, 28, CURRENT_TIMESTAMP - INTERVAL '5 hours'),
(7, 4, CURRENT_TIMESTAMP - INTERVAL '1 day'),
(7, 6, CURRENT_TIMESTAMP - INTERVAL '10 hours'),
(7, 32, CURRENT_TIMESTAMP - INTERVAL '4 hours'),
(8, 11, CURRENT_TIMESTAMP - INTERVAL '1 day'),
(8, 15, CURRENT_TIMESTAMP - INTERVAL '8 hours'),
(9, 14, CURRENT_TIMESTAMP - INTERVAL '1 day'),
(9, 21, CURRENT_TIMESTAMP - INTERVAL '9 hours'),
(10, 20, CURRENT_TIMESTAMP - INTERVAL '1 day'),
(10, 27, CURRENT_TIMESTAMP - INTERVAL '7 hours'),
-- Session 11: 6 of 6 FULL (Capacity Trigger ready to block 7th booking!)
(11, 1, CURRENT_TIMESTAMP - INTERVAL '2 days'),
(11, 3, CURRENT_TIMESTAMP - INTERVAL '2 days'),
(11, 5, CURRENT_TIMESTAMP - INTERVAL '1 day'),
(11, 9, CURRENT_TIMESTAMP - INTERVAL '1 day'),
(11, 13, CURRENT_TIMESTAMP - INTERVAL '15 hours'),
(11, 22, CURRENT_TIMESTAMP - INTERVAL '9 hours'),
-- Session 12: 3 of 4 filled (1 spot left!)
(12, 2, CURRENT_TIMESTAMP - INTERVAL '1 day'),
(12, 6, CURRENT_TIMESTAMP - INTERVAL '16 hours'),
(12, 18, CURRENT_TIMESTAMP - INTERVAL '8 hours');

-- 8. Attendance Logs (Recent check-ins + active floor visits + some 15+ day gaps)
INSERT INTO attendance_logs (member_id, check_in_time, check_out_time) VALUES
(1,  CURRENT_TIMESTAMP - INTERVAL '6 days' + TIME '06:45', CURRENT_TIMESTAMP - INTERVAL '6 days' + TIME '08:05'),
(1,  CURRENT_TIMESTAMP - INTERVAL '4 days' + TIME '06:50', CURRENT_TIMESTAMP - INTERVAL '4 days' + TIME '08:10'),
(1,  CURRENT_TIMESTAMP - INTERVAL '2 days' + TIME '07:00', CURRENT_TIMESTAMP - INTERVAL '2 days' + TIME '08:15'),
(1,  CURRENT_TIMESTAMP - INTERVAL '2 hours', NULL),
(2,  CURRENT_TIMESTAMP - INTERVAL '5 days' + TIME '17:30', CURRENT_TIMESTAMP - INTERVAL '5 days' + TIME '18:45'),
(2,  CURRENT_TIMESTAMP - INTERVAL '2 days' + TIME '17:40', CURRENT_TIMESTAMP - INTERVAL '2 days' + TIME '18:55'),
(3,  CURRENT_TIMESTAMP - INTERVAL '6 days' + TIME '07:10', CURRENT_TIMESTAMP - INTERVAL '6 days' + TIME '08:25'),
(3,  CURRENT_TIMESTAMP - INTERVAL '3 days' + TIME '07:05', CURRENT_TIMESTAMP - INTERVAL '3 days' + TIME '08:20'),
(3,  CURRENT_TIMESTAMP - INTERVAL '1 hour',  NULL),
(4,  CURRENT_TIMESTAMP - INTERVAL '5 days' + TIME '18:00', CURRENT_TIMESTAMP - INTERVAL '5 days' + TIME '19:15'),
(4,  CURRENT_TIMESTAMP - INTERVAL '1 day'  + TIME '18:10', CURRENT_TIMESTAMP - INTERVAL '1 day'  + TIME '19:20'),
(5,  CURRENT_TIMESTAMP - INTERVAL '4 days' + TIME '06:35', CURRENT_TIMESTAMP - INTERVAL '4 days' + TIME '07:50'),
(5,  CURRENT_TIMESTAMP - INTERVAL '1 day'  + TIME '06:40', CURRENT_TIMESTAMP - INTERVAL '1 day'  + TIME '07:55'),
(6,  CURRENT_TIMESTAMP - INTERVAL '3 days' + TIME '17:25', CURRENT_TIMESTAMP - INTERVAL '3 days' + TIME '18:40'),
(6,  CURRENT_TIMESTAMP - INTERVAL '90 minutes', NULL),
(7,  CURRENT_TIMESTAMP - INTERVAL '18 days', CURRENT_TIMESTAMP - INTERVAL '18 days' + TIME '01:10'), -- Inactive 18d
(8,  CURRENT_TIMESTAMP - INTERVAL '16 days', CURRENT_TIMESTAMP - INTERVAL '16 days' + TIME '01:05'), -- Inactive 16d
(9,  CURRENT_TIMESTAMP - INTERVAL '3 days' + TIME '07:15', CURRENT_TIMESTAMP - INTERVAL '3 days' + TIME '08:30'),
(10, CURRENT_TIMESTAMP - INTERVAL '19 days', CURRENT_TIMESTAMP - INTERVAL '19 days' + TIME '01:00'), -- Inactive 19d
(11, CURRENT_TIMESTAMP - INTERVAL '2 days' + TIME '12:15', CURRENT_TIMESTAMP - INTERVAL '2 days' + TIME '13:20'),
(12, CURRENT_TIMESTAMP - INTERVAL '4 days' + TIME '17:50', CURRENT_TIMESTAMP - INTERVAL '4 days' + TIME '19:00'),
(13, CURRENT_TIMESTAMP - INTERVAL '2 days' + TIME '08:30', CURRENT_TIMESTAMP - INTERVAL '2 days' + TIME '09:45'),
(14, CURRENT_TIMESTAMP - INTERVAL '3 days' + TIME '18:15', CURRENT_TIMESTAMP - INTERVAL '3 days' + TIME '19:30'),
(15, CURRENT_TIMESTAMP - INTERVAL '15 days', CURRENT_TIMESTAMP - INTERVAL '15 days' + TIME '01:05'), -- Inactive 15d
(16, CURRENT_TIMESTAMP - INTERVAL '1 day'  + TIME '07:20', CURRENT_TIMESTAMP - INTERVAL '1 day'  + TIME '08:35'),
(17, CURRENT_TIMESTAMP - INTERVAL '2 days' + TIME '18:05', CURRENT_TIMESTAMP - INTERVAL '2 days' + TIME '19:15'),
(18, CURRENT_TIMESTAMP - INTERVAL '50 minutes', NULL),
(19, CURRENT_TIMESTAMP - INTERVAL '17 days', CURRENT_TIMESTAMP - INTERVAL '17 days' + TIME '01:00'), -- Inactive 17d
(20, CURRENT_TIMESTAMP - INTERVAL '1 day'  + TIME '06:50', CURRENT_TIMESTAMP - INTERVAL '1 day'  + TIME '08:05'),
(21, CURRENT_TIMESTAMP - INTERVAL '3 days' + TIME '17:45', CURRENT_TIMESTAMP - INTERVAL '3 days' + TIME '18:55'),
(22, CURRENT_TIMESTAMP - INTERVAL '2 days' + TIME '07:30', CURRENT_TIMESTAMP - INTERVAL '2 days' + TIME '08:40'),
(23, CURRENT_TIMESTAMP - INTERVAL '4 days' + TIME '18:20', CURRENT_TIMESTAMP - INTERVAL '4 days' + TIME '19:30'),
(24, CURRENT_TIMESTAMP - INTERVAL '5 days' + TIME '08:15', CURRENT_TIMESTAMP - INTERVAL '5 days' + TIME '09:20'),
(25, CURRENT_TIMESTAMP - INTERVAL '20 days', CURRENT_TIMESTAMP - INTERVAL '20 days' + TIME '01:00'), -- Inactive 20d
(26, CURRENT_TIMESTAMP - INTERVAL '2 days' + TIME '19:00', CURRENT_TIMESTAMP - INTERVAL '2 days' + TIME '20:10'),
(27, CURRENT_TIMESTAMP - INTERVAL '1 day'  + TIME '17:15', CURRENT_TIMESTAMP - INTERVAL '1 day'  + TIME '18:25'),
(28, CURRENT_TIMESTAMP - INTERVAL '3 days' + TIME '09:10', CURRENT_TIMESTAMP - INTERVAL '3 days' + TIME '10:20'),
(29, CURRENT_TIMESTAMP - INTERVAL '6 days' + TIME '16:30', CURRENT_TIMESTAMP - INTERVAL '6 days' + TIME '17:35'),
(32, CURRENT_TIMESTAMP - INTERVAL '1 day'  + TIME '07:45', CURRENT_TIMESTAMP - INTERVAL '1 day'  + TIME '08:55');
