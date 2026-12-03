-- ============================================================================
-- IronLedger: Seed Dataset
-- 5 Plans, 6 Trainers, 32 Members, 38 Subscriptions, 72 Payments,
-- 130+ Attendance Logs, 24 Workout Sessions, 12 Equipment Assets
-- Reference Date: 2026-12-02
-- ============================================================================

PRAGMA foreign_keys = ON;

-- 1. Membership Plans
INSERT INTO membership_plans (plan_id, plan_name, duration_days, monthly_fee, max_pt_sessions, tier_level, description, is_active) VALUES
(1, 'Essential Cardio',      30,  35.00,  0, 'Basic',       'Full access to cardio deck, locker rooms, and stretching studio.', 1),
(2, 'Strength & Conditioning',30,  59.00,  1, 'Standard',    'All floor zones including Olympic lifting platforms plus 1 monthly PT assessment.', 1),
(3, 'Quarterly Performance',  90,  53.00,  4, 'Performance', '90-day commitment with recovery lounge and 4 guided PT sessions.', 1),
(4, 'Athletic Pro',          30,  99.00,  4, 'Performance', 'Unlimited group classes, recovery suite, and 4 monthly PT sessions.', 1),
(5, 'Annual Executive',     365,  80.00, 24, 'Executive',   'Year-round priority coaching, nutrition check-ins, and 24 annual PT sessions.', 1);

-- 2. Trainers
INSERT INTO trainers (trainer_id, full_name, email, phone, specialization, hourly_rate, hire_date, status) VALUES
(1, 'Arjun Mehta',    'arjun.mehta@ironledger.fit',    '+1-555-0101', 'Olympic Lifting',         65.00, '2024-03-15', 'Active'),
(2, 'Elena Rostova',  'elena.rostova@ironledger.fit',  '+1-555-0102', 'HIIT & Metabolic',        60.00, '2024-06-01', 'Active'),
(3, 'Marcus Vance',   'marcus.vance@ironledger.fit',   '+1-555-0103', 'Mobility & Rehab',        70.00, '2023-11-10', 'Active'),
(4, 'Priya Nair',     'priya.nair@ironledger.fit',     '+1-555-0104', 'Bodybuilding & Hypertrophy', 58.00, '2025-01-20', 'Active'),
(5, 'Devon Brooks',   'devon.brooks@ironledger.fit',   '+1-555-0105', 'Endurance & Conditioning',55.00, '2025-04-12', 'Active'),
(6, 'Hannah Lindqvist','hannah.l@ironledger.fit',      '+1-555-0106', 'Athletic Performance',    68.00, '2024-09-05', 'On Leave');

-- 3. Members (32 Realistic Members)
INSERT INTO members (member_id, full_name, email, phone, date_of_birth, gender, emergency_contact, joined_date, member_status) VALUES
(1,  'Aarav Sharma',      'aarav.sharma@mail.com',     '+1-555-1001', '1997-04-18', 'Male',   '+1-555-9001', '2026-06-10', 'Active'),
(2,  'Maya Lin',          'maya.lin@mail.com',         '+1-555-1002', '1999-09-22', 'Female', '+1-555-9002', '2026-06-15', 'Active'),
(3,  'Liam OConnor',      'liam.oconnor@mail.com',     '+1-555-1003', '1993-01-12', 'Male',   '+1-555-9003', '2026-06-22', 'Active'),
(4,  'Sofia Alvarez',     'sofia.alvarez@mail.com',    '+1-555-1004', '1996-11-05', 'Female', '+1-555-9004', '2026-07-01', 'Active'),
(5,  'Noah Patel',        'noah.patel@mail.com',       '+1-555-1005', '1998-07-30', 'Male',   '+1-555-9005', '2026-07-05', 'Active'),
(6,  'Chloe Bennett',     'chloe.bennett@mail.com',    '+1-555-1006', '2000-02-14', 'Female', '+1-555-9006', '2026-07-11', 'Active'),
(7,  'Ethan Kim',         'ethan.kim@mail.com',        '+1-555-1007', '1994-12-03', 'Male',   '+1-555-9007', '2026-07-18', 'Active'),
(8,  'Zara Hassan',       'zara.hassan@mail.com',      '+1-555-1008', '1995-05-27', 'Female', '+1-555-9008', '2026-07-24', 'Active'),
(9,  'Lucas Moreau',      'lucas.moreau@mail.com',     '+1-555-1009', '1991-08-19', 'Male',   '+1-555-9009', '2026-08-01', 'Active'),
(10, 'Ananya Iyer',       'ananya.iyer@mail.com',      '+1-555-1010', '2001-03-09', 'Female', '+1-555-9010', '2026-08-06', 'Active'),
(11, 'Julian Carter',     'julian.carter@mail.com',    '+1-555-1011', '1992-10-11', 'Male',   '+1-555-9011', '2026-08-14', 'Active'),
(12, 'Nadia Kowalski',    'nadia.kowalski@mail.com',   '+1-555-1012', '1997-06-25', 'Female', '+1-555-9012', '2026-08-19', 'Active'),
(13, 'Rohan Verma',       'rohan.verma@mail.com',      '+1-555-1013', '1998-01-29', 'Male',   '+1-555-9013', '2026-08-25', 'Active'),
(14, 'Grace Thompson',    'grace.t@mail.com',          '+1-555-1014', '1995-09-17', 'Female', '+1-555-9014', '2026-09-02', 'Active'),
(15, 'Daniel Silva',      'daniel.silva@mail.com',     '+1-555-1015', '1990-04-04', 'Male',   '+1-555-9015', '2026-09-07', 'Active'),
(16, 'Meera Krishnan',    'meera.k@mail.com',          '+1-555-1016', '1999-12-21', 'Female', '+1-555-9016', '2026-09-12', 'Active'),
(17, 'Owen Gallagher',    'owen.g@mail.com',           '+1-555-1017', '1996-07-08', 'Male',   '+1-555-9017', '2026-09-18', 'Active'),
(18, 'Tessa Nguyen',      'tessa.nguyen@mail.com',     '+1-555-1018', '2000-11-16', 'Female', '+1-555-9018', '2026-09-25', 'Active'),
(19, 'Kabir Malhotra',    'kabir.m@mail.com',          '+1-555-1019', '1994-03-02', 'Male',   '+1-555-9019', '2026-10-01', 'Active'),
(20, 'Clara Jensen',      'clara.jensen@mail.com',     '+1-555-1020', '1997-08-13', 'Female', '+1-555-9020', '2026-10-05', 'Active'),
(21, 'Samuel Adeyemi',    'samuel.a@mail.com',         '+1-555-1021', '1993-05-19', 'Male',   '+1-555-9021', '2026-10-10', 'Active'),
(22, 'Isabelle Laurent',  'isabelle.l@mail.com',       '+1-555-1022', '1998-10-28', 'Female', '+1-555-9022', '2026-10-15', 'Active'),
(23, 'Vikram Joshi',      'vikram.joshi@mail.com',     '+1-555-1023', '1996-02-07', 'Male',   '+1-555-9023', '2026-10-20', 'Active'),
(24, 'Hannah Park',       'hannah.park@mail.com',      '+1-555-1024', '2001-06-14', 'Female', '+1-555-9024', '2026-10-25', 'Active'),
(25, 'Matteo Rossi',      'matteo.rossi@mail.com',     '+1-555-1025', '1992-09-01', 'Male',   '+1-555-9025', '2026-11-01', 'Active'),
(26, 'Nora Lindholm',     'nora.lindholm@mail.com',    '+1-555-1026', '1999-01-23', 'Female', '+1-555-9026', '2026-11-04', 'Active'),
(27, 'Caleb Wright',      'caleb.wright@mail.com',     '+1-555-1027', '1995-07-11', 'Male',   '+1-555-9027', '2026-11-08', 'Active'),
(28, 'Sana Mirza',        'sana.mirza@mail.com',       '+1-555-1028', '1998-04-30', 'Female', '+1-555-9028', '2026-11-12', 'Active'),
(29, 'Victor Morales',    'victor.m@mail.com',         '+1-555-1029', '1989-12-09', 'Male',   '+1-555-9029', '2026-07-15', 'Paused'),
(30, 'Elena Novak',       'elena.novak@mail.com',      '+1-555-1030', '1995-03-17', 'Female', '+1-555-9030', '2026-07-20', 'Inactive'),
(31, 'Ryan Cooper',       'ryan.cooper@mail.com',      '+1-555-1031', '1993-11-26', 'Male',   '+1-555-9031', '2026-08-03', 'Inactive'),
(32, 'Devika Rao',        'devika.rao@mail.com',       '+1-555-1032', '2000-05-06', 'Non-Binary', '+1-555-9032', '2026-11-18', 'Active');

-- 4. Subscriptions (38 rows — includes historical renewals + active + expiring + pending)
INSERT INTO subscriptions (subscription_id, member_id, plan_id, assigned_trainer_id, start_date, end_date, status, auto_renew) VALUES
-- Historical expired/renewed cycles
(1,  1,  2, 1, '2026-06-10', '2026-09-08', 'Expired', 1),
(2,  2,  1, NULL, '2026-06-15', '2026-09-13', 'Expired', 0),
(3,  3,  4, 2, '2026-06-22', '2026-09-20', 'Expired', 1),
(4,  4,  2, 4, '2026-07-01', '2026-09-29', 'Expired', 1),
(5,  29, 2, 3, '2026-07-15', '2026-10-13', 'Expired', 0),
(6,  30, 1, NULL, '2026-07-20', '2026-10-18', 'Expired', 0),
-- Active & Current Subscriptions
(7,  1,  4, 1, '2026-09-09', '2026-12-20', 'Active', 1),
(8,  2,  3, 5, '2026-09-14', '2026-12-13', 'Active', 1), -- expiring within 14 days
(9,  3,  5, 2, '2026-09-21', '2027-09-21', 'Active', 1),
(10, 4,  4, 4, '2026-09-30', '2026-12-29', 'Active', 1),
(11, 5,  2, 1, '2026-11-05', '2026-12-05', 'Active', 0), -- expiring in 3 days!
(12, 6,  4, 2, '2026-11-11', '2026-12-11', 'Active', 1), -- expiring in 9 days!
(13, 7,  3, 3, '2026-09-18', '2026-12-17', 'Active', 1),
(14, 8,  5, 4, '2026-07-24', '2027-07-24', 'Active', 1),
(15, 9,  2, 1, '2026-11-01', '2026-12-31', 'Active', 1),
(16, 10, 1, NULL, '2026-11-06', '2026-12-06', 'Active', 0), -- expiring in 4 days!
(17, 11, 4, 3, '2026-11-14', '2026-12-14', 'Active', 1), -- expiring in 12 days!
(18, 12, 3, 2, '2026-09-19', '2026-12-18', 'Active', 0),
(19, 13, 2, 5, '2026-11-10', '2026-12-25', 'Active', 1),
(20, 14, 5, 1, '2026-09-02', '2027-09-02', 'Active', 1),
(21, 15, 4, 4, '2026-11-07', '2026-12-07', 'Active', 1), -- expiring in 5 days!
(22, 16, 1, NULL, '2026-11-12', '2026-12-22', 'Active', 0),
(23, 17, 2, 3, '2026-11-18', '2026-12-18', 'Active', 1),
(24, 18, 3, 2, '2026-09-25', '2026-12-24', 'Active', 1),
(25, 19, 4, 1, '2026-11-01', '2026-12-31', 'Active', 1),
(26, 20, 2, 4, '2026-11-05', '2026-12-20', 'Active', 1),
(27, 21, 5, 5, '2026-10-10', '2027-10-10', 'Active', 1),
(28, 22, 1, NULL, '2026-11-15', '2026-12-15', 'Active', 0), -- expiring in 13 days!
(29, 23, 3, 1, '2026-10-20', '2027-01-18', 'Active', 1),
(30, 24, 4, 2, '2026-11-25', '2026-12-25', 'Active', 1),
(31, 25, 2, 3, '2026-11-01', '2026-12-31', 'Active', 1),
(32, 26, 4, 4, '2026-11-04', '2027-01-04', 'Active', 1),
(33, 27, 1, NULL, '2026-11-08', '2026-12-28', 'Active', 0),
(34, 28, 3, 5, '2026-11-12', '2027-02-10', 'Active', 1),
(35, 31, 2, 5, '2026-08-03', '2026-11-01', 'Expired', 0),
(36, 32, 4, 2, '2026-11-18', '2026-12-18', 'Pending_Payment', 1),
(37, 29, 2, 3, '2026-11-20', '2026-12-20', 'Pending_Payment', 0),
(38, 1,  2, 1, '2026-07-10', '2026-08-09', 'Expired', 0),
(39, 30, 1, NULL, '2026-11-01', '2026-12-01', 'Cancelled', 0);

-- 5. Payments (72 settled & pending invoice rows from July 2026 to Dec 2026)
INSERT INTO payments (subscription_id, amount_paid, payment_date, payment_method, invoice_ref, payment_status) VALUES
-- July 2026
(1,  59.00, '2026-07-02', 'UPI',        'INV-202607-001', 'Completed'),
(2,  35.00, '2026-07-05', 'Card',       'INV-202607-002', 'Completed'),
(3,  99.00, '2026-07-06', 'Card',       'INV-202607-003', 'Completed'),
(4,  59.00, '2026-07-01', 'UPI',        'INV-202607-004', 'Completed'),
(5,  59.00, '2026-07-15', 'NetBanking', 'INV-202607-005', 'Completed'),
(6,  35.00, '2026-07-20', 'Cash',       'INV-202607-006', 'Completed'),
(14, 960.00,'2026-07-24', 'NetBanking', 'INV-202607-007', 'Completed'),
-- August 2026
(1,  59.00, '2026-08-02', 'UPI',        'INV-202608-001', 'Completed'),
(2,  35.00, '2026-08-05', 'Card',       'INV-202608-002', 'Completed'),
(3,  99.00, '2026-08-06', 'Card',       'INV-202608-003', 'Completed'),
(4,  59.00, '2026-08-01', 'UPI',        'INV-202608-004', 'Completed'),
(5,  59.00, '2026-08-15', 'NetBanking', 'INV-202608-005', 'Completed'),
(6,  35.00, '2026-08-20', 'Cash',       'INV-202608-006', 'Completed'),
(35, 59.00, '2026-08-03', 'UPI',        'INV-202608-007', 'Completed'),
(11, 59.00, '2026-08-11', 'Card',       'INV-202608-008', 'Completed'),
(12, 99.00, '2026-08-12', 'UPI',        'INV-202608-009', 'Completed'),
(15, 59.00, '2026-08-14', 'Card',       'INV-202608-010', 'Completed'),
-- September 2026
(7,  99.00, '2026-09-09', 'UPI',        'INV-202609-001', 'Completed'),
(8,  159.00,'2026-09-14', 'Card',       'INV-202609-002', 'Completed'),
(9,  960.00,'2026-09-21', 'NetBanking', 'INV-202609-003', 'Completed'),
(10, 99.00, '2026-09-30', 'UPI',        'INV-202609-004', 'Completed'),
(13, 159.00,'2026-09-18', 'Card',       'INV-202609-005', 'Completed'),
(18, 159.00,'2026-09-19', 'UPI',        'INV-202609-006', 'Completed'),
(20, 960.00,'2026-09-02', 'Card',       'INV-202609-007', 'Completed'),
(24, 159.00,'2026-09-25', 'NetBanking', 'INV-202609-008', 'Completed'),
(35, 59.00, '2026-09-03', 'UPI',        'INV-202609-009', 'Completed'),
(11, 59.00, '2026-09-11', 'Card',       'INV-202609-010', 'Completed'),
(12, 99.00, '2026-09-12', 'UPI',        'INV-202609-011', 'Completed'),
-- October 2026
(7,  99.00, '2026-10-09', 'UPI',        'INV-202610-001', 'Completed'),
(10, 99.00, '2026-10-10', 'UPI',        'INV-202610-002', 'Completed'),
(11, 59.00, '2026-10-05', 'Card',       'INV-202610-003', 'Completed'),
(12, 99.00, '2026-10-11', 'UPI',        'INV-202610-004', 'Completed'),
(15, 59.00, '2026-10-01', 'Card',       'INV-202610-005', 'Completed'),
(16, 35.00, '2026-10-06', 'Cash',       'INV-202610-006', 'Completed'),
(17, 99.00, '2026-10-14', 'UPI',        'INV-202610-007', 'Completed'),
(19, 59.00, '2026-10-10', 'UPI',        'INV-202610-008', 'Completed'),
(21, 99.00, '2026-10-07', 'Card',       'INV-202610-009', 'Completed'),
(22, 35.00, '2026-10-12', 'UPI',        'INV-202610-010', 'Completed'),
(23, 59.00, '2026-10-18', 'Card',       'INV-202610-011', 'Completed'),
(25, 99.00, '2026-10-01', 'Card',       'INV-202610-012', 'Completed'),
(26, 59.00, '2026-10-05', 'UPI',        'INV-202610-013', 'Completed'),
(27, 960.00,'2026-10-10', 'NetBanking', 'INV-202610-014', 'Completed'),
(28, 35.00, '2026-10-15', 'Cash',       'INV-202610-015', 'Completed'),
(29, 159.00,'2026-10-20', 'Card',       'INV-202610-016', 'Completed'),
(30, 99.00, '2026-10-25', 'UPI',        'INV-202610-017', 'Completed'),
-- November 2026
(7,  99.00, '2026-11-09', 'UPI',        'INV-202611-001', 'Completed'),
(10, 99.00, '2026-11-10', 'UPI',        'INV-202611-002', 'Completed'),
(11, 59.00, '2026-11-05', 'Card',       'INV-202611-003', 'Completed'),
(12, 99.00, '2026-11-11', 'UPI',        'INV-202611-004', 'Completed'),
(15, 59.00, '2026-11-01', 'Card',       'INV-202611-005', 'Completed'),
(16, 35.00, '2026-11-06', 'Cash',       'INV-202611-006', 'Completed'),
(17, 99.00, '2026-11-14', 'UPI',        'INV-202611-007', 'Completed'),
(19, 59.00, '2026-11-10', 'UPI',        'INV-202611-008', 'Completed'),
(21, 99.00, '2026-11-07', 'Card',       'INV-202611-009', 'Completed'),
(22, 35.00, '2026-11-12', 'UPI',        'INV-202611-010', 'Completed'),
(23, 59.00, '2026-11-18', 'Card',       'INV-202611-011', 'Completed'),
(25, 99.00, '2026-11-01', 'Card',       'INV-202611-012', 'Completed'),
(26, 59.00, '2026-11-05', 'UPI',        'INV-202611-013', 'Completed'),
(28, 35.00, '2026-11-15', 'Cash',       'INV-202611-014', 'Completed'),
(30, 99.00, '2026-11-25', 'UPI',        'INV-202611-015', 'Completed'),
(31, 59.00, '2026-11-01', 'Card',       'INV-202611-016', 'Completed'),
(32, 99.00, '2026-11-04', 'UPI',        'INV-202611-017', 'Completed'),
(33, 35.00, '2026-11-08', 'UPI',        'INV-202611-018', 'Completed'),
(34, 159.00,'2026-11-12', 'NetBanking', 'INV-202611-019', 'Completed'),
(36, 99.00, '2026-11-18', 'UPI',        'INV-202611-020', 'Pending'),
(37, 59.00, '2026-11-20', 'Card',       'INV-202611-021', 'Pending'),
-- Early December 2026
(7,  99.00, '2026-12-01', 'UPI',        'INV-202612-001', 'Completed'),
(15, 59.00, '2026-12-01', 'Card',       'INV-202612-002', 'Completed'),
(25, 99.00, '2026-12-01', 'Card',       'INV-202612-003', 'Completed'),
(31, 59.00, '2026-12-01', 'UPI',        'INV-202612-004', 'Completed'),
(26, 59.00, '2026-12-02', 'UPI',        'INV-202612-005', 'Completed'),
(10, 99.00, '2026-12-02', 'NetBanking', 'INV-202612-006', 'Completed');

-- 6. Workout Sessions (Non-overlapping 1-on-1 PT Sessions)
INSERT INTO workout_sessions (trainer_id, member_id, session_date, start_time, end_time, focus_area, session_status) VALUES
(1, 1,  '2026-11-28', '07:00', '08:00', 'Snatch & Clean Mechanics',      'Completed'),
(1, 5,  '2026-11-28', '08:30', '09:30', 'Barbell Squat Progression',     'Completed'),
(1, 14, '2026-12-02', '07:00', '08:00', 'Overhead Press & Core',         'Completed'),
(1, 19, '2026-12-03', '17:00', '18:00', 'Deadlift Force Production',     'Scheduled'),
(1, 23, '2026-12-03', '18:15', '19:15', 'Olympic Pulling Technique',     'Scheduled'),
(2, 3,  '2026-11-29', '06:30', '07:30', 'Metabolic Conditioning Circuit','Completed'),
(2, 6,  '2026-11-30', '18:00', '19:00', 'Row & Sled Threshold Intervals','Completed'),
(2, 12, '2026-12-02', '17:30', '18:30', 'VO2 Max Ergometer Repeats',     'Scheduled'),
(2, 18, '2026-12-04', '07:00', '08:00', 'Kettlebell Complex Conditioning','Scheduled'),
(2, 24, '2026-12-04', '18:00', '19:00', 'Anaerobic Sprint Prep',         'Scheduled'),
(3, 7,  '2026-11-27', '09:00', '10:00', 'Thoracic & Hip Mobility Flow',  'Completed'),
(3, 11, '2026-12-01', '10:00', '11:00', 'Shoulder Scapular Stability',   'Completed'),
(3, 17, '2026-12-03', '09:30', '10:30', 'Ankle Dorsiflexion & Squat',    'Scheduled'),
(3, 25, '2026-12-05', '11:00', '12:00', 'Lower Back Decompression',      'Scheduled'),
(4, 4,  '2026-11-28', '17:00', '18:00', 'Upper Hypertrophy Volume',      'Completed'),
(4, 8,  '2026-11-30', '18:00', '19:00', 'Posterior Chain & Glute Block', 'Completed'),
(4, 15, '2026-12-02', '18:30', '19:30', 'Push Day Tempo Training',       'Scheduled'),
(4, 20, '2026-12-03', '17:00', '18:00', 'Pull Day Mechanics',            'Scheduled'),
(4, 26, '2026-12-04', '19:00', '20:00', 'Core & Arm Isolation',          'Scheduled'),
(5, 2,  '2026-11-29', '07:00', '08:00', '10K Base Aerobic Pacing',       'Completed'),
(5, 13, '2026-12-01', '06:30', '07:30', 'Zone 2 Endurance Block',        'Completed'),
(5, 21, '2026-12-03', '06:30', '07:30', 'Triathlon Brick Conditioning',  'Scheduled'),
(5, 28, '2026-12-04', '17:30', '18:30', 'SkiErg & Assault Bike Splits',  'Scheduled'),
(1, 9,  '2026-12-05', '08:00', '09:00', 'Front Squat Benchmark Test',    'Scheduled');

-- 7. Attendance Logs (Rich peak-hour distribution + intentional 14+ day gaps on members 5, 10, 12, 16, 22, 27)
INSERT INTO attendance_logs (member_id, check_in_at, check_out_at, zone_accessed) VALUES
-- Active regulars (Recent Nov 20 – Dec 02, strong 06-08 & 17-20 peaks)
(1,  '2026-11-20 06:45', '2026-11-20 08:05', 'Free Weights'),
(1,  '2026-11-23 06:50', '2026-11-23 08:10', 'Free Weights'),
(1,  '2026-11-26 07:00', '2026-11-26 08:15', 'Functional'),
(1,  '2026-11-28 06:55', '2026-11-28 08:20', 'Free Weights'),
(1,  '2026-12-01 06:40', '2026-12-01 07:55', 'Free Weights'),
(1,  '2026-12-02 07:05', NULL,               'Free Weights'),

(2,  '2026-11-21 07:15', '2026-11-21 08:25', 'Cardio'),
(2,  '2026-11-24 07:20', '2026-11-24 08:20', 'Cardio'),
(2,  '2026-11-27 07:10', '2026-11-27 08:15', 'Functional'),
(2,  '2026-11-29 06:55', '2026-11-29 08:10', 'Cardio'),
(2,  '2026-12-01 07:30', '2026-12-01 08:40', 'Cardio'),

(3,  '2026-11-19 17:45', '2026-11-19 19:00', 'Functional'),
(3,  '2026-11-22 18:10', '2026-11-22 19:25', 'Free Weights'),
(3,  '2026-11-25 18:00', '2026-11-25 19:15', 'Functional'),
(3,  '2026-11-29 06:25', '2026-11-29 07:45', 'Functional'),
(3,  '2026-12-01 17:50', '2026-12-01 19:05', 'Recovery'),

(4,  '2026-11-20 17:15', '2026-11-20 18:30', 'Free Weights'),
(4,  '2026-11-24 17:30', '2026-11-24 18:45', 'Free Weights'),
(4,  '2026-11-28 16:55', '2026-11-28 18:15', 'Free Weights'),
(4,  '2026-12-01 17:20', '2026-12-01 18:35', 'Group Studio'),

(6,  '2026-11-22 18:05', '2026-11-22 19:15', 'Group Studio'),
(6,  '2026-11-26 18:15', '2026-11-26 19:20', 'Functional'),
(6,  '2026-11-30 17:55', '2026-11-30 19:10', 'Functional'),
(6,  '2026-12-02 18:05', NULL,               'Group Studio'),

(7,  '2026-11-21 09:05', '2026-11-21 10:15', 'Recovery'),
(7,  '2026-11-24 09:15', '2026-11-24 10:20', 'Functional'),
(7,  '2026-11-27 08:55', '2026-11-27 10:10', 'Recovery'),
(7,  '2026-12-01 09:10', '2026-12-01 10:25', 'Free Weights'),

(8,  '2026-11-20 18:20', '2026-11-20 19:35', 'Free Weights'),
(8,  '2026-11-23 18:30', '2026-11-23 19:40', 'Free Weights'),
(8,  '2026-11-26 18:15', '2026-11-26 19:30', 'Cardio'),
(8,  '2026-11-30 17:55', '2026-11-30 19:15', 'Free Weights'),
(8,  '2026-12-02 18:10', NULL,               'Free Weights'),

(9,  '2026-11-21 07:45', '2026-11-21 08:55', 'Free Weights'),
(9,  '2026-11-25 07:50', '2026-11-25 09:00', 'Free Weights'),
(9,  '2026-11-29 08:05', '2026-11-29 09:15', 'Cardio'),
(9,  '2026-12-01 07:40', '2026-12-01 08:50', 'Free Weights'),

(11, '2026-11-22 10:05', '2026-11-22 11:10', 'Recovery'),
(11, '2026-11-27 10:15', '2026-11-27 11:20', 'Functional'),
(11, '2026-12-01 09:55', '2026-12-01 11:15', 'Recovery'),

(13, '2026-11-20 06:25', '2026-11-20 07:35', 'Cardio'),
(13, '2026-11-24 06:30', '2026-11-24 07:40', 'Cardio'),
(13, '2026-11-28 06:20', '2026-11-28 07:30', 'Functional'),
(13, '2026-12-01 06:25', '2026-12-01 07:40', 'Cardio'),

(14, '2026-11-21 07:05', '2026-11-21 08:15', 'Free Weights'),
(14, '2026-11-25 07:10', '2026-11-25 08:20', 'Free Weights'),
(14, '2026-11-29 07:00', '2026-11-29 08:15', 'Recovery'),
(14, '2026-12-02 06:55', '2026-12-02 08:10', 'Free Weights'),

(15, '2026-11-22 18:30', '2026-11-22 19:45', 'Free Weights'),
(15, '2026-11-26 18:25', '2026-11-26 19:40', 'Free Weights'),
(15, '2026-11-30 18:40', '2026-11-30 19:50', 'Group Studio'),

(17, '2026-11-23 12:15', '2026-11-23 13:15', 'Functional'),
(17, '2026-11-27 12:20', '2026-11-27 13:20', 'Free Weights'),
(17, '2026-12-01 12:10', '2026-12-01 13:15', 'Recovery'),

(18, '2026-11-21 17:10', '2026-11-21 18:25', 'Group Studio'),
(18, '2026-11-25 17:15', '2026-11-25 18:30', 'Functional'),
(18, '2026-11-29 17:20', '2026-11-29 18:35', 'Cardio'),
(18, '2026-12-02 17:10', NULL,               'Functional'),

(19, '2026-11-22 17:05', '2026-11-22 18:20', 'Free Weights'),
(19, '2026-11-26 17:15', '2026-11-26 18:30', 'Free Weights'),
(19, '2026-11-30 17:00', '2026-11-30 18:15', 'Free Weights'),

(20, '2026-11-23 19:05', '2026-11-23 20:15', 'Free Weights'),
(20, '2026-11-27 19:10', '2026-11-27 20:20', 'Cardio'),
(20, '2026-12-01 19:00', '2026-12-01 20:10', 'Free Weights'),

(21, '2026-11-20 06:15', '2026-11-20 07:30', 'Cardio'),
(21, '2026-11-24 06:20', '2026-11-24 07:35', 'Functional'),
(21, '2026-11-28 06:30', '2026-11-28 07:45', 'Cardio'),
(21, '2026-12-02 06:20', '2026-12-02 07:35', 'Cardio'),

(23, '2026-11-22 18:20', '2026-11-22 19:30', 'Free Weights'),
(23, '2026-11-26 18:10', '2026-11-26 19:25', 'Free Weights'),
(23, '2026-11-30 18:15', '2026-11-30 19:30', 'Functional'),

(24, '2026-11-21 18:05', '2026-11-21 19:15', 'Group Studio'),
(24, '2026-11-25 18:15', '2026-11-25 19:20', 'Functional'),
(24, '2026-11-29 18:10', '2026-11-29 19:25', 'Group Studio'),
(24, '2026-12-01 18:20', '2026-12-01 19:30', 'Cardio'),

(25, '2026-11-23 11:05', '2026-11-23 12:10', 'Recovery'),
(25, '2026-11-27 11:10', '2026-11-27 12:15', 'Free Weights'),
(25, '2026-12-01 11:00', '2026-12-01 12:05', 'Recovery'),

(26, '2026-11-20 19:05', '2026-11-20 20:15', 'Free Weights'),
(26, '2026-11-24 19:10', '2026-11-24 20:20', 'Group Studio'),
(26, '2026-11-28 19:00', '2026-11-28 20:10', 'Free Weights'),
(26, '2026-12-02 19:05', NULL,               'Free Weights'),

(28, '2026-11-21 17:35', '2026-11-21 18:45', 'Cardio'),
(28, '2026-11-26 17:30', '2026-11-26 18:40', 'Functional'),
(28, '2026-11-30 17:40', '2026-11-30 18:50', 'Cardio'),

(32, '2026-11-25 08:15', '2026-11-25 09:20', 'Group Studio'),
(32, '2026-11-29 08:20', '2026-11-29 09:25', 'Cardio'),

-- Earlier November / October visits for peak-hour & churn-risk testing (14+ days inactive!)
(5,  '2026-11-06 07:10', '2026-11-06 08:15', 'Free Weights'),
(5,  '2026-11-11 07:20', '2026-11-11 08:25', 'Free Weights'), -- 21 days ago
(10, '2026-11-07 18:10', '2026-11-07 19:05', 'Cardio'),
(10, '2026-11-12 18:05', '2026-11-12 19:00', 'Cardio'),       -- 20 days ago
(12, '2026-11-08 17:30', '2026-11-08 18:35', 'Functional'),
(12, '2026-11-14 17:45', '2026-11-14 18:45', 'Functional'),   -- 18 days ago
(16, '2026-11-09 06:50', '2026-11-09 07:50', 'Cardio'),
(16, '2026-11-15 07:00', '2026-11-15 08:00', 'Cardio'),       -- 17 days ago
(22, '2026-11-10 19:15', '2026-11-10 20:10', 'Cardio'),
(22, '2026-11-16 19:20', '2026-11-16 20:15', 'Cardio'),       -- 16 days ago
(27, '2026-11-11 16:40', '2026-11-11 17:40', 'Cardio'),
(27, '2026-11-17 16:45', '2026-11-17 17:45', 'Cardio'),       -- 15 days ago

-- Historical October visits for longitudinal averages
(1,  '2026-10-12 06:45', '2026-10-12 08:00', 'Free Weights'),
(1,  '2026-10-18 06:50', '2026-10-18 08:05', 'Free Weights'),
(2,  '2026-10-14 07:15', '2026-10-14 08:20', 'Cardio'),
(3,  '2026-10-16 18:05', '2026-10-16 19:20', 'Functional'),
(4,  '2026-10-19 17:20', '2026-10-19 18:30', 'Free Weights'),
(6,  '2026-10-21 18:10', '2026-10-21 19:20', 'Group Studio'),
(7,  '2026-10-22 09:05', '2026-10-22 10:15', 'Recovery'),
(8,  '2026-10-24 18:15', '2026-10-24 19:30', 'Free Weights'),
(9,  '2026-10-25 07:45', '2026-10-25 08:55', 'Free Weights'),
(13, '2026-10-26 06:30', '2026-10-26 07:40', 'Cardio'),
(14, '2026-10-27 07:05', '2026-10-27 08:15', 'Free Weights'),
(15, '2026-10-28 18:30', '2026-10-28 19:45', 'Free Weights'),
(18, '2026-10-29 17:15', '2026-10-29 18:30', 'Functional'),
(21, '2026-10-30 06:20', '2026-10-30 07:35', 'Cardio'),
(24, '2026-10-31 18:10', '2026-10-31 19:20', 'Group Studio');

-- 8. Equipment Maintenance (12 Gym Assets)
INSERT INTO equipment_maintenance (equipment_name, serial_number, zone, purchase_date, last_service_date, next_service_due, condition_status, service_cost) VALUES
('Woodway 4Front Treadmill #1',  'EQ-WW-101', 'Cardio',       '2024-02-10', '2026-10-15', '2027-01-15', 'Operational',      180.00),
('Woodway 4Front Treadmill #2',  'EQ-WW-102', 'Cardio',       '2024-02-10', '2026-08-20', '2026-11-20', 'Maintenance Due',  210.00),
('Concept2 RowErg Model D #1',   'EQ-C2-201', 'Cardio',       '2024-05-01', '2026-11-01', '2027-02-01', 'Operational',       95.00),
('Concept2 SkiErg Floor Unit',   'EQ-C2-204', 'Functional',   '2024-08-14', '2026-09-10', '2026-12-10', 'Maintenance Due',  110.00),
('Rogue Monster Squat Rack #1',  'EQ-RG-301', 'Free Weights', '2023-11-01', '2026-10-05', '2027-04-05', 'Operational',       75.00),
('Eleiko IWF Competition Bar',   'EQ-EL-309', 'Free Weights', '2024-01-18', '2026-11-12', '2027-05-12', 'Operational',       60.00),
('Hammer Strength Leg Press',    'EQ-HS-402', 'Free Weights', '2023-12-05', '2026-07-15', '2026-11-15', 'Under Repair',     420.00),
('Assault AirBike Classic #3',   'EQ-AB-503', 'Functional',   '2025-01-10', '2026-10-28', '2027-01-28', 'Operational',       85.00),
('Torque Tank M4 Sled',          'EQ-TT-508', 'Functional',   '2025-03-22', '2026-11-04', '2027-02-04', 'Operational',       70.00),
('Keiser M3i Spin Bike #12',     'EQ-KS-612', 'Group Studio', '2024-06-15', '2026-08-25', '2026-11-25', 'Maintenance Due',  130.00),
('Normatec 3 Recovery Boots',    'EQ-NM-701', 'Recovery',     '2025-05-12', '2026-10-20', '2027-01-20', 'Operational',       65.00),
('Cryo Recovery Cold Plunge',    'EQ-CR-705', 'Recovery',     '2025-02-01', '2026-11-18', '2026-12-18', 'Operational',      290.00);
