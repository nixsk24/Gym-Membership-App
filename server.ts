import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { ensureUpcomingSessions, initDatabase, query, queryOne, withTransaction } from './src/db/database.ts';
import {
  hashPassword,
  requireAuth,
  requireCustomer,
  requireStaff,
  signSessionToken,
  verifyPassword,
  type AuthenticatedRequest,
  type AuthSessionUser,
} from './src/lib/auth.ts';

const PORT = 3000;
const app = express();
app.use(express.json());

const ALLOWED_PAYMENT_METHODS = new Set(['UPI', 'Card', 'NetBanking', 'Cash', 'ACH', 'Apple Pay', 'Corporate']);

function sanitizePaymentMethod(raw: unknown): string {
  const val = typeof raw === 'string' ? raw.trim() : '';
  return ALLOWED_PAYMENT_METHODS.has(val) ? val : 'UPI';
}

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

function parseFlexibleDateToIso(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  let day: number;
  let month: number;
  let year: number;

  const dmyMatch = trimmed.match(/^(\d{1,2})[-/\s](\d{1,2})[-/\s](\d{4})$/);
  const ymdMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);

  if (dmyMatch) {
    day = Number(dmyMatch[1]);
    month = Number(dmyMatch[2]);
    year = Number(dmyMatch[3]);
  } else if (ymdMatch) {
    year = Number(ymdMatch[1]);
    month = Number(ymdMatch[2]);
    day = Number(ymdMatch[3]);
  } else {
    return null;
  }

  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

// ===========================================================================
// A. AUTHENTICATION ENDPOINTS (Customer Sign Up/In + Separate Staff Login)
// ===========================================================================

// 1. Customer Sign Up (Creates member record + customer account + optional plan/payment atomically)
app.post('/api/auth/signup', async (req, res) => {
  const {
    full_name,
    email,
    phone,
    date_of_birth,
    emergency_contact,
    password,
    plan_id,
    payment_method,
  } = req.body ?? {};

  const trimmedName = typeof full_name === 'string' ? full_name.trim() : '';
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const trimmedPhone = typeof phone === 'string' ? phone.trim() : '';
  const trimmedDob = typeof date_of_birth === 'string' ? date_of_birth.trim() : '';
  const trimmedEmergency = typeof emergency_contact === 'string' ? emergency_contact.trim() : '';
  const rawPassword = typeof password === 'string' ? password : '';

  if (!trimmedName || !normalizedEmail || !trimmedPhone || !trimmedDob || !trimmedEmergency) {
    return res.status(400).json({ error: 'Please complete all required registration fields.' });
  }
  const isoDob = parseFlexibleDateToIso(trimmedDob);
  if (!isoDob) {
    return res.status(400).json({ error: 'Please enter Date of Birth in DD-MM-YYYY format.' });
  }
  if (rawPassword.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }

  const parsedPlanId = plan_id ? Number(plan_id) : null;
  if (plan_id && (!Number.isInteger(parsedPlanId) || parsedPlanId! <= 0)) {
    return res.status(400).json({ error: 'Selected membership plan is invalid.' });
  }

  try {
    const passwordHash = hashPassword(rawPassword);

    const outcome = await withTransaction(async (tx) => {
      const existingAcc = await tx.query<{ account_id: number }>(
        `SELECT account_id FROM user_accounts WHERE LOWER(email) = $1 LIMIT 1`,
        [normalizedEmail]
      );
      if (existingAcc.rows.length > 0) {
        throw Object.assign(
          new Error('An account with this email already exists. Please sign in instead.'),
          { httpStatus: 409 }
        );
      }

      const existingMember = await tx.query<{ member_id: number }>(
        `SELECT member_id FROM members WHERE LOWER(email) = $1 LIMIT 1`,
        [normalizedEmail]
      );
      if (existingMember.rows.length > 0) {
        throw Object.assign(
          new Error('This email is already registered in our member directory. Contact the front desk for access.'),
          { httpStatus: 409 }
        );
      }

      const memberRes = await tx.query<{ member_id: number; full_name: string; email: string }>(
        `INSERT INTO members (full_name, email, phone, date_of_birth, join_date, emergency_contact)
         VALUES ($1, $2, $3, $4::DATE, CURRENT_DATE, $5)
         RETURNING member_id, full_name, email`,
        [trimmedName, normalizedEmail, trimmedPhone, isoDob, trimmedEmergency]
      );
      const member = memberRes.rows[0];

      const accRes = await tx.query<{
        account_id: number;
        email: string;
        role: 'customer';
        full_name: string;
        member_id: number;
        staff_title: string | null;
      }>(
        `INSERT INTO user_accounts (email, password_hash, role, member_id, full_name, staff_title, is_active)
         VALUES ($1, $2, 'customer', $3, $4, NULL, TRUE)
         RETURNING account_id, email, role, full_name, member_id, staff_title`,
        [normalizedEmail, passwordHash, member.member_id, member.full_name]
      );
      const user: AuthSessionUser = accRes.rows[0];

      let receipt: {
        plan_name: string;
        amount_paid: number;
        start_date: string;
        end_date: string;
        transaction_ref: string;
      } | null = null;

      if (parsedPlanId) {
        const planRes = await tx.query<{
          plan_id: number;
          plan_name: string;
          duration_days: number;
          price: number;
        }>(
          `SELECT plan_id, plan_name, duration_days, price::FLOAT AS price
           FROM membership_plans
           WHERE plan_id = $1`,
          [parsedPlanId]
        );
        const plan = planRes.rows[0];
        if (!plan) {
          throw Object.assign(new Error('Selected membership plan does not exist.'), { httpStatus: 400 });
        }

        const subRes = await tx.query<{
          subscription_id: number;
          start_date: string;
          end_date: string;
        }>(
          `INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status)
           VALUES ($1, $2, CURRENT_DATE, CURRENT_DATE + ($3 * INTERVAL '1 day'), 'Active')
           RETURNING subscription_id, TO_CHAR(start_date, 'DD-MM-YYYY') AS start_date, TO_CHAR(end_date, 'DD-MM-YYYY') AS end_date`,
          [member.member_id, plan.plan_id, plan.duration_days]
        );
        const sub = subRes.rows[0];

        const txRef = generateTransactionRef('TXN-JOIN');
        await tx.query(
          `INSERT INTO payments (subscription_id, amount, payment_method, payment_date, transaction_ref)
           VALUES ($1, $2, $3, NOW(), $4)`,
          [sub.subscription_id, plan.price, sanitizePaymentMethod(payment_method), txRef]
        );

        receipt = {
          plan_name: plan.plan_name,
          amount_paid: plan.price,
          start_date: sub.start_date,
          end_date: sub.end_date,
          transaction_ref: txRef,
        };
      }

      return { user, receipt };
    });

    const token = signSessionToken(outcome.user);
    res.status(201).json({ token, user: outcome.user, receipt: outcome.receipt });
  } catch (err: unknown) {
    if (err instanceof Error && 'httpStatus' in err) {
      return res.status(Number((err as { httpStatus: number }).httpStatus)).json({ error: err.message });
    }
    const mapped = mapPgError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 2. Customer Sign In
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body ?? {};
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const rawPassword = typeof password === 'string' ? password : '';

  if (!normalizedEmail || !rawPassword) {
    return res.status(400).json({ error: 'Please enter both email and password.' });
  }

  try {
    const account = await queryOne<AuthSessionUser & { password_hash: string }>(
      `SELECT account_id, email, password_hash, role, full_name, member_id, staff_title
       FROM user_accounts
       WHERE LOWER(email) = $1 AND role = 'customer' AND is_active = TRUE
       LIMIT 1`,
      [normalizedEmail]
    );

    if (!account || !account.member_id || !verifyPassword(rawPassword, account.password_hash)) {
      return res.status(401).json({ error: 'Invalid member email or password.' });
    }

    const user: AuthSessionUser = {
      account_id: account.account_id,
      email: account.email,
      role: account.role,
      full_name: account.full_name,
      member_id: account.member_id,
      staff_title: account.staff_title,
    };

    const token = signSessionToken(user);
    res.json({ token, user });
  } catch (err) {
    console.error('Customer login error:', err);
    res.status(500).json({ error: 'Unable to sign in right now.' });
  }
});

// 3. Staff / Admin Sign In (NO staff sign-up endpoint exists)
app.post('/api/auth/staff-login', async (req, res) => {
  const { email, password } = req.body ?? {};
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const rawPassword = typeof password === 'string' ? password : '';

  if (!normalizedEmail || !rawPassword) {
    return res.status(400).json({ error: 'Please enter staff email and password.' });
  }

  try {
    const account = await queryOne<AuthSessionUser & { password_hash: string }>(
      `SELECT account_id, email, password_hash, role, full_name, member_id, staff_title
       FROM user_accounts
       WHERE LOWER(email) = $1 AND role = 'staff' AND is_active = TRUE
       LIMIT 1`,
      [normalizedEmail]
    );

    if (!account || !verifyPassword(rawPassword, account.password_hash)) {
      return res.status(401).json({ error: 'Invalid staff credentials.' });
    }

    const user: AuthSessionUser = {
      account_id: account.account_id,
      email: account.email,
      role: account.role,
      full_name: account.full_name,
      member_id: null,
      staff_title: account.staff_title,
    };

    const token = signSessionToken(user);
    res.json({ token, user });
  } catch (err) {
    console.error('Staff login error:', err);
    res.status(500).json({ error: 'Unable to verify staff credentials.' });
  }
});

// 4. Current Authenticated Session
app.get('/api/auth/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const account = await queryOne<AuthSessionUser>(
      `SELECT account_id, email, role, full_name, member_id, staff_title
       FROM user_accounts
       WHERE account_id = $1 AND is_active = TRUE`,
      [req.auth!.account_id]
    );
    if (!account) {
      return res.status(401).json({ error: 'Account is no longer active.' });
    }
    res.json({ user: account });
  } catch (err) {
    console.error('Session check error:', err);
    res.status(500).json({ error: 'Unable to validate session.' });
  }
});

// ===========================================================================
// B. PUBLIC CATALOG ENDPOINTS (Plans, Coaching Roster & Class Schedule)
// ===========================================================================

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
    await ensureUpcomingSessions();
    const sessions = await query(`
      SELECT
        ws.session_id,
        ws.trainer_id,
        t.full_name AS trainer_name,
        t.specialty AS trainer_specialty,
        ws.title,
        TO_CHAR(ws.session_date, 'DD-MM-YYYY') AS session_date,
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

// ===========================================================================
// C. CUSTOMER-SCOPED PORTAL & BOOKING ENDPOINTS (Strictly req.auth.member_id)
// ===========================================================================

// Book a Workout Session for the authenticated customer ONLY
app.post('/api/sessions/:id/book', requireCustomer, async (req: AuthenticatedRequest, res) => {
  const sessionId = Number(req.params.id);
  const memberId = req.auth!.member_id!;
  if (!Number.isInteger(sessionId)) {
    return res.status(400).json({ error: 'Invalid workout session.' });
  }

  try {
    const activeSub = await queryOne<{ subscription_id: number }>(
      `SELECT subscription_id
       FROM subscriptions
       WHERE member_id = $1 AND status = 'Active' AND end_date >= CURRENT_DATE
       LIMIT 1`,
      [memberId]
    );
    if (!activeSub) {
      return res.status(403).json({
        error: 'An active membership plan is required to reserve class timing slots.',
      });
    }

    const booking = await queryOne<{ booking_id: number; booked_at: string }>(
      `INSERT INTO session_bookings (session_id, member_id)
       VALUES ($1, $2)
       RETURNING booking_id, TO_CHAR(booked_at, 'DD-MM-YYYY HH24:MI') AS booked_at`,
      [sessionId, memberId]
    );

    res.status(201).json({
      booking_id: booking?.booking_id,
      member_name: req.auth!.full_name,
      booked_at: booking?.booked_at,
    });
  } catch (err) {
    const mapped = mapPgError(err);
    if (mapped.message.includes('session_bookings_session_id_member_id_key')) {
      return res.status(409).json({ error: 'You are already enrolled in this class timing slot.' });
    }
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// Strict Customer Self-Portal: returns ONLY the logged-in customer's registration details,
// subscription plans, INR receipts, registered classes + timing slots, and attendance logs.
app.get('/api/portal', requireCustomer, async (req: AuthenticatedRequest, res) => {
  const memberId = req.auth!.member_id!;

  try {
    const member = await queryOne<{
      member_id: number;
      full_name: string;
      email: string;
      phone: string;
      date_of_birth: string;
      join_date: string;
      emergency_contact: string;
    }>(
      `SELECT
         member_id,
         full_name,
         email,
         phone,
         TO_CHAR(date_of_birth, 'DD-MM-YYYY') AS date_of_birth,
         TO_CHAR(join_date, 'DD-MM-YYYY') AS join_date,
         emergency_contact
       FROM members
       WHERE member_id = $1`,
      [memberId]
    );

    if (!member) {
      return res.status(404).json({ error: 'Member profile not found.' });
    }

    const subscription = await queryOne(
      `SELECT
         s.subscription_id,
         p.plan_id,
         p.plan_name,
         p.price::FLOAT AS price,
         p.duration_days,
         p.personal_training_sessions,
         p.description,
         TO_CHAR(s.start_date, 'DD-MM-YYYY') AS start_date,
         TO_CHAR(s.end_date, 'DD-MM-YYYY') AS end_date,
         (s.end_date - CURRENT_DATE)::INTEGER AS days_remaining,
         s.status
       FROM subscriptions s
       INNER JOIN membership_plans p ON s.plan_id = p.plan_id
       WHERE s.member_id = $1
       ORDER BY CASE s.status WHEN 'Active' THEN 1 WHEN 'Pending' THEN 2 ELSE 3 END, s.end_date DESC
       LIMIT 1`,
      [memberId]
    );

    const subscriptions = await query(
      `SELECT
         s.subscription_id,
         p.plan_id,
         p.plan_name,
         p.price::FLOAT AS price,
         p.duration_days,
         p.personal_training_sessions,
         TO_CHAR(s.start_date, 'DD-MM-YYYY') AS start_date,
         TO_CHAR(s.end_date, 'DD-MM-YYYY') AS end_date,
         s.status
       FROM subscriptions s
       INNER JOIN membership_plans p ON s.plan_id = p.plan_id
       WHERE s.member_id = $1
       ORDER BY s.start_date DESC, s.subscription_id DESC`,
      [memberId]
    );

    const payments = await query(
      `SELECT
         pay.payment_id,
         pay.amount::FLOAT AS amount,
         pay.payment_method,
         TO_CHAR(pay.payment_date, 'DD-MM-YYYY') AS payment_date,
         pay.transaction_ref,
         p.plan_name
       FROM payments pay
       INNER JOIN subscriptions s ON pay.subscription_id = s.subscription_id
       INNER JOIN membership_plans p ON s.plan_id = p.plan_id
       WHERE s.member_id = $1
       ORDER BY pay.payment_date DESC`,
      [memberId]
    );

    const bookings = await query(
      `SELECT
         sb.booking_id,
         ws.session_id,
         ws.title,
         t.full_name AS trainer_name,
         t.specialty AS trainer_specialty,
         TO_CHAR(ws.session_date, 'DD-MM-YYYY') AS session_date,
         TO_CHAR(ws.start_time, 'HH24:MI') AS start_time,
         TO_CHAR(ws.end_time, 'HH24:MI') AS end_time,
         TO_CHAR(sb.booked_at, 'DD-MM-YYYY HH24:MI') AS booked_at
       FROM session_bookings sb
       INNER JOIN workout_sessions ws ON sb.session_id = ws.session_id
       INNER JOIN trainers t ON ws.trainer_id = t.trainer_id
       WHERE sb.member_id = $1
       ORDER BY ws.session_date ASC, ws.start_time ASC`,
      [memberId]
    );

    const attendance = await query(
      `SELECT
         log_id,
         TO_CHAR(check_in_time, 'DD-MM-YYYY HH24:MI') AS check_in_time,
         TO_CHAR(check_out_time, 'DD-MM-YYYY HH24:MI') AS check_out_time
       FROM attendance_logs
       WHERE member_id = $1
       ORDER BY check_in_time DESC
       LIMIT 20`,
      [memberId]
    );

    res.json({ member, subscription, subscriptions, payments, bookings, attendance });
  } catch (err) {
    console.error('Portal lookup failed:', err);
    res.status(500).json({ error: 'Unable to load your member portal.' });
  }
});

// Self Check-In / Check-Out for authenticated customer ONLY
app.post('/api/portal/checkin', requireCustomer, async (req: AuthenticatedRequest, res) => {
  const memberId = req.auth!.member_id!;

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
         RETURNING log_id, TO_CHAR(check_out_time, 'DD-MM-YYYY HH24:MI') AS check_out_time`,
        [openLog.log_id]
      );
      return res.json({ action: 'checked_out', ...updated });
    }

    const inserted = await queryOne<{ log_id: number; check_in_time: string }>(
      `INSERT INTO attendance_logs (member_id, check_in_time)
       VALUES ($1, NOW())
       RETURNING log_id, TO_CHAR(check_in_time, 'DD-MM-YYYY HH24:MI') AS check_in_time`,
      [memberId]
    );
    res.status(201).json({ action: 'checked_in', ...inserted });
  } catch (err) {
    const mapped = mapPgError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// Activate / Upgrade Plan for authenticated customer ONLY
app.post('/api/portal/subscribe', requireCustomer, async (req: AuthenticatedRequest, res) => {
  const memberId = req.auth!.member_id!;
  const { plan_id, payment_method } = req.body ?? {};
  const planId = Number(plan_id);

  if (!Number.isInteger(planId) || planId <= 0) {
    return res.status(400).json({ error: 'Please select a valid membership plan.' });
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
        [planId]
      );
      const plan = planRes.rows[0];
      if (!plan) {
        throw Object.assign(new Error('Selected membership plan not found.'), { httpStatus: 404 });
      }

      await tx.query(
        `UPDATE subscriptions
         SET status = 'Expired'
         WHERE member_id = $1 AND status IN ('Active', 'Pending')`,
        [memberId]
      );

      const subRes = await tx.query<{
        subscription_id: number;
        start_date: string;
        end_date: string;
      }>(
        `INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status)
         VALUES ($1, $2, CURRENT_DATE, CURRENT_DATE + ($3 * INTERVAL '1 day'), 'Active')
         RETURNING subscription_id, TO_CHAR(start_date, 'DD-MM-YYYY') AS start_date, TO_CHAR(end_date, 'DD-MM-YYYY') AS end_date`,
        [memberId, plan.plan_id, plan.duration_days]
      );
      const sub = subRes.rows[0];

      const txRef = generateTransactionRef('TXN-PLAN');
      await tx.query(
        `INSERT INTO payments (subscription_id, amount, payment_method, payment_date, transaction_ref)
         VALUES ($1, $2, $3, NOW(), $4)`,
        [sub.subscription_id, plan.price, sanitizePaymentMethod(payment_method), txRef]
      );

      return {
        subscription_id: sub.subscription_id,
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
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// Cancel own class booking for authenticated customer ONLY
app.delete('/api/portal/bookings/:bookingId', requireCustomer, async (req: AuthenticatedRequest, res) => {
  const memberId = req.auth!.member_id!;
  const bookingId = Number(req.params.bookingId);
  if (!Number.isInteger(bookingId)) {
    return res.status(400).json({ error: 'Invalid booking ID.' });
  }

  try {
    const row = await queryOne(
      `DELETE FROM session_bookings WHERE booking_id = $1 AND member_id = $2 RETURNING booking_id`,
      [bookingId, memberId]
    );
    if (!row) {
      return res.status(404).json({ error: 'Class booking not found on your account.' });
    }
    res.json({ deleted: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Unable to cancel your class reservation.' });
  }
});

// ===========================================================================
// D. STAFF / ADMIN DASHBOARD ENDPOINTS (Strictly requireStaff)
// ===========================================================================

// 1. Overview & Insights (All Members Stats + INR Revenue + Active Staff & Trainers)
app.get('/api/admin/overview', requireStaff, async (_req, res) => {
  try {
    const kpiRow = await queryOne<{
      total_members: number;
      active_members: number;
      monthly_revenue: number;
      most_popular_plan: string;
      most_popular_count: number;
      expiring_count: number;
      open_checkins: number;
      active_staff_count: number;
      active_trainers_count: number;
    }>(`
      SELECT
        (SELECT COUNT(*)::INTEGER FROM members) AS total_members,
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
        (SELECT COUNT(*)::INTEGER FROM attendance_logs WHERE check_out_time IS NULL) AS open_checkins,
        (SELECT COUNT(*)::INTEGER FROM user_accounts WHERE role = 'staff' AND is_active = TRUE) AS active_staff_count,
        (SELECT COUNT(*)::INTEGER FROM trainers) AS active_trainers_count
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

    const activeStaff = await query(`
      SELECT
        account_id,
        full_name,
        email,
        COALESCE(staff_title, 'Club Staff') AS staff_title,
        is_active,
        TO_CHAR(created_at, 'DD-MM-YYYY') AS created_at
      FROM user_accounts
      WHERE role = 'staff' AND is_active = TRUE
      ORDER BY account_id ASC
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
        TO_CHAR(end_date, 'DD-MM-YYYY') AS end_date,
        days_remaining
      FROM vw_expiring_subscriptions
      ORDER BY days_remaining ASC, full_name ASC
    `);

    res.json({
      kpis: kpiRow,
      monthlyRevenue,
      revenueByPlan,
      trainerWorkload,
      activeStaff,
      expiringSoon,
    });
  } catch (err) {
    console.error('Admin overview failed:', err);
    res.status(500).json({ error: 'Unable to load admin overview.' });
  }
});

// 2. Member Directory (Search, Filter, View Registration Details)
app.get('/api/admin/members', requireStaff, async (req, res) => {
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
        TO_CHAR(m.date_of_birth, 'DD-MM-YYYY') AS date_of_birth,
        TO_CHAR(m.join_date, 'DD-MM-YYYY') AS join_date,
        m.emergency_contact,
        EXISTS (
          SELECT 1 FROM user_accounts ua WHERE ua.member_id = m.member_id AND ua.is_active = TRUE
        ) AS has_login_account,
        latest.subscription_id,
        latest.plan_id,
        latest.plan_name,
        latest.price::FLOAT AS plan_price,
        TO_CHAR(latest.start_date, 'DD-MM-YYYY') AS start_date,
        TO_CHAR(latest.end_date, 'DD-MM-YYYY') AS end_date,
        COALESCE(latest.status, 'None') AS subscription_status,
        (
          SELECT TO_CHAR(MAX(a.check_in_time), 'DD-MM-YYYY HH24:MI')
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

// 3. Add New Customer / Walk-In Member + Registration Details (+ optional Login & Plan)
app.post('/api/admin/members', requireStaff, async (req, res) => {
  const {
    full_name,
    email,
    phone,
    date_of_birth,
    emergency_contact,
    password,
    plan_id,
    payment_method,
  } = req.body ?? {};

  const trimmedName = typeof full_name === 'string' ? full_name.trim() : '';
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const trimmedPhone = typeof phone === 'string' ? phone.trim() : '';
  const trimmedDob = typeof date_of_birth === 'string' ? date_of_birth.trim() : '';
  const trimmedEmergency = typeof emergency_contact === 'string' ? emergency_contact.trim() : '';
  const rawPassword = typeof password === 'string' ? password : '';

  if (!trimmedName || !normalizedEmail || !trimmedPhone || !trimmedDob || !trimmedEmergency) {
    return res.status(400).json({ error: 'Please complete all required member registration details.' });
  }
  const isoDob = parseFlexibleDateToIso(trimmedDob);
  if (!isoDob) {
    return res.status(400).json({ error: 'Please enter Date of Birth in DD-MM-YYYY format.' });
  }
  if (rawPassword && rawPassword.length < 6) {
    return res.status(400).json({ error: 'Member portal password must be at least 6 characters.' });
  }

  const parsedPlanId = plan_id ? Number(plan_id) : null;
  if (plan_id && (!Number.isInteger(parsedPlanId) || parsedPlanId! <= 0)) {
    return res.status(400).json({ error: 'Selected membership plan is invalid.' });
  }

  try {
    const result = await withTransaction(async (tx) => {
      const memberRes = await tx.query<{ member_id: number; full_name: string; email: string }>(
        `INSERT INTO members (full_name, email, phone, date_of_birth, join_date, emergency_contact)
         VALUES ($1, $2, $3, $4::DATE, CURRENT_DATE, $5)
         RETURNING member_id, full_name, email`,
        [trimmedName, normalizedEmail, trimmedPhone, isoDob, trimmedEmergency]
      );
      const member = memberRes.rows[0];

      let loginCreated = false;
      if (rawPassword) {
        await tx.query(
          `INSERT INTO user_accounts (email, password_hash, role, member_id, full_name, staff_title, is_active)
           VALUES ($1, $2, 'customer', $3, $4, NULL, TRUE)`,
          [normalizedEmail, hashPassword(rawPassword), member.member_id, member.full_name]
        );
        loginCreated = true;
      }

      let planName: string | null = null;
      let transactionRef: string | null = null;
      let amountPaid: number | null = null;
      let endDate: string | null = null;

      if (parsedPlanId) {
        const planRes = await tx.query<{
          plan_id: number;
          plan_name: string;
          duration_days: number;
          price: number;
        }>(
          `SELECT plan_id, plan_name, duration_days, price::FLOAT AS price
           FROM membership_plans
           WHERE plan_id = $1`,
          [parsedPlanId]
        );
        const plan = planRes.rows[0];
        if (!plan) {
          throw Object.assign(new Error('Selected membership plan does not exist.'), { httpStatus: 400 });
        }

        const subRes = await tx.query<{ subscription_id: number; end_date: string }>(
          `INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status)
           VALUES ($1, $2, CURRENT_DATE, CURRENT_DATE + ($3 * INTERVAL '1 day'), 'Active')
           RETURNING subscription_id, TO_CHAR(end_date, 'DD-MM-YYYY') AS end_date`,
          [member.member_id, plan.plan_id, plan.duration_days]
        );
        const sub = subRes.rows[0];

        transactionRef = generateTransactionRef('TXN-ADM');
        await tx.query(
          `INSERT INTO payments (subscription_id, amount, payment_method, payment_date, transaction_ref)
           VALUES ($1, $2, $3, NOW(), $4)`,
          [sub.subscription_id, plan.price, sanitizePaymentMethod(payment_method), transactionRef]
        );

        planName = plan.plan_name;
        amountPaid = plan.price;
        endDate = sub.end_date;
      }

      return {
        member_id: member.member_id,
        full_name: member.full_name,
        email: member.email,
        login_created: loginCreated,
        plan_name: planName,
        amount_paid: amountPaid,
        end_date: endDate,
        transaction_ref: transactionRef,
      };
    });

    res.status(201).json(result);
  } catch (err: unknown) {
    if (err instanceof Error && 'httpStatus' in err) {
      return res.status(Number((err as { httpStatus: number }).httpStatus)).json({ error: err.message });
    }
    const mapped = mapPgError(err);
    if (mapped.status === 409 && mapped.message.includes('email')) {
      return res.status(409).json({ error: 'A member with this email address already exists.' });
    }
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 4. Atomic Renew / Upgrade Plan + Record INR Payment
app.post('/api/admin/renew', requireStaff, async (req, res) => {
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

      await tx.query(
        `UPDATE subscriptions
         SET status = 'Expired'
         WHERE member_id = $1 AND status IN ('Active', 'Pending')`,
        [memberId]
      );

      const subRes = await tx.query<{ subscription_id: number; end_date: string }>(
        `INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status)
         VALUES ($1, $2, CURRENT_DATE, CURRENT_DATE + ($3 * INTERVAL '1 day'), 'Active')
         RETURNING subscription_id, TO_CHAR(end_date, 'DD-MM-YYYY') AS end_date`,
        [memberId, plan.plan_id, plan.duration_days]
      );
      const sub = subRes.rows[0];

      const txRef = generateTransactionRef('TXN-REN');
      await tx.query(
        `INSERT INTO payments (subscription_id, amount, payment_method, payment_date, transaction_ref)
         VALUES ($1, $2, $3, NOW(), $4)`,
        [sub.subscription_id, plan.price, sanitizePaymentMethod(payment_method), txRef]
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

// 5. Attendance & Operations
app.get('/api/admin/attendance', requireStaff, async (_req, res) => {
  try {
    await ensureUpcomingSessions();
    const logs = await query(`
      SELECT
        a.log_id,
        a.member_id,
        m.full_name,
        m.email,
        COALESCE(v.plan_name, 'Inactive / Walk-In') AS plan_name,
        TO_CHAR(a.check_in_time, 'DD-MM-YYYY HH24:MI') AS check_in_time,
        TO_CHAR(a.check_out_time, 'DD-MM-YYYY HH24:MI') AS check_out_time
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
        TO_CHAR(ws.session_date, 'DD-MM-YYYY') AS session_date,
        TO_CHAR(ws.start_time, 'HH24:MI') AS start_time,
        TO_CHAR(ws.end_time, 'HH24:MI') AS end_time,
        ws.max_capacity,
        COALESCE(
          JSON_AGG(
            JSON_BUILD_OBJECT(
              'booking_id', sb.booking_id,
              'member_id', m.member_id,
              'full_name', m.full_name,
              'booked_at', TO_CHAR(sb.booked_at, 'DD-MM-YYYY HH24:MI')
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

app.post('/api/admin/attendance/checkin', requireStaff, async (req, res) => {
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

app.patch('/api/admin/attendance/:logId/checkout', requireStaff, async (req, res) => {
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

app.delete('/api/admin/bookings/:bookingId', requireStaff, async (req, res) => {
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
