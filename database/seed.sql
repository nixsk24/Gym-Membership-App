-- IronPulse Athletics Seed Data
-- 4 plans, 5 trainers, 32 members, 36 subscriptions, 55 payments, 12 sessions, 42 bookings, attendance logs

INSERT INTO membership_plans (plan_code, plan_name, monthly_price, duration_days, access_level, class_credits_per_month, guest_passes_per_month, description, is_featured)
VALUES
  ('OPEN-FLOOR', 'Base Strength', 89.00, 30, '24/7 Strength & Conditioning Floor', 2, 0, 'Full access to calibrated Eleiko barbells, Olympic platforms, sprint turf, and locker suites.', FALSE),
  ('ATHLETE-PRO', 'Athlete All-Access', 149.00, 30, 'All-Zones + Unlimited Studio Classes', 99, 2, 'Unlimited coach-led strength, hypertrophy, and metabolic conditioning sessions plus two guest passes monthly.', TRUE),
  ('RECOVERY-PLUS', 'Performance + Recovery', 199.00, 30, 'All-Zones + Sauna, Cold Plunge & Assessment', 99, 4, 'Includes infrared cedar sauna, 39°F stainless cold plunge suite, and monthly force-plate diagnostics.', FALSE),
  ('FOUNDERS-ANNUAL', 'Founders Club Annual', 1548.00, 365, 'Private Locker + Priority Coaching', 99, 6, 'Annual commitment with reserved locker storage, priority class booking window, and quarterly 1-on-1 programming.', FALSE)
ON CONFLICT (plan_code) DO NOTHING;

INSERT INTO trainers (full_name, email, specialty, certification, years_experience, bio, hourly_rate)
VALUES
  ('Marcus Vance', 'marcus.vance@ironpulse.fit', 'Olympic Weightlifting & Power', 'USAW Level 2 · CSCS', 11, 'Former collegiate strength director specializing in snatch/clean mechanics and maximal force development.', 125.00),
  ('Elena Rostova', 'elena.rostova@ironpulse.fit', 'Metabolic Conditioning & Hyrox', 'EXOS Performance Specialist', 8, 'Designs threshold intervals, sled work, and aerobic capacity blocks for hybrid endurance athletes.', 115.00),
  ('Devon Brooks', 'devon.brooks@ironpulse.fit', 'Hypertrophy & Biomechanics', 'NASM-PES · Precision Nutrition', 9, 'Focuses on joint-friendly resistance profiles, tempo programming, and lean tissue symmetry.', 110.00),
  ('Sora Takahashi', 'sora.takahashi@ironpulse.fit', 'Mobility, Spine & Kettlebell Sport', 'FRCms · SFG Level II', 7, 'Blends end-range articular control with ballistic kettlebell complexes for resilient movement.', 105.00),
  ('Camille Laurent', 'camille.laurent@ironpulse.fit', 'Sprint Mechanics & Athletic Speed', 'ALTIS Sprint Coach · CSCS', 10, 'Coaches acceleration mechanics, plyometrics, and turf sprint conditioning for field athletes.', 120.00)
ON CONFLICT (email) DO NOTHING;
