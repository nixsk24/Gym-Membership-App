import fs from 'node:fs/promises';
import path from 'node:path';
import pg from 'pg';
import type {
  AdminAttendanceData,
  AdminOverviewData,
  AttendanceRecord,
  ExpiringSubscription,
  MemberBooking,
  MemberPortalData,
  MemberProfile,
  MembershipPlan,
  MonthlyRevenueByPlan,
  PaymentRecord,
  Trainer,
  WorkoutSession,
} from '../types.ts';

const { Pool } = pg;

interface SubscriptionRow {
  subscription_id: number;
  member_id: number;
  plan_id: number;
  start_date: string;
  end_date: string;
  status: 'active' | 'expired' | 'cancelled';
  auto_renew: boolean;
  created_at: string;
}

interface MemberRow {
  member_id: number;
  full_name: string;
  email: string;
  phone: string;
  emergency_contact: string;
  joined_at: string;
  member_status: 'active' | 'frozen' | 'inactive';
}

interface PaymentRow {
  payment_id: number;
  subscription_id: number;
  member_id: number;
  amount: number;
  payment_method: 'card' | 'ach' | 'apple_pay' | 'desk';
  payment_status: 'paid' | 'refunded' | 'pending';
  receipt_code: string;
  paid_at: string;
}

interface SessionRow {
  session_id: number;
  trainer_id: number;
  title: string;
  category: string;
  studio_zone: string;
  session_date: string;
  start_time: string;
  duration_minutes: number;
  max_capacity: number;
  intensity_level: 'Foundation' | 'Intermediate' | 'High Output';
}

interface BookingRow {
  booking_id: number;
  session_id: number;
  member_id: number;
  booking_status: 'confirmed' | 'cancelled' | 'attended';
  booked_at: string;
}

function isoDateOffset(daysOffset: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysOffset);
  return d.toISOString().slice(0, 10);
}

function isoTimestampOffset(daysOffset: number, hour = 8, minute = 15): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysOffset);
  d.setUTCHours(hour, minute, 0, 0);
  return d.toISOString();
}

function buildSeedState() {
  const plans: MembershipPlan[] = [
    {
      plan_id: 1,
      plan_code: 'OPEN-FLOOR',
      plan_name: 'Base Strength',
      monthly_price: 89,
      duration_days: 30,
      access_level: '24/7 Strength & Conditioning Floor',
      class_credits_per_month: 2,
      guest_passes_per_month: 0,
      description:
        'Full access to calibrated Eleiko barbells, Olympic platforms, sprint turf, and locker suites.',
      is_featured: false,
    },
    {
      plan_id: 2,
      plan_code: 'ATHLETE-PRO',
      plan_name: 'Athlete All-Access',
      monthly_price: 149,
      duration_days: 30,
      access_level: 'All-Zones + Unlimited Studio Classes',
      class_credits_per_month: 99,
      guest_passes_per_month: 2,
      description:
        'Unlimited coach-led strength, hypertrophy, and metabolic conditioning sessions plus two guest passes monthly.',
      is_featured: true,
    },
    {
      plan_id: 3,
      plan_code: 'RECOVERY-PLUS',
      plan_name: 'Performance + Recovery',
      monthly_price: 199,
      duration_days: 30,
      access_level: 'All-Zones + Sauna, Cold Plunge & Assessment',
      class_credits_per_month: 99,
      guest_passes_per_month: 4,
      description:
        'Includes infrared cedar sauna, 39°F stainless cold plunge suite, and monthly force-plate diagnostics.',
      is_featured: false,
    },
    {
      plan_id: 4,
      plan_code: 'FOUNDERS-ANNUAL',
      plan_name: 'Founders Club Annual',
      monthly_price: 1548,
      duration_days: 365,
      access_level: 'Private Locker + Priority Coaching',
      class_credits_per_month: 99,
      guest_passes_per_month: 6,
      description:
        'Annual commitment with reserved locker storage, priority class booking window, and quarterly 1-on-1 programming.',
      is_featured: false,
    },
  ];

  const trainers: Trainer[] = [
    {
      trainer_id: 1,
      full_name: 'Marcus Vance',
      email: 'marcus.vance@ironpulse.fit',
      specialty: 'Olympic Weightlifting & Power',
      certification: 'USAW Level 2 · CSCS',
      years_experience: 11,
      bio: 'Former collegiate strength director specializing in snatch/clean mechanics and maximal force development.',
      hourly_rate: 125,
      is_active: true,
    },
    {
      trainer_id: 2,
      full_name: 'Elena Rostova',
      email: 'elena.rostova@ironpulse.fit',
      specialty: 'Metabolic Conditioning & Hyrox',
      certification: 'EXOS Performance Specialist',
      years_experience: 8,
      bio: 'Designs threshold intervals, sled work, and aerobic capacity blocks for hybrid endurance athletes.',
      hourly_rate: 115,
      is_active: true,
    },
    {
      trainer_id: 3,
      full_name: 'Devon Brooks',
      email: 'devon.brooks@ironpulse.fit',
      specialty: 'Hypertrophy & Biomechanics',
      certification: 'NASM-PES · Precision Nutrition',
      years_experience: 9,
      bio: 'Focuses on joint-friendly resistance profiles, tempo programming, and lean tissue symmetry.',
      hourly_rate: 110,
      is_active: true,
    },
    {
      trainer_id: 4,
      full_name: 'Sora Takahashi',
      email: 'sora.takahashi@ironpulse.fit',
      specialty: 'Mobility, Spine & Kettlebell Sport',
      certification: 'FRCms · SFG Level II',
      years_experience: 7,
      bio: 'Blends end-range articular control with ballistic kettlebell complexes for resilient movement.',
      hourly_rate: 105,
      is_active: true,
    },
    {
      trainer_id: 5,
      full_name: 'Camille Laurent',
      email: 'camille.laurent@ironpulse.fit',
      specialty: 'Sprint Mechanics & Athletic Speed',
      certification: 'ALTIS Sprint Coach · CSCS',
      years_experience: 10,
      bio: 'Coaches acceleration mechanics, plyometrics, and turf sprint conditioning for field athletes.',
      hourly_rate: 120,
      is_active: true,
    },
  ];

  const memberSeeds: Array<[string, string, string, string, 'active' | 'frozen' | 'inactive']> = [
    ['Jordan Mercer', 'jordan.mercer@example.com', '(415) 555-0101', 'Clara Mercer · (415) 555-0191', 'active'],
    ['Maya Lin', 'maya.lin@example.com', '(415) 555-0102', 'Kenji Lin · (415) 555-0192', 'active'],
    ['Liam OConnor', 'liam.oconnor@example.com', '(415) 555-0103', 'Nora OConnor · (415) 555-0193', 'active'],
    ['Nadia Alvarez', 'nadia.alvarez@example.com', '(415) 555-0104', 'Mateo Alvarez · (415) 555-0194', 'active'],
    ['Ethan Sterling', 'ethan.sterling@example.com', '(415) 555-0105', 'Grace Sterling · (415) 555-0195', 'active'],
    ['Priya Nair', 'priya.nair@example.com', '(415) 555-0106', 'Rohan Nair · (415) 555-0196', 'active'],
    ['Caleb Park', 'caleb.park@example.com', '(415) 555-0107', 'Hannah Park · (415) 555-0197', 'active'],
    ['Zoe Castellanos', 'zoe.castellanos@example.com', '(415) 555-0108', 'Luis Castellanos · (415) 555-0198', 'active'],
    ['Noah Lindqvist', 'noah.lindqvist@example.com', '(415) 555-0109', 'Freja Lindqvist · (415) 555-0199', 'active'],
    ['Tessa Vance', 'tessa.vance@example.com', '(415) 555-0110', 'Derek Vance · (415) 555-0200', 'active'],
    ['Omar Farooq', 'omar.farooq@example.com', '(415) 555-0111', 'Leila Farooq · (415) 555-0201', 'active'],
    ['Claire Beaumont', 'claire.beaumont@example.com', '(415) 555-0112', 'Paul Beaumont · (415) 555-0202', 'active'],
    ['Gavin Morales', 'gavin.morales@example.com', '(415) 555-0113', 'Sofia Morales · (415) 555-0203', 'active'],
    ['Avery Chen', 'avery.chen@example.com', '(415) 555-0114', 'David Chen · (415) 555-0204', 'active'],
    ['Julian Ross', 'julian.ross@example.com', '(415) 555-0115', 'Elena Ross · (415) 555-0205', 'active'],
    ['Kira Volkov', 'kira.volkov@example.com', '(415) 555-0116', 'Anton Volkov · (415) 555-0206', 'active'],
    ['Mateo Silva', 'mateo.silva@example.com', '(415) 555-0117', 'Lucia Silva · (415) 555-0207', 'active'],
    ['Sienna Blake', 'sienna.blake@example.com', '(415) 555-0118', 'Owen Blake · (415) 555-0208', 'active'],
    ['Darius Cole', 'darius.cole@example.com', '(415) 555-0119', 'Simone Cole · (415) 555-0209', 'active'],
    ['Hannah Kim', 'hannah.kim@example.com', '(415) 555-0120', 'Minho Kim · (415) 555-0210', 'active'],
    ['Lucas Meyer', 'lucas.meyer@example.com', '(415) 555-0121', 'Anna Meyer · (415) 555-0211', 'active'],
    ['Ruby Gallagher', 'ruby.gallagher@example.com', '(415) 555-0122', 'Sean Gallagher · (415) 555-0212', 'active'],
    ['Victor Adeyemi', 'victor.adeyemi@example.com', '(415) 555-0123', 'Bisi Adeyemi · (415) 555-0213', 'active'],
    ['Chloe Bennett', 'chloe.bennett@example.com', '(415) 555-0124', 'Mark Bennett · (415) 555-0214', 'active'],
    ['Rafael Ortiz', 'rafael.ortiz@example.com', '(415) 555-0125', 'Carmen Ortiz · (415) 555-0215', 'active'],
    ['Iris Novak', 'iris.novak@example.com', '(415) 555-0126', 'Milan Novak · (415) 555-0216', 'active'],
    ['Samir Patel', 'samir.patel@example.com', '(415) 555-0127', 'Anita Patel · (415) 555-0217', 'active'],
    ['Freya Lindholm', 'freya.lindholm@example.com', '(415) 555-0128', 'Soren Lindholm · (415) 555-0218', 'active'],
    ['Isaac Thorne', 'isaac.thorne@example.com', '(415) 555-0129', 'Rachel Thorne · (415) 555-0219', 'frozen'],
    ['Morgan Hale', 'morgan.hale@example.com', '(415) 555-0130', 'Drew Hale · (415) 555-0220', 'active'],
    ['Leo Takahashi', 'leo.takahashi@example.com', '(415) 555-0131', 'Mika Takahashi · (415) 555-0221', 'inactive'],
    ['Clara Jensen', 'clara.jensen@example.com', '(415) 555-0132', 'Henrik Jensen · (415) 555-0222', 'active'],
  ];

  const members: MemberRow[] = memberSeeds.map((seed, idx) => ({
    member_id: idx + 1,
    full_name: seed[0],
    email: seed[1],
    phone: seed[2],
    emergency_contact: seed[3],
    joined_at: isoTimestampOffset(-(120 - idx * 3), 10, 0),
    member_status: seed[4],
  }));

  const subscriptions: SubscriptionRow[] = [];
  let subId = 1;
  // 32 primary subscriptions (including some expiring within 14 days and 2 expired/inactive)
  for (let i = 0; i < members.length; i++) {
    const member = members[i];
    const planId = (i % 4) + 1;
    const plan = plans.find((p) => p.plan_id === planId)!;
    const isExpired = member.member_status === 'inactive';
    const isExpiringSoon = i >= 24 && i <= 29 && !isExpired;
    const endOffset = isExpired ? -8 : isExpiringSoon ? (i - 23) * 2 : 18 + (i % 12);
    const startOffset = endOffset - plan.duration_days;
    subscriptions.push({
      subscription_id: subId++,
      member_id: member.member_id,
      plan_id: plan.plan_id,
      start_date: isoDateOffset(startOffset),
      end_date: isoDateOffset(endOffset),
      status: isExpired ? 'expired' : 'active',
      auto_renew: i % 5 !== 0,
      created_at: isoTimestampOffset(startOffset, 9, 30),
    });
  }
  // 4 historical renewals to reach 36 subscriptions
  for (let j = 0; j < 4; j++) {
    const planId = (j % 3) + 1;
    subscriptions.push({
      subscription_id: subId++,
      member_id: j + 1,
      plan_id: planId,
      start_date: isoDateOffset(-95),
      end_date: isoDateOffset(-65),
      status: 'expired',
      auto_renew: true,
      created_at: isoTimestampOffset(-95, 9, 0),
    });
  }

  const payments: PaymentRow[] = [];
  const methods: Array<'card' | 'ach' | 'apple_pay' | 'desk'> = ['card', 'apple_pay', 'ach', 'card', 'desk'];
  let payId = 1;
  // 36 initial payments tied to subscriptions + 19 prior cycle payments = 55 payments
  for (const sub of subscriptions) {
    const plan = plans.find((p) => p.plan_id === sub.plan_id)!;
    payments.push({
      payment_id: payId,
      subscription_id: sub.subscription_id,
      member_id: sub.member_id,
      amount: plan.monthly_price,
      payment_method: methods[payId % methods.length],
      payment_status: 'paid',
      receipt_code: `IP-${String(1000 + payId)}`,
      paid_at: sub.created_at,
    });
    payId++;
  }
  for (let k = 0; k < 19; k++) {
    const sub = subscriptions[k];
    const plan = plans.find((p) => p.plan_id === sub.plan_id)!;
    payments.push({
      payment_id: payId,
      subscription_id: sub.subscription_id,
      member_id: sub.member_id,
      amount: plan.monthly_price,
      payment_method: methods[payId % methods.length],
      payment_status: 'paid',
      receipt_code: `IP-${String(1000 + payId)}`,
      paid_at: isoTimestampOffset(-(32 + k), 11, 20),
    });
    payId++;
  }

  const sessions: SessionRow[] = [
    {
      session_id: 1,
      trainer_id: 1,
      title: 'Olympic Barbell Foundations',
      category: 'Weightlifting',
      studio_zone: 'Platform Bay A',
      session_date: isoDateOffset(0),
      start_time: '06:30',
      duration_minutes: 60,
      max_capacity: 6,
      intensity_level: 'Intermediate',
    },
    {
      session_id: 2,
      trainer_id: 2,
      title: 'Engine 45 · Hyrox Conditioning',
      category: 'Conditioning',
      studio_zone: 'Sprint Turf Track',
      session_date: isoDateOffset(0),
      start_time: '07:30',
      duration_minutes: 45,
      max_capacity: 14,
      intensity_level: 'High Output',
    },
    {
      session_id: 3,
      trainer_id: 3,
      title: 'Upper Posterior Hypertrophy',
      category: 'Strength',
      studio_zone: 'Rack Floor West',
      session_date: isoDateOffset(0),
      start_time: '12:00',
      duration_minutes: 55,
      max_capacity: 12,
      intensity_level: 'Intermediate',
    },
    {
      session_id: 4,
      trainer_id: 4,
      title: 'Kettlebell Flow & Thoracic Control',
      category: 'Mobility',
      studio_zone: 'Studio B',
      session_date: isoDateOffset(0),
      start_time: '17:30',
      duration_minutes: 50,
      max_capacity: 12,
      intensity_level: 'Foundation',
    },
    {
      session_id: 5,
      trainer_id: 5,
      title: 'Acceleration & Sled Mechanics',
      category: 'Speed',
      studio_zone: 'Sprint Turf Track',
      session_date: isoDateOffset(1),
      start_time: '06:30',
      duration_minutes: 50,
      max_capacity: 10,
      intensity_level: 'High Output',
    },
    {
      session_id: 6,
      trainer_id: 1,
      title: 'Heavy Squat & Pull Clinic',
      category: 'Weightlifting',
      studio_zone: 'Platform Bay A',
      session_date: isoDateOffset(1),
      start_time: '18:00',
      duration_minutes: 65,
      max_capacity: 8,
      intensity_level: 'High Output',
    },
    {
      session_id: 7,
      trainer_id: 2,
      title: 'Threshold Erg & Ski Intervals',
      category: 'Conditioning',
      studio_zone: 'Endurance Lab',
      session_date: isoDateOffset(2),
      start_time: '07:00',
      duration_minutes: 45,
      max_capacity: 16,
      intensity_level: 'High Output',
    },
    {
      session_id: 8,
      trainer_id: 3,
      title: 'Lower Biomechanics & Tempo',
      category: 'Strength',
      studio_zone: 'Rack Floor West',
      session_date: isoDateOffset(2),
      start_time: '17:30',
      duration_minutes: 60,
      max_capacity: 12,
      intensity_level: 'Intermediate',
    },
    {
      session_id: 9,
      trainer_id: 4,
      title: 'Contrast Recovery & Breathwork',
      category: 'Recovery',
      studio_zone: 'Recovery Suite',
      session_date: isoDateOffset(3),
      start_time: '19:00',
      duration_minutes: 45,
      max_capacity: 8,
      intensity_level: 'Foundation',
    },
    {
      session_id: 10,
      trainer_id: 5,
      title: 'Plyometric Power Lab',
      category: 'Speed',
      studio_zone: 'Sprint Turf Track',
      session_date: isoDateOffset(4),
      start_time: '08:00',
      duration_minutes: 50,
      max_capacity: 10,
      intensity_level: 'Intermediate',
    },
    {
      session_id: 11,
      trainer_id: 1,
      title: 'Clean & Jerk Technical Block',
      category: 'Weightlifting',
      studio_zone: 'Platform Bay A',
      session_date: isoDateOffset(5),
      start_time: '09:30',
      duration_minutes: 60,
      max_capacity: 8,
      intensity_level: 'Intermediate',
    },
    {
      session_id: 12,
      trainer_id: 2,
      title: 'Saturday Team Metcon 60',
      category: 'Conditioning',
      studio_zone: 'Main Arena',
      session_date: isoDateOffset(6),
      start_time: '10:00',
      duration_minutes: 60,
      max_capacity: 18,
      intensity_level: 'High Output',
    },
  ];

  // 42 bookings across the 12 sessions (session 1 is intentionally 6/6 full to showcase trigger enforcement)
  const bookingPairs: Array<[number, number]> = [
    [1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6], // Session 1 full (6/6)
    [2, 2], [2, 7], [2, 8], [2, 9], [2, 10],
    [3, 1], [3, 11], [3, 12], [3, 13],
    [4, 14], [4, 15], [4, 16],
    [5, 3], [5, 17], [5, 18], [5, 19],
    [6, 4], [6, 20], [6, 21],
    [7, 5], [7, 22], [7, 23], [7, 24],
    [8, 6], [8, 25], [8, 26],
    [9, 7], [9, 27], [9, 28],
    [10, 8], [10, 30],
    [11, 9], [11, 32],
    [12, 1], [12, 10], [12, 11],
  ];

  const bookings: BookingRow[] = bookingPairs.map(([session_id, member_id], idx) => ({
    booking_id: idx + 1,
    session_id,
    member_id,
    booking_status: 'confirmed',
    booked_at: isoTimestampOffset(-1, 14, idx % 55),
  }));

  const zones = ['Strength Floor', 'Olympic Platforms', 'Sprint Turf Track', 'Recovery Suite', 'Studio B'];
  const checkMethods: Array<'portal_pass' | 'front_desk' | 'nfc_band'> = ['nfc_band', 'portal_pass', 'front_desk'];
  const attendance: AttendanceRecord[] = Array.from({ length: 18 }, (_, i) => ({
    attendance_id: i + 1,
    member_id: (i % 20) + 1,
    check_in_time: isoTimestampOffset(i < 6 ? 0 : -(i % 4), 6 + (i % 12), (i * 11) % 60),
    zone_entered: zones[i % zones.length],
    check_in_method: checkMethods[i % checkMethods.length],
  }));

  return {
    plans,
    trainers,
    members,
    subscriptions,
    payments,
    sessions,
    bookings,
    attendance,
  };
}

class GymRepository {
  private pool: pg.Pool | null = null;
  private pgReady = false;
  private state = buildSeedState();

  async init(): Promise<void> {
    const dbUrl = process.env.DATABASE_URL?.trim();
    if (!dbUrl) {
      return;
    }

    try {
      this.pool = new Pool({ connectionString: dbUrl });
      const check = await this.pool.query(
        "SELECT to_regclass('public.members') AS reg",
      );
      if (!check.rows[0]?.reg) {
        const schemaSql = await fs.readFile(path.resolve('database/schema.sql'), 'utf-8');
        const viewsSql = await fs.readFile(path.resolve('database/views.sql'), 'utf-8');
        const seedSql = await fs.readFile(path.resolve('database/seed.sql'), 'utf-8');
        await this.pool.query(schemaSql);
        await this.pool.query(viewsSql);
        await this.pool.query(seedSql);
      }
      this.pgReady = true;
    } catch (err) {
      console.warn('[IronPulse] PostgreSQL unavailable, using embedded in-memory store:', (err as Error).message);
      this.pool = null;
      this.pgReady = false;
    }
  }

  private buildProfile(member: MemberRow): MemberProfile {
    const memberSubs = this.state.subscriptions
      .filter((s) => s.member_id === member.member_id)
      .sort((a, b) => {
        if (a.status === 'active' && b.status !== 'active') return -1;
        if (b.status === 'active' && a.status !== 'active') return 1;
        return b.end_date.localeCompare(a.end_date);
      });
    const sub = memberSubs[0] ?? null;
    const plan = sub ? this.state.plans.find((p) => p.plan_id === sub.plan_id) ?? null : null;

    return {
      member_id: member.member_id,
      full_name: member.full_name,
      email: member.email,
      phone: member.phone,
      emergency_contact: member.emergency_contact,
      member_status: member.member_status,
      joined_at: member.joined_at,
      subscription_id: sub?.subscription_id ?? null,
      plan_id: plan?.plan_id ?? null,
      plan_code: plan?.plan_code ?? null,
      plan_name: plan?.plan_name ?? null,
      monthly_price: plan?.monthly_price ?? null,
      access_level: plan?.access_level ?? null,
      start_date: sub?.start_date ?? null,
      end_date: sub?.end_date ?? null,
      subscription_status: sub?.status ?? null,
      auto_renew: sub?.auto_renew ?? false,
    };
  }

  async getPlans(): Promise<MembershipPlan[]> {
    if (this.pgReady && this.pool) {
      const res = await this.pool.query('SELECT * FROM membership_plans ORDER BY monthly_price ASC');
      return res.rows.map((r) => ({ ...r, monthly_price: Number(r.monthly_price) }));
    }
    return [...this.state.plans];
  }

  async getTrainers(): Promise<Trainer[]> {
    if (this.pgReady && this.pool) {
      const res = await this.pool.query(`
        SELECT t.*, w.scheduled_sessions::int, w.total_bookings::int, w.total_capacity::int
        FROM trainers t
        LEFT JOIN vw_trainer_workload w ON w.trainer_id = t.trainer_id
        WHERE t.is_active = TRUE
        ORDER BY t.trainer_id ASC
      `);
      return res.rows.map((r) => ({ ...r, hourly_rate: Number(r.hourly_rate) }));
    }

    return this.state.trainers.map((t) => {
      const tSessions = this.state.sessions.filter((s) => s.trainer_id === t.trainer_id);
      const sessionIds = new Set(tSessions.map((s) => s.session_id));
      const booked = this.state.bookings.filter(
        (b) => sessionIds.has(b.session_id) && b.booking_status !== 'cancelled',
      ).length;
      const cap = tSessions.reduce((acc, s) => acc + s.max_capacity, 0);
      return {
        ...t,
        scheduled_sessions: tSessions.length,
        total_bookings: booked,
        total_capacity: cap,
      };
    });
  }

  async getSessions(): Promise<WorkoutSession[]> {
    if (this.pgReady && this.pool) {
      const res = await this.pool.query(`
        SELECT ws.*, t.full_name AS trainer_name, t.specialty AS trainer_specialty,
               COUNT(sb.booking_id) FILTER (WHERE sb.booking_status IN ('confirmed', 'attended'))::int AS booked_count
        FROM workout_sessions ws
        JOIN trainers t ON t.trainer_id = ws.trainer_id
        LEFT JOIN session_bookings sb ON sb.session_id = ws.session_id
        GROUP BY ws.session_id, t.full_name, t.specialty
        ORDER BY ws.session_date ASC, ws.start_time ASC
      `);
      return res.rows.map((r) => ({
        ...r,
        session_date: new Date(r.session_date).toISOString().slice(0, 10),
        spots_remaining: Math.max(0, r.max_capacity - r.booked_count),
      }));
    }

    return this.state.sessions
      .map((s) => {
        const trainer = this.state.trainers.find((t) => t.trainer_id === s.trainer_id)!;
        const bookedCount = this.state.bookings.filter(
          (b) => b.session_id === s.session_id && b.booking_status !== 'cancelled',
        ).length;
        return {
          ...s,
          trainer_name: trainer.full_name,
          trainer_specialty: trainer.specialty,
          booked_count: bookedCount,
          spots_remaining: Math.max(0, s.max_capacity - bookedCount),
        };
      })
      .sort((a, b) => `${a.session_date} ${a.start_time}`.localeCompare(`${b.session_date} ${b.start_time}`));
  }

  async joinMember(input: {
    full_name: string;
    email: string;
    phone: string;
    emergency_contact: string;
    plan_id: number;
    payment_method: 'card' | 'ach' | 'apple_pay' | 'desk';
    auto_renew?: boolean;
  }): Promise<{ member: MemberProfile; receipt_code: string; amount: number }> {
    const emailNorm = input.email.trim().toLowerCase();
    const plan = this.state.plans.find((p) => p.plan_id === Number(input.plan_id));
    if (!plan) {
      throw new Error('Selected membership plan does not exist.');
    }

    if (this.pgReady && this.pool) {
      const client = await this.pool.connect();
      try {
        await client.query('BEGIN');
        let memberRes = await client.query('SELECT * FROM members WHERE LOWER(email) = $1', [emailNorm]);
        let memberId: number;
        if (memberRes.rows.length > 0) {
          memberId = memberRes.rows[0].member_id;
          await client.query(
            `UPDATE members SET full_name = $1, phone = $2, emergency_contact = $3, member_status = 'active' WHERE member_id = $4`,
            [input.full_name.trim(), input.phone.trim(), input.emergency_contact.trim(), memberId],
          );
          await client.query(
            `UPDATE subscriptions SET status = 'cancelled' WHERE member_id = $1 AND status = 'active'`,
            [memberId],
          );
        } else {
          memberRes = await client.query(
            `INSERT INTO members (full_name, email, phone, emergency_contact, member_status)
             VALUES ($1, $2, $3, $4, 'active') RETURNING member_id`,
            [input.full_name.trim(), emailNorm, input.phone.trim(), input.emergency_contact.trim()],
          );
          memberId = memberRes.rows[0].member_id;
        }

        const subRes = await client.query(
          `INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status, auto_renew)
           VALUES ($1, $2, CURRENT_DATE, CURRENT_DATE + ($3 || ' days')::INTERVAL, 'active', $4)
           RETURNING subscription_id`,
          [memberId, plan.plan_id, plan.duration_days, input.auto_renew ?? true],
        );
        const subscriptionId = subRes.rows[0].subscription_id;
        const receiptCode = `IP-${Math.floor(100000 + Math.random() * 900000)}`;

        await client.query(
          `INSERT INTO payments (subscription_id, member_id, amount, payment_method, payment_status, receipt_code)
           VALUES ($1, $2, $3, $4, 'paid', $5)`,
          [subscriptionId, memberId, plan.monthly_price, input.payment_method, receiptCode],
        );
        await client.query('COMMIT');
        const profileRes = await client.query('SELECT * FROM vw_active_member_profiles WHERE member_id = $1', [memberId]);
        return {
          member: profileRes.rows[0],
          receipt_code: receiptCode,
          amount: plan.monthly_price,
        };
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    }

    // In-memory ACID transaction
    const existing = this.state.members.find((m) => m.email.toLowerCase() === emailNorm);
    let member: MemberRow;
    if (existing) {
      existing.full_name = input.full_name.trim();
      existing.phone = input.phone.trim();
      existing.emergency_contact = input.emergency_contact.trim();
      existing.member_status = 'active';
      for (const s of this.state.subscriptions) {
        if (s.member_id === existing.member_id && s.status === 'active') {
          s.status = 'cancelled';
        }
      }
      member = existing;
    } else {
      const nextId = Math.max(0, ...this.state.members.map((m) => m.member_id)) + 1;
      member = {
        member_id: nextId,
        full_name: input.full_name.trim(),
        email: emailNorm,
        phone: input.phone.trim(),
        emergency_contact: input.emergency_contact.trim(),
        joined_at: new Date().toISOString(),
        member_status: 'active',
      };
      this.state.members.push(member);
    }

    const nextSubId = Math.max(0, ...this.state.subscriptions.map((s) => s.subscription_id)) + 1;
    const subscription: SubscriptionRow = {
      subscription_id: nextSubId,
      member_id: member.member_id,
      plan_id: plan.plan_id,
      start_date: isoDateOffset(0),
      end_date: isoDateOffset(plan.duration_days),
      status: 'active',
      auto_renew: input.auto_renew ?? true,
      created_at: new Date().toISOString(),
    };
    this.state.subscriptions.push(subscription);

    const nextPayId = Math.max(0, ...this.state.payments.map((p) => p.payment_id)) + 1;
    const receiptCode = `IP-${1000 + nextPayId}`;
    this.state.payments.push({
      payment_id: nextPayId,
      subscription_id: subscription.subscription_id,
      member_id: member.member_id,
      amount: plan.monthly_price,
      payment_method: input.payment_method,
      payment_status: 'paid',
      receipt_code: receiptCode,
      paid_at: new Date().toISOString(),
    });

    return {
      member: this.buildProfile(member),
      receipt_code: receiptCode,
      amount: plan.monthly_price,
    };
  }

  async bookSession(sessionId: number, email: string): Promise<{ booking_id: number; session_title: string }> {
    const emailNorm = email.trim().toLowerCase();

    if (this.pgReady && this.pool) {
      const memberRes = await this.pool.query(
        `SELECT member_id, member_status FROM members WHERE LOWER(email) = $1`,
        [emailNorm],
      );
      if (memberRes.rows.length === 0) {
        throw new Error('No member account matches that email. Join a plan first or try jordan.mercer@example.com.');
      }
      const member = memberRes.rows[0];
      if (member.member_status !== 'active') {
        throw new Error('Your membership status must be active to book a coached class.');
      }
      const sessionRes = await this.pool.query(`SELECT title FROM workout_sessions WHERE session_id = $1`, [sessionId]);
      if (sessionRes.rows.length === 0) {
        throw new Error('Workout session not found.');
      }
      const res = await this.pool.query(
        `INSERT INTO session_bookings (session_id, member_id, booking_status) VALUES ($1, $2, 'confirmed') RETURNING booking_id`,
        [sessionId, member.member_id],
      );
      return { booking_id: res.rows[0].booking_id, session_title: sessionRes.rows[0].title };
    }

    const member = this.state.members.find((m) => m.email.toLowerCase() === emailNorm);
    if (!member) {
      throw new Error('No member account matches that email. Join a plan first or try jordan.mercer@example.com.');
    }
    if (member.member_status !== 'active') {
      throw new Error('Your membership status must be active to book a coached class.');
    }
    const session = this.state.sessions.find((s) => s.session_id === sessionId);
    if (!session) {
      throw new Error('Workout session not found.');
    }

    const existingBooking = this.state.bookings.find(
      (b) => b.session_id === sessionId && b.member_id === member.member_id && b.booking_status !== 'cancelled',
    );
    if (existingBooking) {
      throw new Error('You already have a confirmed spot in this session.');
    }

    // Enforce trg_enforce_session_capacity semantics
    const bookedCount = this.state.bookings.filter(
      (b) => b.session_id === sessionId && b.booking_status !== 'cancelled',
    ).length;
    if (bookedCount >= session.max_capacity) {
      throw new Error(`Session capacity reached (${bookedCount}/${session.max_capacity}). Please choose another time slot.`);
    }

    const cancelledExisting = this.state.bookings.find(
      (b) => b.session_id === sessionId && b.member_id === member.member_id && b.booking_status === 'cancelled',
    );
    if (cancelledExisting) {
      cancelledExisting.booking_status = 'confirmed';
      cancelledExisting.booked_at = new Date().toISOString();
      return { booking_id: cancelledExisting.booking_id, session_title: session.title };
    }

    const nextBookingId = Math.max(0, ...this.state.bookings.map((b) => b.booking_id)) + 1;
    this.state.bookings.push({
      booking_id: nextBookingId,
      session_id: sessionId,
      member_id: member.member_id,
      booking_status: 'confirmed',
      booked_at: new Date().toISOString(),
    });
    return { booking_id: nextBookingId, session_title: session.title };
  }

  async lookupMemberPortal(email: string): Promise<MemberPortalData | null> {
    const emailNorm = email.trim().toLowerCase();

    if (this.pgReady && this.pool) {
      const profRes = await this.pool.query(
        `SELECT * FROM vw_active_member_profiles WHERE LOWER(email) = $1`,
        [emailNorm],
      );
      if (profRes.rows.length === 0) return null;
      const member = profRes.rows[0];
      const memberId = member.member_id;
      const [payRes, bookRes, attRes] = await Promise.all([
        this.pool.query(
          `SELECT pay.*, p.plan_name FROM payments pay
           JOIN subscriptions s ON s.subscription_id = pay.subscription_id
           JOIN membership_plans p ON p.plan_id = s.plan_id
           WHERE pay.member_id = $1 ORDER BY pay.paid_at DESC`,
          [memberId],
        ),
        this.pool.query(
          `SELECT sb.booking_id, sb.session_id, sb.booking_status, sb.booked_at,
                  ws.title, ws.category, ws.studio_zone, ws.session_date, ws.start_time, ws.duration_minutes,
                  t.full_name AS trainer_name
           FROM session_bookings sb
           JOIN workout_sessions ws ON ws.session_id = sb.session_id
           JOIN trainers t ON t.trainer_id = ws.trainer_id
           WHERE sb.member_id = $1 ORDER BY ws.session_date ASC, ws.start_time ASC`,
          [memberId],
        ),
        this.pool.query(
          `SELECT * FROM attendance_logs WHERE member_id = $1 ORDER BY check_in_time DESC LIMIT 12`,
          [memberId],
        ),
      ]);
      return {
        member: {
          ...member,
          monthly_price: member.monthly_price ? Number(member.monthly_price) : null,
        },
        payments: payRes.rows.map((r) => ({ ...r, amount: Number(r.amount) })),
        bookings: bookRes.rows.map((r) => ({
          ...r,
          session_date: new Date(r.session_date).toISOString().slice(0, 10),
        })),
        attendance: attRes.rows,
      };
    }

    const memberRow = this.state.members.find((m) => m.email.toLowerCase() === emailNorm);
    if (!memberRow) return null;

    const payments: PaymentRecord[] = this.state.payments
      .filter((p) => p.member_id === memberRow.member_id)
      .map((p) => {
        const sub = this.state.subscriptions.find((s) => s.subscription_id === p.subscription_id);
        const plan = sub ? this.state.plans.find((pl) => pl.plan_id === sub.plan_id) : null;
        return {
          ...p,
          plan_name: plan?.plan_name ?? 'Club Plan',
        };
      })
      .sort((a, b) => b.paid_at.localeCompare(a.paid_at));

    const bookings: MemberBooking[] = this.state.bookings
      .filter((b) => b.member_id === memberRow.member_id)
      .map((b) => {
        const session = this.state.sessions.find((s) => s.session_id === b.session_id)!;
        const trainer = this.state.trainers.find((t) => t.trainer_id === session.trainer_id)!;
        return {
          booking_id: b.booking_id,
          session_id: b.session_id,
          title: session.title,
          category: session.category,
          studio_zone: session.studio_zone,
          session_date: session.session_date,
          start_time: session.start_time,
          duration_minutes: session.duration_minutes,
          trainer_name: trainer.full_name,
          booking_status: b.booking_status,
          booked_at: b.booked_at,
        };
      })
      .sort((a, b) => `${a.session_date} ${a.start_time}`.localeCompare(`${b.session_date} ${b.start_time}`));

    const attendance = this.state.attendance
      .filter((a) => a.member_id === memberRow.member_id)
      .sort((a, b) => b.check_in_time.localeCompare(a.check_in_time));

    return {
      member: this.buildProfile(memberRow),
      payments,
      bookings,
      attendance,
    };
  }

  async checkInMember(email: string, zoneEntered: string): Promise<AttendanceRecord> {
    const emailNorm = email.trim().toLowerCase();
    const zone = zoneEntered.trim() || 'Strength Floor';

    if (this.pgReady && this.pool) {
      const mRes = await this.pool.query(
        `SELECT member_id, member_status FROM members WHERE LOWER(email) = $1`,
        [emailNorm],
      );
      if (mRes.rows.length === 0) throw new Error('Member not found.');
      if (mRes.rows[0].member_status !== 'active') throw new Error('Active membership required for club check-in.');
      const ins = await this.pool.query(
        `INSERT INTO attendance_logs (member_id, zone_entered, check_in_method)
         VALUES ($1, $2, 'portal_pass') RETURNING *`,
        [mRes.rows[0].member_id, zone],
      );
      return ins.rows[0];
    }

    const member = this.state.members.find((m) => m.email.toLowerCase() === emailNorm);
    if (!member) throw new Error('Member not found.');
    if (member.member_status !== 'active') throw new Error('Active membership required for club check-in.');

    const nextId = Math.max(0, ...this.state.attendance.map((a) => a.attendance_id)) + 1;
    const record: AttendanceRecord = {
      attendance_id: nextId,
      member_id: member.member_id,
      check_in_time: new Date().toISOString(),
      zone_entered: zone,
      check_in_method: 'portal_pass',
    };
    this.state.attendance.unshift(record);
    return record;
  }

  async cancelBooking(bookingId: number): Promise<void> {
    if (this.pgReady && this.pool) {
      await this.pool.query(
        `UPDATE session_bookings SET booking_status = 'cancelled' WHERE booking_id = $1`,
        [bookingId],
      );
      return;
    }
    const booking = this.state.bookings.find((b) => b.booking_id === bookingId);
    if (!booking) throw new Error('Booking not found.');
    booking.booking_status = 'cancelled';
  }

  async getAdminOverview(): Promise<AdminOverviewData> {
    if (this.pgReady && this.pool) {
      const [profilesRes, revRes, trainerRes, expRes, attRes] = await Promise.all([
        this.pool.query(`SELECT * FROM vw_active_member_profiles ORDER BY member_id DESC`),
        this.pool.query(`SELECT * FROM vw_monthly_revenue_by_plan LIMIT 12`),
        this.getTrainers(),
        this.pool.query(`SELECT * FROM vw_expiring_subscriptions`),
        this.pool.query(`SELECT COUNT(*)::int AS cnt FROM attendance_logs WHERE check_in_time::date = CURRENT_DATE`),
      ]);
      const profiles = profilesRes.rows.map((r) => ({
        ...r,
        monthly_price: r.monthly_price ? Number(r.monthly_price) : null,
      }));
      const activeMembers = profiles.filter((p) => p.member_status === 'active').length;
      const revRows: MonthlyRevenueByPlan[] = revRes.rows.map((r) => ({
        ...r,
        payment_count: Number(r.payment_count),
        total_revenue: Number(r.total_revenue),
      }));
      const latestMonth = revRows[0]?.billing_month;
      const monthlyRevenue = revRows
        .filter((r) => r.billing_month === latestMonth)
        .reduce((acc, r) => acc + r.total_revenue, 0);
      const totalBooked = trainerRes.reduce((acc, t) => acc + (t.total_bookings ?? 0), 0);
      const totalCap = trainerRes.reduce((acc, t) => acc + (t.total_capacity ?? 0), 0);

      return {
        kpis: {
          active_members: activeMembers,
          total_members: profiles.length,
          monthly_revenue: monthlyRevenue,
          expiring_soon_count: expRes.rows.length,
          class_utilization_pct: totalCap > 0 ? Math.round((totalBooked / totalCap) * 100) : 0,
          today_checkins: attRes.rows[0]?.cnt ?? 0,
        },
        revenue_by_plan: revRows,
        trainer_workload: trainerRes,
        expiring_subscriptions: expRes.rows.map((r) => ({
          ...r,
          monthly_price: Number(r.monthly_price),
          days_remaining: Number(r.days_remaining),
          end_date: new Date(r.end_date).toISOString().slice(0, 10),
        })),
        members: profiles,
      };
    }

    const profiles = this.state.members
      .map((m) => this.buildProfile(m))
      .sort((a, b) => b.member_id - a.member_id);

    const activeMembers = profiles.filter((m) => m.member_status === 'active').length;

    const revMap = new Map<string, MonthlyRevenueByPlan>();
    for (const pay of this.state.payments) {
      if (pay.payment_status !== 'paid') continue;
      const sub = this.state.subscriptions.find((s) => s.subscription_id === pay.subscription_id);
      const plan = sub ? this.state.plans.find((p) => p.plan_id === sub.plan_id) : null;
      if (!plan) continue;
      const month = pay.paid_at.slice(0, 7);
      const key = `${month}::${plan.plan_id}`;
      const existing = revMap.get(key) ?? {
        billing_month: month,
        plan_id: plan.plan_id,
        plan_name: plan.plan_name,
        payment_count: 0,
        total_revenue: 0,
      };
      existing.payment_count += 1;
      existing.total_revenue += pay.amount;
      revMap.set(key, existing);
    }

    const revenueByPlan = Array.from(revMap.values()).sort((a, b) =>
      b.billing_month.localeCompare(a.billing_month) || b.total_revenue - a.total_revenue,
    );
    const latestMonth = revenueByPlan[0]?.billing_month;
    const monthlyRevenue = revenueByPlan
      .filter((r) => r.billing_month === latestMonth)
      .reduce((acc, r) => acc + r.total_revenue, 0);

    const todayStr = isoDateOffset(0);
    const todayCheckins = this.state.attendance.filter((a) => a.check_in_time.slice(0, 10) === todayStr).length;

    const todayMs = Date.parse(todayStr);
    const expiringSubscriptions: ExpiringSubscription[] = this.state.subscriptions
      .filter((s) => s.status === 'active')
      .map((s) => {
        const days = Math.round((Date.parse(s.end_date) - todayMs) / (1000 * 60 * 60 * 24));
        const member = this.state.members.find((m) => m.member_id === s.member_id)!;
        const plan = this.state.plans.find((p) => p.plan_id === s.plan_id)!;
        return {
          subscription_id: s.subscription_id,
          member_id: member.member_id,
          full_name: member.full_name,
          email: member.email,
          plan_name: plan.plan_name,
          monthly_price: plan.monthly_price,
          end_date: s.end_date,
          days_remaining: days,
          auto_renew: s.auto_renew,
        };
      })
      .filter((e) => e.days_remaining <= 14)
      .sort((a, b) => a.days_remaining - b.days_remaining);

    const trainerWorkload = await this.getTrainers();
    const totalBooked = trainerWorkload.reduce((acc, t) => acc + (t.total_bookings ?? 0), 0);
    const totalCap = trainerWorkload.reduce((acc, t) => acc + (t.total_capacity ?? 0), 0);

    return {
      kpis: {
        active_members: activeMembers,
        total_members: profiles.length,
        monthly_revenue: monthlyRevenue,
        expiring_soon_count: expiringSubscriptions.length,
        class_utilization_pct: totalCap > 0 ? Math.round((totalBooked / totalCap) * 100) : 0,
        today_checkins: todayCheckins,
      },
      revenue_by_plan: revenueByPlan,
      trainer_workload: trainerWorkload,
      expiring_subscriptions: expiringSubscriptions,
      members: profiles,
    };
  }

  async getAdminAttendance(): Promise<AdminAttendanceData> {
    if (this.pgReady && this.pool) {
      const [profilesRes, logsRes] = await Promise.all([
        this.pool.query(`SELECT * FROM vw_active_member_profiles WHERE member_status = 'active' ORDER BY full_name ASC`),
        this.pool.query(`
          SELECT al.*, m.full_name AS member_name, p.plan_name
          FROM attendance_logs al
          JOIN members m ON m.member_id = al.member_id
          LEFT JOIN vw_active_member_profiles p ON p.member_id = al.member_id
          ORDER BY al.check_in_time DESC LIMIT 30
        `),
      ]);
      return {
        active_profiles: profilesRes.rows,
        recent_logs: logsRes.rows,
      };
    }

    const activeProfiles = this.state.members
      .filter((m) => m.member_status === 'active')
      .map((m) => this.buildProfile(m))
      .sort((a, b) => a.full_name.localeCompare(b.full_name));

    const recentLogs = this.state.attendance
      .slice()
      .sort((a, b) => b.check_in_time.localeCompare(a.check_in_time))
      .slice(0, 30)
      .map((a) => {
        const member = this.state.members.find((m) => m.member_id === a.member_id);
        const prof = member ? this.buildProfile(member) : null;
        return {
          ...a,
          member_name: member?.full_name ?? 'Member',
          plan_name: prof?.plan_name ?? 'Club Access',
        };
      });

    return {
      active_profiles: activeProfiles,
      recent_logs: recentLogs,
    };
  }

  async renewMemberSubscription(
    memberId: number,
    planId?: number,
    paymentMethod: 'card' | 'ach' | 'apple_pay' | 'desk' = 'desk',
  ): Promise<{ member: MemberProfile; receipt_code: string; amount: number }> {
    if (this.pgReady && this.pool) {
      const client = await this.pool.connect();
      try {
        await client.query('BEGIN');
        const subRes = await client.query(
          `SELECT * FROM subscriptions WHERE member_id = $1 ORDER BY end_date DESC LIMIT 1`,
          [memberId],
        );
        const targetPlanId = planId ?? subRes.rows[0]?.plan_id ?? 2;
        const planRes = await client.query(`SELECT * FROM membership_plans WHERE plan_id = $1`, [targetPlanId]);
        if (planRes.rows.length === 0) throw new Error('Plan not found.');
        const plan = planRes.rows[0];

        await client.query(`UPDATE members SET member_status = 'active' WHERE member_id = $1`, [memberId]);
        await client.query(`UPDATE subscriptions SET status = 'expired' WHERE member_id = $1 AND status = 'active'`, [memberId]);

        const newSub = await client.query(
          `INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status, auto_renew)
           VALUES ($1, $2, CURRENT_DATE, CURRENT_DATE + ($3 || ' days')::INTERVAL, 'active', TRUE)
           RETURNING subscription_id`,
          [memberId, plan.plan_id, plan.duration_days],
        );
        const receiptCode = `IP-${Math.floor(100000 + Math.random() * 900000)}`;
        await client.query(
          `INSERT INTO payments (subscription_id, member_id, amount, payment_method, payment_status, receipt_code)
           VALUES ($1, $2, $3, $4, 'paid', $5)`,
          [newSub.rows[0].subscription_id, memberId, plan.monthly_price, paymentMethod, receiptCode],
        );
        await client.query('COMMIT');
        const prof = await client.query(`SELECT * FROM vw_active_member_profiles WHERE member_id = $1`, [memberId]);
        return { member: prof.rows[0], receipt_code: receiptCode, amount: Number(plan.monthly_price) };
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    }

    const member = this.state.members.find((m) => m.member_id === memberId);
    if (!member) throw new Error('Member not found.');

    const latestSub = this.state.subscriptions
      .filter((s) => s.member_id === memberId)
      .sort((a, b) => b.end_date.localeCompare(a.end_date))[0];
    const targetPlanId = planId ?? latestSub?.plan_id ?? 2;
    const plan = this.state.plans.find((p) => p.plan_id === targetPlanId);
    if (!plan) throw new Error('Plan not found.');

    member.member_status = 'active';
    for (const s of this.state.subscriptions) {
      if (s.member_id === memberId && s.status === 'active') {
        s.status = 'expired';
      }
    }

    const nextSubId = Math.max(0, ...this.state.subscriptions.map((s) => s.subscription_id)) + 1;
    const newSub: SubscriptionRow = {
      subscription_id: nextSubId,
      member_id: memberId,
      plan_id: plan.plan_id,
      start_date: isoDateOffset(0),
      end_date: isoDateOffset(plan.duration_days),
      status: 'active',
      auto_renew: true,
      created_at: new Date().toISOString(),
    };
    this.state.subscriptions.push(newSub);

    const nextPayId = Math.max(0, ...this.state.payments.map((p) => p.payment_id)) + 1;
    const receiptCode = `IP-${1000 + nextPayId}`;
    this.state.payments.push({
      payment_id: nextPayId,
      subscription_id: newSub.subscription_id,
      member_id: memberId,
      amount: plan.monthly_price,
      payment_method: paymentMethod,
      payment_status: 'paid',
      receipt_code: receiptCode,
      paid_at: new Date().toISOString(),
    });

    return {
      member: this.buildProfile(member),
      receipt_code: receiptCode,
      amount: plan.monthly_price,
    };
  }
}

export const db = new GymRepository();
