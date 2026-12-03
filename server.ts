import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { initDatabase, query, queryOne, withTransaction } from './src/db/database.ts';

const PORT = 3000;
const app = express();
app.use(express.json());

function mapPgError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (
    msg.includes('unique constraint') ||
    msg.includes('duplicate key') ||
    msg.includes('Session capacity reached')
  ) {
    return { status: 409, message: msg };
  }
  if (msg.includes('violates check constraint') || msg.includes('violates not-null constraint')) {
    return { status: 400, message: msg };
  }
  if (msg.includes('violates foreign key constraint')) {
    return { status: 400, message: 'Referenced record does not exist.' };
  }
  return { status: 500, message: 'Database request failed. Please try again.' };
}

function generateTransactionRef(prefix = 'TXN-IP'): string {
  const suffix = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-${Date.now().toString().slice(-5)}-${suffix}`;
}

// ===========================================================================
// A. PUBLIC & MEMBER ENDPOINTS
// ===========================================================================

// 1. Membership Plans
app.get('/api/plans', async (_req, res) => {
  try {
    const plans = await query(`
      SELECT
        plan_id,
        plan_name,
        duration_days,
        price::FLOAT AS price,
        personal_training_sessions,
        description
      FROM membership_plans
      ORDER BY price ASC
    `);
    res.json(plans);
  } catch (err) {
    console.error('Failed to fetch plans:', err);
    res.status(500).json({ error: 'Unable to load membership plans.' });
  }
});

// 2. Trainers & Live Class Schedule
app.get('/api/trainers', async (_req, res) => {
  try {
    const trainers = await query(`
      SELECT
        t.trainer_id,
        t.full_name,
        t.specialty,
        t.email,
        t.hourly_rate::FLOAT AS hourly_rate,
        COALESCE(w.total_sessions, 0)::INTEGER AS total_sessions,
        COALESCE(w.total_bookings, 0)::INTEGER AS total_bookings
      FROM trainers t
      LEFT JOIN vw_trainer_workload w ON t.trainer_id = w.trainer_id
      ORDER BY t.trainer_id ASC
    `);
    res.json(trainers);
  } catch (err) {
    console.error('Failed to fetch trainers:', err);
    res.status(500).json({ error: 'Unable to load trainer roster.' });
  }
});

app.get('/api/sessions', async (_req, res) => {
  try {
    const sessions = await query(`
      SELECT
        ws.session_id,
        ws.trainer_id,
        t.full_name AS trainer_name,
        t.specialty AS trainer_specialty,
        ws.title,
        TO_CHAR(ws.session_date, 'YYYY-MM-DD') AS session_date,
        TO_CHAR(ws.start_time, 'HH24:MI') AS start_time,
        TO_CHAR(ws.end_time, 'HH24:MI') AS end_time,
        ws.max_capacity,
        COUNT(sb.booking_id)::INTEGER AS booked_count,
        GREATEST(ws.max_capacity - COUNT(sb.booking_id)::INTEGER, 0) AS spots_remaining
      FROM workout_sessions ws
      INNER JOIN trainers t ON ws.trainer_id = t.trainer_id
      LEFT JOIN session_bookings sb ON ws.session_id = sb.session_id
      WHERE ws.session_date >= CURRENT_DATE
      GROUP BY ws.session_id, t.trainer_id, t.full_name, t.specialty
      ORDER BY ws.session_date ASC, ws.start_time ASC
    `);
    res.json(sessions);
  } catch (err) {
    console.error('Failed to fetch sessions:', err);
    res.status(500).json({ error: 'Unable to load class schedule.' });
  }
});

// 3. Join Now Sign-Up Flow (Atomic Transaction: Member + Subscription + Payment)
app.post('/api/join', async (req, res) => {
  const {
    full_name,
    email,
    phone,
    date_of_birth,
    emergency_contact,
    plan_id,
    payment_method,
  } = req.body ?? {};

  if (!full_name || !email || !phone || !date_of_birth || !emergency_contact || !plan_id) {
    return res.status(400).json({ error: 'Please complete all required membership fields.' });
  }

  try {
    const result = await withTransaction(async (tx) => {
      const planRes = await tx.query<{
        plan_id: number;
        plan_name: string;
        duration_days: number;
        price: number;
      }>(
        `SELECT plan_id, plan_name, duration_days, price::FLOAT AS price
         FROM membership_plans
         WHERE plan_id = $1`,
        [Number(plan_id)]
      );
      const plan = planRes.rows[0];
      if (!plan) {
        throw Object.assign(new Error('Selected membership plan does not exist.'), { httpStatus: 400 });
      }

      const memberRes = await tx.query<{ member_id: number; full_name: string; email: string }>(
        `INSERT INTO members (full_name, email, phone, date_of_birth, join_date, emergency_contact)
         VALUES ($1, $2, $3, $4::DATE, CURRENT_DATE, $5)
         RETURNING member_id, full_name, email`,
        [
          String(full_name).trim(),
          String(email).trim().toLowerCase(),
          String(phone).trim(),
          String(date_of_birth).trim(),
          String(emergency_contact).trim(),
        ]
      );
      const member = memberRes.rows[0];

      const subRes = await tx.query<{
        subscription_id: number;
        start_date: string;
        end_date: string;
      }>(
        `INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status)
         VALUES ($1, $2, CURRENT_DATE, CURRENT_DATE + ($3 * INTERVAL '1 day'), 'Active')
         RETURNING subscription_id, TO_CHAR(start_date, 'YYYY-MM-DD') AS start_date, TO_CHAR(end_date, 'YYYY-MM-DD') AS end_date`,
        [member.member_id, plan.plan_id, plan.duration_days]
      );
      const sub = subRes.rows[0];

      const txRef = generateTransactionRef('TXN-JOIN');
      await tx.query(
        `INSERT INTO payments (subscription_id, amount, payment_method, payment_date, transaction_ref)
         VALUES ($1, $2, $3, NOW(), $4)`,
        [sub.subscription_id, plan.price, String(payment_method || 'Card'), txRef]
      );

      return {
        member_id: member.member_id,
        full_name: member.full_name,
        email: member.email,
        plan_name: plan.plan_name,
        amount_paid: plan.price,
        start_date: sub.start_date,
        end_date: sub.end_date,
        transaction_ref: txRef,
      };
    });

    res.status(201).json(result);
  } catch (err: unknown) {
    if (err instanceof Error && 'httpStatus' in err) {
      return res.status(Number((err as { httpStatus: number }).httpStatus)).json({ error: err.message });
    }
    const mapped = mapPgError(err);
    if (mapped.status === 409 && mapped.message.includes('members_email_key')) {
      return res.status(409).json({
        error: 'An account with this email already exists. Use the Member Portal to manage your plan.',
      });
    }
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 4. Book a Workout Session (Capacity enforced by PostgreSQL trigger trg_enforce_session_capacity)
app.post('/api/sessions/:id/book', async (req, res) => {
  const sessionId = Number(req.params.id);
  const { email } = req.body ?? {};
  if (!Number.isInteger(sessionId) || !email) {
    return res.status(400).json({ error: 'Please enter your registered member email to reserve a spot.' });
  }

  try {
    const member = await queryOne<{ member_id: number; full_name: string }>(
      `SELECT member_id, full_name FROM members WHERE LOWER(email) = LOWER($1)`,
      [String(email).trim()]
    );
    if (!member) {
      return res.status(404).json({
        error: 'No member found with that email. Join a membership plan first to reserve classes.',
      });
    }

    const activeSub = await queryOne<{ subscription_id: number }>(
      `SELECT subscription_id FROM subscriptions WHERE member_id = $1 AND status = 'Active' LIMIT 1`,
      [member.member_id]
    );
    if (!activeSub) {
      return res.status(403).json({
        error: 'An active membership subscription is required to book sessions.',
      });
    }

    const booking = await queryOne<{ booking_id: number; booked_at: string }>(
      `INSERT INTO session_bookings (session_id, member_id)
       VALUES ($1, $2)
       RETURNING booking_id, TO_CHAR(booked_at, 'YYYY-MM-DD HH24:MI') AS booked_at`,
      [sessionId, member.member_id]
    );

    res.status(201).json({
      booking_id: booking?.booking_id,
      member_name: member.full_name,
      booked_at: booking?.booked_at,
    });
  } catch (err) {
    const mapped = mapPgError(err);
    if (mapped.message.includes('session_bookings_session_id_member_id_key')) {
      return res.status(409).json({ error: 'You are already enrolled in this session.' });
    }
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 5. Member Portal (Lookup by Email + Self Check-In)
app.get('/api/portal', async (req, res) => {
  const email = typeof req.query.email === 'string' ? req.query.email.trim() : '';
  if (!email) {
    return res.status(400).json({ error: 'Please enter your email address.' });
  }

  try {
    const member = await queryOne<{
      member_id: number;
      full_name: string;
      email: string;
      phone: string;
      join_date: string;
      emergency_contact: string;
    }>(
      `SELECT
         member_id,
         full_name,
         email,
         phone,
         TO_CHAR(join_date, 'YYYY-MM-DD') AS join_date,
         emergency_contact
       FROM members
       WHERE LOWER(email) = LOWER($1)`,
      [email]
    );

    if (!member) {
      return res.status(404).json({ error: 'No membership account found for that email address.' });
    }

    const subscription = await queryOne(
      `SELECT
         s.subscription_id,
         p.plan_id,
         p.plan_name,
         p.price::FLOAT AS price,
         p.personal_training_sessions,
         TO_CHAR(s.start_date, 'YYYY-MM-DD') AS start_date,
         TO_CHAR(s.end_date, 'YYYY-MM-DD') AS end_date,
         (s.end_date - CURRENT_DATE)::INTEGER AS days_remaining,
         s.status
       FROM subscriptions s
       INNER JOIN membership_plans p ON s.plan_id = p.plan_id
       WHERE s.member_id = $1
       ORDER BY CASE s.status WHEN 'Active' THEN 1 WHEN 'Pending' THEN 2 ELSE 3 END, s.end_date DESC
       LIMIT 1`,
      [member.member_id]
    );

    const payments = await query(
      `SELECT
         pay.payment_id,
         pay.amount::FLOAT AS amount,
         pay.payment_method,
         TO_CHAR(pay.payment_date, 'YYYY-MM-DD') AS payment_date,
         pay.transaction_ref,
         p.plan_name
       FROM payments pay
       INNER JOIN subscriptions s ON pay.subscription_id = s.subscription_id
       INNER JOIN membership_plans p ON s.plan_id = p.plan_id
       WHERE s.member_id = $1
       ORDER BY pay.payment_date DESC`,
      [member.member_id]
    );

    const bookings = await query(
      `SELECT
         sb.booking_id,
         ws.session_id,
         ws.title,
         t.full_name AS trainer_name,
         TO_CHAR(ws.session_date, 'YYYY-MM-DD') AS session_date,
         TO_CHAR(ws.start_time, 'HH24:MI') AS start_time,
         TO_CHAR(ws.end_time, 'HH24:MI') AS end_time
       FROM session_bookings sb
       INNER JOIN workout_sessions ws ON sb.session_id = ws.session_id
       INNER JOIN trainers t ON ws.trainer_id = t.trainer_id
       WHERE sb.member_id = $1 AND ws.session_date >= CURRENT_DATE
       ORDER BY ws.session_date ASC, ws.start_time ASC`,
      [member.member_id]
    );

    const attendance = await query(
      `SELECT
         log_id,
         TO_CHAR(check_in_time, 'YYYY-MM-DD HH24:MI') AS check_in_time,
         TO_CHAR(check_out_time, 'YYYY-MM-DD HH24:MI') AS check_out_time
       FROM attendance_logs
       WHERE member_id = $1
       ORDER BY check_in_time DESC
       LIMIT 10`,
      [member.member_id]
    );

    res.json({ member, subscription, payments, bookings, attendance });
  } catch (err) {
    console.error('Portal lookup failed:', err);
    res.status(500).json({ error: 'Unable to load member portal.' });
  }
});

app.post('/api/portal/checkin', async (req, res) => {
  const { member_id } = req.body ?? {};
  const memberId = Number(member_id);
  if (!Number.isInteger(memberId)) {
    return res.status(400).json({ error: 'Valid member_id is required.' });
  }

  try {
    const openLog = await queryOne<{ log_id: number }>(
      `SELECT log_id FROM attendance_logs WHERE member_id = $1 AND check_out_time IS NULL ORDER BY check_in_time DESC LIMIT 1`,
      [memberId]
    );

    if (openLog) {
      const updated = await queryOne<{ log_id: number; check_out_time: string }>(
        `UPDATE attendance_logs
         SET check_out_time = NOW()
         WHERE log_id = $1
         RETURNING log_id, TO_CHAR(check_out_time, 'YYYY-MM-DD HH24:MI') AS check_out_time`,
        [openLog.log_id]
      );
      return res.json({ action: 'checked_out', ...updated });
    }

    const inserted = await queryOne<{ log_id: number; check_in_time: string }>(
      `INSERT INTO attendance_logs (member_id, check_in_time)
       VALUES ($1, NOW())
       RETURNING log_id, TO_CHAR(check_in_time, 'YYYY-MM-DD HH24:MI') AS check_in_time`,
      [memberId]
    );
    res.status(201).json({ action: 'checked_in', ...inserted });
  } catch (err) {
    const mapped = mapPgError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// ===========================================================================
// B. STAFF / ADMIN DASHBOARD ENDPOINTS (Powered by PostgreSQL Views)
// ===========================================================================

// 1. Overview & Insights (Reads from vw_active_member_profiles, vw_monthly_revenue_by_plan, vw_trainer_workload, vw_expiring_subscriptions)
app.get('/api/admin/overview', async (_req, res) => {
  try {
    const kpiRow = await queryOne<{
      active_members: number;
      monthly_revenue: number;
      most_popular_plan: string;
      most_popular_count: number;
      expiring_count: number;
      open_checkins: number;
    }>(`
      SELECT
        (SELECT COUNT(*)::INTEGER FROM vw_active_member_profiles) AS active_members,
        (
          SELECT COALESCE(SUM(total_revenue), 0)::FLOAT
          FROM vw_monthly_revenue_by_plan
          WHERE billing_month = TO_CHAR(DATE_TRUNC('month', CURRENT_DATE), 'YYYY-MM')
        ) AS monthly_revenue,
        COALESCE(
          (
            SELECT plan_name
            FROM vw_active_member_profiles
            GROUP BY plan_name
            ORDER BY COUNT(*) DESC
            LIMIT 1
          ),
          'N/A'
        ) AS most_popular_plan,
        COALESCE(
          (
            SELECT COUNT(*)::INTEGER
            FROM vw_active_member_profiles
            GROUP BY plan_name
            ORDER BY COUNT(*) DESC
            LIMIT 1
          ),
          0
        ) AS most_popular_count,
        (SELECT COUNT(*)::INTEGER FROM vw_expiring_subscriptions) AS expiring_count,
        (SELECT COUNT(*)::INTEGER FROM attendance_logs WHERE check_out_time IS NULL) AS open_checkins
    `);

    const monthlyRevenue = await query(`
      SELECT
        billing_month,
        SUM(payment_count)::INTEGER AS transactions,
        SUM(total_revenue)::FLOAT AS revenue
      FROM vw_monthly_revenue_by_plan
      GROUP BY billing_month
      ORDER BY billing_month ASC
    `);

    const revenueByPlan = await query(`
      SELECT
        p.plan_name,
        p.price::FLOAT AS unit_price,
        COUNT(DISTINCT a.member_id)::INTEGER AS active_members,
        COALESCE(SUM(m.total_revenue), 0)::FLOAT AS cumulative_revenue
      FROM membership_plans p
      LEFT JOIN vw_active_member_profiles a ON p.plan_id = a.plan_id
      LEFT JOIN vw_monthly_revenue_by_plan m ON p.plan_id = m.plan_id
      GROUP BY p.plan_id, p.plan_name, p.price
      ORDER BY active_members DESC, cumulative_revenue DESC
    `);

    const trainerWorkload = await query(`
      SELECT
        trainer_id,
        trainer_name,
        specialty,
        hourly_rate::FLOAT AS hourly_rate,
        total_sessions,
        total_bookings,
        total_capacity_seats,
        utilization_pct::FLOAT AS utilization_pct
      FROM vw_trainer_workload
      ORDER BY utilization_pct DESC, total_bookings DESC
    `);

    const expiringSoon = await query(`
      SELECT
        subscription_id,
        member_id,
        full_name,
        email,
        phone,
        plan_name,
        renewal_price::FLOAT AS renewal_price,
        TO_CHAR(end_date, 'YYYY-MM-DD') AS end_date,
        days_remaining
      FROM vw_expiring_subscriptions
      ORDER BY days_remaining ASC, full_name ASC
    `);

    res.json({
      kpis: kpiRow,
      monthlyRevenue,
      revenueByPlan,
      trainerWorkload,
      expiringSoon,
    });
  } catch (err) {
    console.error('Admin overview failed:', err);
    res.status(500).json({ error: 'Unable to load admin overview.' });
  }
});

// 2. Member Directory (Search, Filter, Register Walk-In, Renew/Upgrade Transaction)
app.get('/api/admin/members', async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : 'All';

  try {
    const params: unknown[] = [];
    const conditions: string[] = [];

    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(`(m.full_name ILIKE $${idx} OR m.email ILIKE $${idx} OR m.phone ILIKE $${idx})`);
    }

    if (status && status !== 'All') {
      if (status === 'Expiring') {
        conditions.push(
          `latest.status = 'Active' AND latest.end_date >= CURRENT_DATE AND latest.end_date <= (CURRENT_DATE + INTERVAL '7 days')`
        );
      } else {
        params.push(status);
        conditions.push(`latest.status = $${params.length}`);
      }
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const rows = await query(
      `
      SELECT
        m.member_id,
        m.full_name,
        m.email,
        m.phone,
        TO_CHAR(m.join_date, 'YYYY-MM-DD') AS join_date,
        m.emergency_contact,
        latest.subscription_id,
        latest.plan_id,
        latest.plan_name,
        latest.price::FLOAT AS plan_price,
        TO_CHAR(latest.start_date, 'YYYY-MM-DD') AS start_date,
        TO_CHAR(latest.end_date, 'YYYY-MM-DD') AS end_date,
        COALESCE(latest.status, 'None') AS subscription_status,
        (
          SELECT TO_CHAR(MAX(a.check_in_time), 'YYYY-MM-DD HH24:MI')
          FROM attendance_logs a
          WHERE a.member_id = m.member_id
        ) AS last_check_in
      FROM members m
      LEFT JOIN LATERAL (
        SELECT s.subscription_id, s.plan_id, p.plan_name, p.price, s.start_date, s.end_date, s.status
        FROM subscriptions s
        INNER JOIN membership_plans p ON s.plan_id = p.plan_id
        WHERE s.member_id = m.member_id
        ORDER BY CASE s.status WHEN 'Active' THEN 1 WHEN 'Pending' THEN 2 ELSE 3 END, s.end_date DESC
        LIMIT 1
      ) latest ON TRUE
      ${whereClause}
      ORDER BY m.member_id DESC
      `,
      params
    );

    res.json(rows);
  } catch (err) {
    console.error('Admin members query failed:', err);
    res.status(500).json({ error: 'Unable to load member directory.' });
  }
});

// Atomic Renew / Upgrade Plan + Record Payment
app.post('/api/admin/renew', async (req, res) => {
  const { member_id, plan_id, payment_method } = req.body ?? {};
  const memberId = Number(member_id);
  const planId = Number(plan_id);

  if (!Number.isInteger(memberId) || !Number.isInteger(planId)) {
    return res.status(400).json({ error: 'Valid member and plan are required.' });
  }

  try {
    const result = await withTransaction(async (tx) => {
      const planRes = await tx.query<{ plan_id: number; plan_name: string; duration_days: number; price: number }>(
        `SELECT plan_id, plan_name, duration_days, price::FLOAT AS price
         FROM membership_plans
         WHERE plan_id = $1`,
        [planId]
      );
      const plan = planRes.rows[0];
      if (!plan) {
        throw Object.assign(new Error('Membership plan not found.'), { httpStatus: 404 });
      }

      // Close out previous active/pending subscriptions before issuing the renewed/upgraded subscription
      await tx.query(
        `UPDATE subscriptions
         SET status = 'Expired'
         WHERE member_id = $1 AND status IN ('Active', 'Pending')`,
        [memberId]
      );

      const subRes = await tx.query<{ subscription_id: number; end_date: string }>(
        `INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status)
         VALUES ($1, $2, CURRENT_DATE, CURRENT_DATE + ($3 * INTERVAL '1 day'), 'Active')
         RETURNING subscription_id, TO_CHAR(end_date, 'YYYY-MM-DD') AS end_date`,
        [memberId, plan.plan_id, plan.duration_days]
      );
      const sub = subRes.rows[0];

      const txRef = generateTransactionRef('TXN-REN');
      await tx.query(
        `INSERT INTO payments (subscription_id, amount, payment_method, payment_date, transaction_ref)
         VALUES ($1, $2, $3, NOW(), $4)`,
        [sub.subscription_id, plan.price, String(payment_method || 'Card'), txRef]
      );

      return {
        subscription_id: sub.subscription_id,
        plan_name: plan.plan_name,
        end_date: sub.end_date,
        amount: plan.price,
        transaction_ref: txRef,
      };
    });

    res.status(201).json(result);
  } catch (err: unknown) {
    if (err instanceof Error && 'httpStatus' in err) {
      return res.status(Number((err as { httpStatus: number }).httpStatus)).json({ error: err.message });
    }
    const mapped = mapPgError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 3. Attendance & Operations
app.get('/api/admin/attendance', async (_req, res) => {
  try {
    const logs = await query(`
      SELECT
        a.log_id,
        a.member_id,
        m.full_name,
        m.email,
        COALESCE(v.plan_name, 'Inactive / Walk-In') AS plan_name,
        TO_CHAR(a.check_in_time, 'YYYY-MM-DD HH24:MI') AS check_in_time,
        TO_CHAR(a.check_out_time, 'YYYY-MM-DD HH24:MI') AS check_out_time
      FROM attendance_logs a
      INNER JOIN members m ON a.member_id = m.member_id
      LEFT JOIN vw_active_member_profiles v ON m.member_id = v.member_id
      ORDER BY a.check_in_time DESC, a.log_id DESC
      LIMIT 60
    `);

    const sessionRosters = await query(`
      SELECT
        ws.session_id,
        ws.title,
        t.full_name AS trainer_name,
        TO_CHAR(ws.session_date, 'YYYY-MM-DD') AS session_date,
        TO_CHAR(ws.start_time, 'HH24:MI') AS start_time,
        TO_CHAR(ws.end_time, 'HH24:MI') AS end_time,
        ws.max_capacity,
        COALESCE(
          JSON_AGG(
            JSON_BUILD_OBJECT(
              'booking_id', sb.booking_id,
              'member_id', m.member_id,
              'full_name', m.full_name,
              'booked_at', TO_CHAR(sb.booked_at, 'MM-DD HH24:MI')
            )
            ORDER BY sb.booked_at ASC
          ) FILTER (WHERE sb.booking_id IS NOT NULL),
          '[]'::JSON
        ) AS attendees
      FROM workout_sessions ws
      INNER JOIN trainers t ON ws.trainer_id = t.trainer_id
      LEFT JOIN session_bookings sb ON ws.session_id = sb.session_id
      LEFT JOIN members m ON sb.member_id = m.member_id
      WHERE ws.session_date >= CURRENT_DATE
      GROUP BY ws.session_id, t.full_name
      ORDER BY ws.session_date ASC, ws.start_time ASC
    `);

    res.json({ logs, sessionRosters });
  } catch (err) {
    console.error('Admin attendance fetch failed:', err);
    res.status(500).json({ error: 'Unable to load attendance operations.' });
  }
});

app.post('/api/admin/attendance/checkin', async (req, res) => {
  const { member_id } = req.body ?? {};
  const memberId = Number(member_id);
  if (!Number.isInteger(memberId)) {
    return res.status(400).json({ error: 'Select a valid member to check in.' });
  }
  try {
    const row = await queryOne<{ log_id: number }>(
      `INSERT INTO attendance_logs (member_id, check_in_time) VALUES ($1, NOW()) RETURNING log_id`,
      [memberId]
    );
    res.status(201).json(row);
  } catch (err) {
    const mapped = mapPgError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.patch('/api/admin/attendance/:logId/checkout', async (req, res) => {
  const logId = Number(req.params.logId);
  if (!Number.isInteger(logId)) {
    return res.status(400).json({ error: 'Invalid attendance log ID.' });
  }
  try {
    const row = await queryOne(
      `UPDATE attendance_logs
       SET check_out_time = NOW()
       WHERE log_id = $1 AND check_out_time IS NULL
       RETURNING log_id`,
      [logId]
    );
    if (!row) {
      return res.status(404).json({ error: 'Open check-in log not found.' });
    }
    res.json({ updated: true });
  } catch (err) {
    const mapped = mapPgError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.delete('/api/admin/bookings/:bookingId', async (req, res) => {
  const bookingId = Number(req.params.bookingId);
  if (!Number.isInteger(bookingId)) {
    return res.status(400).json({ error: 'Invalid booking ID.' });
  }
  try {
    const row = await queryOne(
      `DELETE FROM session_bookings WHERE booking_id = $1 RETURNING booking_id`,
      [bookingId]
    );
    if (!row) {
      return res.status(404).json({ error: 'Booking not found.' });
    }
    res.json({ deleted: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to cancel booking.' });
  }
});

// ===========================================================================
// Vite Middleware (Dev) / Static Dist Serving (Prod)
// ===========================================================================
async function startServer() {
  void initDatabase().catch((err) => {
    console.error('Database initialization failed:', err);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`IRONPULSE ATHLETICS server listening on http://localhost:${PORT}`);
  });
}

startServer();
