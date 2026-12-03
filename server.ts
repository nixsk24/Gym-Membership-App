import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  getDb,
  getReadOnlyDb,
  resetDatabase,
  validateReadOnlySql,
  SCHEMA_PATH,
  SEED_PATH,
} from './src/db/database.ts';
import { SQL_PRESETS } from './src/db/presets.ts';

const PORT = 3000;
const app = express();
app.use(express.json());

// Initialize database at boot
getDb();

function mapSqliteError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (
    msg.includes('UNIQUE constraint failed') ||
    msg.includes('Trainer schedule conflict') ||
    msg.includes('Payment rejected') ||
    msg.includes('Invalid check-out timestamp')
  ) {
    return { status: 409, message: msg };
  }
  if (msg.includes('CHECK constraint failed') || msg.includes('NOT NULL constraint failed')) {
    return { status: 400, message: msg };
  }
  if (msg.includes('FOREIGN KEY constraint failed')) {
    return { status: 400, message: `Referential integrity error: ${msg}` };
  }
  return { status: 500, message: 'Database operation failed.' };
}

// ---------------------------------------------------------------------------
// 1. Dashboard & Analytics Overview (Powered by SQL Views & Aggregations)
// ---------------------------------------------------------------------------
app.get('/api/dashboard', (_req, res) => {
  try {
    const db = getDb();

    const kpis = db
      .prepare(`
        SELECT
          (SELECT COUNT(*) FROM members) AS total_members,
          (SELECT COUNT(*) FROM subscriptions WHERE status = 'Active') AS active_subscriptions,
          (SELECT ROUND(COALESCE(SUM(p.monthly_fee), 0), 2)
           FROM subscriptions s
           INNER JOIN membership_plans p ON s.plan_id = p.plan_id
           WHERE s.status = 'Active') AS active_mrr,
          (SELECT ROUND(COALESCE(SUM(amount_paid), 0), 2)
           FROM payments
           WHERE payment_status = 'Completed' AND strftime('%Y-%m', payment_date) = '2026-11') AS nov_revenue,
          (SELECT ROUND(COALESCE(SUM(amount_paid), 0), 2)
           FROM payments
           WHERE payment_status = 'Completed') AS total_settled_revenue,
          (SELECT COUNT(*) FROM v_churn_risk_members) AS at_risk_count,
          (SELECT COUNT(*) FROM equipment_maintenance WHERE condition_status != 'Operational') AS equipment_attention_count
      `)
      .get();

    const monthlyRevenue = db
      .prepare(`
        SELECT
          billing_month,
          ROUND(SUM(total_revenue), 2) AS month_total,
          SUM(payment_count) AS invoice_count
        FROM v_monthly_revenue_by_plan
        GROUP BY billing_month
        ORDER BY billing_month ASC
      `)
      .all();

    const revenueByPlan = db
      .prepare(`
        SELECT
          p.plan_name,
          p.tier_level,
          p.monthly_fee,
          COUNT(DISTINCT CASE WHEN s.status = 'Active' THEN s.subscription_id END) AS active_subscribers,
          ROUND(COALESCE(SUM(CASE WHEN pay.payment_status = 'Completed' THEN pay.amount_paid ELSE 0 END), 0), 2) AS total_revenue
        FROM membership_plans p
        LEFT JOIN subscriptions s ON p.plan_id = s.plan_id
        LEFT JOIN payments pay ON s.subscription_id = pay.subscription_id
        GROUP BY p.plan_id, p.plan_name, p.tier_level, p.monthly_fee
        ORDER BY total_revenue DESC
      `)
      .all();

    const peakHours = db
      .prepare(`
        SELECT
          strftime('%H', check_in_at) AS hour_24,
          strftime('%H:00', check_in_at) AS hour_label,
          COUNT(*) AS visits
        FROM attendance_logs
        GROUP BY strftime('%H', check_in_at)
        ORDER BY hour_24 ASC
      `)
      .all();

    const trainerWorkload = db
      .prepare(`SELECT * FROM v_trainer_workload ORDER BY active_clients DESC, trainer_name ASC`)
      .all();

    const churnRisk = db
      .prepare(`SELECT * FROM v_churn_risk_members ORDER BY days_until_expiry ASC, days_since_last_visit DESC`)
      .all();

    const zoneDistribution = db
      .prepare(`
        SELECT
          zone_accessed AS zone,
          COUNT(*) AS check_ins,
          COUNT(DISTINCT member_id) AS unique_members
        FROM attendance_logs
        GROUP BY zone_accessed
        ORDER BY check_ins DESC
      `)
      .all();

    res.json({
      kpis,
      monthlyRevenue,
      revenueByPlan,
      peakHours,
      trainerWorkload,
      churnRisk,
      zoneDistribution,
    });
  } catch (err) {
    console.error('Dashboard query error:', err);
    res.status(500).json({ error: 'Failed to load dashboard analytics.' });
  }
});

// ---------------------------------------------------------------------------
// 2. Members, Plans & Trainers CRUD
// ---------------------------------------------------------------------------
app.get('/api/plans', (_req, res) => {
  try {
    const db = getDb();
    const plans = db.prepare('SELECT * FROM membership_plans ORDER BY monthly_fee ASC').all();
    res.json(plans);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load plans.' });
  }
});

app.get('/api/trainers', (_req, res) => {
  try {
    const db = getDb();
    const trainers = db.prepare('SELECT * FROM v_trainer_workload ORDER BY trainer_id ASC').all();
    res.json(trainers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load trainers.' });
  }
});

app.get('/api/members', (req, res) => {
  try {
    const db = getDb();
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : 'All';

    let sql = `
      SELECT
        m.member_id,
        m.full_name,
        m.email,
        m.phone,
        m.date_of_birth,
        m.gender,
        m.emergency_contact,
        m.joined_date,
        m.member_status,
        s.subscription_id,
        s.plan_id,
        p.plan_name,
        p.monthly_fee,
        s.start_date,
        s.end_date,
        s.status AS subscription_status,
        t.trainer_id,
        COALESCE(t.full_name, 'Unassigned') AS trainer_name,
        (SELECT MAX(substr(a.check_in_at, 1, 16))
         FROM attendance_logs a
         WHERE a.member_id = m.member_id) AS last_check_in,
        (SELECT COUNT(*)
         FROM attendance_logs a
         WHERE a.member_id = m.member_id) AS total_visits
      FROM members m
      LEFT JOIN subscriptions s ON s.subscription_id = (
        SELECT s2.subscription_id
        FROM subscriptions s2
        WHERE s2.member_id = m.member_id
        ORDER BY
          CASE s2.status
            WHEN 'Active' THEN 1
            WHEN 'Pending_Payment' THEN 2
            WHEN 'Expired' THEN 3
            ELSE 4
          END,
          s2.end_date DESC
        LIMIT 1
      )
      LEFT JOIN membership_plans p ON s.plan_id = p.plan_id
      LEFT JOIN trainers t ON s.assigned_trainer_id = t.trainer_id
      WHERE 1 = 1
    `;

    const params: string[] = [];
    if (search) {
      sql += ` AND (m.full_name LIKE ? OR m.email LIKE ? OR m.phone LIKE ?)`;
      const like = `%${search}%`;
      params.push(like, like, like);
    }
    if (status && status !== 'All') {
      if (status === 'Expiring') {
        sql += ` AND s.status = 'Active' AND julianday(s.end_date) - julianday('2026-12-02') <= 14`;
      } else {
        sql += ` AND m.member_status = ?`;
        params.push(status);
      }
    }

    sql += ` ORDER BY m.member_id DESC`;

    const rows = db.prepare(sql).all(...params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load members.' });
  }
});

app.post('/api/members', (req, res) => {
  const { full_name, email, phone, date_of_birth, gender, emergency_contact, plan_id, trainer_id, payment_method } =
    req.body ?? {};

  if (!full_name || !email || !phone || !date_of_birth || !gender || !emergency_contact) {
    return res.status(400).json({ error: 'All member profile fields are required.' });
  }

  const db = getDb();
  const today = '2026-12-02';

  try {
    db.exec('BEGIN IMMEDIATE;');

    const insertMember = db.prepare(`
      INSERT INTO members (full_name, email, phone, date_of_birth, gender, emergency_contact, joined_date, member_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'Active')
    `);
    const memberResult = insertMember.run(
      String(full_name).trim(),
      String(email).trim(),
      String(phone).trim(),
      String(date_of_birth).trim(),
      String(gender).trim(),
      String(emergency_contact).trim(),
      today
    );
    const memberId = Number(memberResult.lastInsertRowid);

    let subscriptionId: number | null = null;
    if (plan_id) {
      const plan = db
        .prepare('SELECT plan_id, duration_days, monthly_fee FROM membership_plans WHERE plan_id = ?')
        .get(Number(plan_id)) as { plan_id: number; duration_days: number; monthly_fee: number } | undefined;

      if (!plan) {
        db.exec('ROLLBACK;');
        return res.status(400).json({ error: 'Selected membership plan does not exist.' });
      }

      const endDateRow = db
        .prepare("SELECT date(?, '+' || ? || ' days') AS end_date")
        .get(today, plan.duration_days) as { end_date: string };

      const subResult = db
        .prepare(`
          INSERT INTO subscriptions (member_id, plan_id, assigned_trainer_id, start_date, end_date, status, auto_renew)
          VALUES (?, ?, ?, ?, ?, 'Active', 1)
        `)
        .run(memberId, plan.plan_id, trainer_id ? Number(trainer_id) : null, today, endDateRow.end_date);

      subscriptionId = Number(subResult.lastInsertRowid);

      const invoiceRef = `INV-202612-${String(Date.now()).slice(-4)}-${memberId}`;
      db.prepare(`
        INSERT INTO payments (subscription_id, amount_paid, payment_date, payment_method, invoice_ref, payment_status)
        VALUES (?, ?, ?, ?, ?, 'Completed')
      `).run(subscriptionId, plan.monthly_fee, today, payment_method || 'UPI', invoiceRef);
    }

    db.exec('COMMIT;');
    res.status(201).json({ member_id: memberId, subscription_id: subscriptionId });
  } catch (err) {
    try {
      db.exec('ROLLBACK;');
    } catch {
      // ignore if already rolled back
    }
    const mapped = mapSqliteError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.patch('/api/members/:id/status', (req, res) => {
  const memberId = Number(req.params.id);
  const { member_status } = req.body ?? {};
  if (!Number.isInteger(memberId) || !member_status) {
    return res.status(400).json({ error: 'Invalid member ID or status.' });
  }
  try {
    const db = getDb();
    const result = db
      .prepare('UPDATE members SET member_status = ? WHERE member_id = ?')
      .run(String(member_status), memberId);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Member not found.' });
    }
    res.json({ updated: true });
  } catch (err) {
    const mapped = mapSqliteError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// ---------------------------------------------------------------------------
// 3. Subscriptions & Atomic Payment Transactions
// ---------------------------------------------------------------------------
app.get('/api/subscriptions', (_req, res) => {
  try {
    const db = getDb();
    const rows = db
      .prepare(`
        SELECT
          s.subscription_id,
          s.member_id,
          m.full_name AS member_name,
          s.plan_id,
          p.plan_name,
          p.monthly_fee,
          p.duration_days,
          s.assigned_trainer_id,
          COALESCE(t.full_name, 'Unassigned') AS trainer_name,
          s.start_date,
          s.end_date,
          s.status,
          s.auto_renew
        FROM subscriptions s
        INNER JOIN members m ON s.member_id = m.member_id
        INNER JOIN membership_plans p ON s.plan_id = p.plan_id
        LEFT JOIN trainers t ON s.assigned_trainer_id = t.trainer_id
        ORDER BY s.subscription_id DESC
      `)
      .all();
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load subscriptions.' });
  }
});

app.post('/api/subscriptions', (req, res) => {
  const { member_id, plan_id, assigned_trainer_id, start_date, auto_renew, status } = req.body ?? {};
  if (!member_id || !plan_id) {
    return res.status(400).json({ error: 'member_id and plan_id are required.' });
  }

  const db = getDb();
  const start = start_date || '2026-12-02';

  try {
    const plan = db
      .prepare('SELECT duration_days FROM membership_plans WHERE plan_id = ?')
      .get(Number(plan_id)) as { duration_days: number } | undefined;

    if (!plan) {
      return res.status(400).json({ error: 'Membership plan not found.' });
    }

    const endRow = db
      .prepare("SELECT date(?, '+' || ? || ' days') AS end_date")
      .get(start, plan.duration_days) as { end_date: string };

    const result = db
      .prepare(`
        INSERT INTO subscriptions (member_id, plan_id, assigned_trainer_id, start_date, end_date, status, auto_renew)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        Number(member_id),
        Number(plan_id),
        assigned_trainer_id ? Number(assigned_trainer_id) : null,
        start,
        endRow.end_date,
        status || 'Pending_Payment',
        auto_renew ? 1 : 0
      );

    res.status(201).json({ subscription_id: Number(result.lastInsertRowid), end_date: endRow.end_date });
  } catch (err) {
    const mapped = mapSqliteError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.get('/api/payments', (_req, res) => {
  try {
    const db = getDb();
    const payments = db
      .prepare(`
        SELECT
          pay.payment_id,
          pay.subscription_id,
          m.full_name AS member_name,
          p.plan_name,
          pay.amount_paid,
          pay.payment_date,
          pay.payment_method,
          pay.invoice_ref,
          pay.payment_status,
          s.status AS subscription_status,
          s.end_date AS subscription_end_date
        FROM payments pay
        INNER JOIN subscriptions s ON pay.subscription_id = s.subscription_id
        INNER JOIN members m ON s.member_id = m.member_id
        INNER JOIN membership_plans p ON s.plan_id = p.plan_id
        ORDER BY pay.payment_date DESC, pay.payment_id DESC
      `)
      .all();
    res.json(payments);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load payments.' });
  }
});

// Atomic Transaction: Insert Payment + Activate/Extend Subscription
app.post('/api/payments', (req, res) => {
  const { subscription_id, amount_paid, payment_method, extend_days } = req.body ?? {};
  const subId = Number(subscription_id);
  const amount = Number(amount_paid);
  const daysToExtend = Number.isFinite(Number(extend_days)) ? Number(extend_days) : 30;

  if (!Number.isInteger(subId) || !Number.isFinite(amount)) {
    return res.status(400).json({ error: 'Valid subscription_id and amount_paid are required.' });
  }

  const db = getDb();
  const today = '2026-12-02';
  const invoiceRef = `INV-TX-${Date.now().toString().slice(-6)}`;

  try {
    db.exec('BEGIN IMMEDIATE;');

    const sub = db
      .prepare(`
        SELECT s.subscription_id, s.status, s.end_date, p.duration_days
        FROM subscriptions s
        INNER JOIN membership_plans p ON s.plan_id = p.plan_id
        WHERE s.subscription_id = ?
      `)
      .get(subId) as { subscription_id: number; status: string; end_date: string; duration_days: number } | undefined;

    if (!sub) {
      db.exec('ROLLBACK;');
      return res.status(404).json({ error: 'Subscription not found. Transaction rolled back.' });
    }

    const payRes = db
      .prepare(`
        INSERT INTO payments (subscription_id, amount_paid, payment_date, payment_method, invoice_ref, payment_status)
        VALUES (?, ?, ?, ?, ?, 'Completed')
      `)
      .run(subId, amount, today, String(payment_method || 'UPI'), invoiceRef);

    const extension = daysToExtend > 0 ? daysToExtend : sub.duration_days;
    const baseDate = sub.end_date > today ? sub.end_date : today;
    const newEndRow = db
      .prepare("SELECT date(?, '+' || ? || ' days') AS new_end")
      .get(baseDate, extension) as { new_end: string };

    db.prepare(`
      UPDATE subscriptions
      SET status = 'Active',
          end_date = ?
      WHERE subscription_id = ?
    `).run(newEndRow.new_end, subId);

    db.exec('COMMIT;');

    res.status(201).json({
      payment_id: Number(payRes.lastInsertRowid),
      invoice_ref: invoiceRef,
      new_end_date: newEndRow.new_end,
      transaction_steps: [
        'BEGIN IMMEDIATE;',
        `INSERT INTO payments (subscription_id=${subId}, amount_paid=${amount}, method='${payment_method || 'UPI'}', invoice_ref='${invoiceRef}')`,
        `UPDATE subscriptions SET status='Active', end_date='${newEndRow.new_end}' WHERE subscription_id=${subId}`,
        'COMMIT;',
      ],
    });
  } catch (err) {
    try {
      db.exec('ROLLBACK;');
    } catch {
      // already rolled back
    }
    const mapped = mapSqliteError(err);
    res.status(mapped.status).json({
      error: `${mapped.message} (Transaction rolled back cleanly)`,
    });
  }
});

// ---------------------------------------------------------------------------
// 4. Attendance Logs (Check-In / Check-Out + Trigger Validation)
// ---------------------------------------------------------------------------
app.get('/api/attendance', (_req, res) => {
  try {
    const db = getDb();
    const logs = db
      .prepare(`
        SELECT
          a.attendance_id,
          a.member_id,
          m.full_name AS member_name,
          a.check_in_at,
          a.check_out_at,
          a.zone_accessed
        FROM attendance_logs a
        INNER JOIN members m ON a.member_id = m.member_id
        ORDER BY a.check_in_at DESC, a.attendance_id DESC
        LIMIT 80
      `)
      .all();
    res.json(logs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load attendance logs.' });
  }
});

app.post('/api/attendance', (req, res) => {
  const { member_id, zone_accessed, check_in_at } = req.body ?? {};
  if (!member_id || !zone_accessed) {
    return res.status(400).json({ error: 'member_id and zone_accessed are required.' });
  }
  const timestamp = check_in_at || '2026-12-02 19:15';
  try {
    const db = getDb();
    const result = db
      .prepare(`
        INSERT INTO attendance_logs (member_id, check_in_at, zone_accessed)
        VALUES (?, ?, ?)
      `)
      .run(Number(member_id), String(timestamp), String(zone_accessed));
    res.status(201).json({ attendance_id: Number(result.lastInsertRowid) });
  } catch (err) {
    const mapped = mapSqliteError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.patch('/api/attendance/:id/checkout', (req, res) => {
  const attendanceId = Number(req.params.id);
  const { check_out_at } = req.body ?? {};
  if (!Number.isInteger(attendanceId)) {
    return res.status(400).json({ error: 'Invalid attendance ID.' });
  }
  const outTime = check_out_at || '2026-12-02 20:30';
  try {
    const db = getDb();
    const result = db
      .prepare('UPDATE attendance_logs SET check_out_at = ? WHERE attendance_id = ?')
      .run(String(outTime), attendanceId);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Attendance record not found.' });
    }
    res.json({ updated: true, check_out_at: outTime });
  } catch (err) {
    const mapped = mapSqliteError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// ---------------------------------------------------------------------------
// 5. Trainer Workout Sessions (Demonstrates Overlap Prevention Trigger)
// ---------------------------------------------------------------------------
app.get('/api/sessions', (_req, res) => {
  try {
    const db = getDb();
    const sessions = db
      .prepare(`
        SELECT
          ws.session_id,
          ws.trainer_id,
          t.full_name AS trainer_name,
          ws.member_id,
          m.full_name AS member_name,
          ws.session_date,
          ws.start_time,
          ws.end_time,
          ws.focus_area,
          ws.session_status
        FROM workout_sessions ws
        INNER JOIN trainers t ON ws.trainer_id = t.trainer_id
        INNER JOIN members m ON ws.member_id = m.member_id
        ORDER BY ws.session_date DESC, ws.start_time ASC
      `)
      .all();
    res.json(sessions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load workout sessions.' });
  }
});

app.post('/api/sessions', (req, res) => {
  const { trainer_id, member_id, session_date, start_time, end_time, focus_area } = req.body ?? {};
  if (!trainer_id || !member_id || !session_date || !start_time || !end_time || !focus_area) {
    return res.status(400).json({ error: 'All workout session fields are required.' });
  }

  try {
    const db = getDb();
    const result = db
      .prepare(`
        INSERT INTO workout_sessions (trainer_id, member_id, session_date, start_time, end_time, focus_area, session_status)
        VALUES (?, ?, ?, ?, ?, ?, 'Scheduled')
      `)
      .run(
        Number(trainer_id),
        Number(member_id),
        String(session_date),
        String(start_time),
        String(end_time),
        String(focus_area).trim()
      );
    res.status(201).json({ session_id: Number(result.lastInsertRowid) });
  } catch (err) {
    const mapped = mapSqliteError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// ---------------------------------------------------------------------------
// 6. Equipment Maintenance
// ---------------------------------------------------------------------------
app.get('/api/equipment', (_req, res) => {
  try {
    const db = getDb();
    const rows = db.prepare('SELECT * FROM equipment_maintenance ORDER BY next_service_due ASC').all();
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load equipment.' });
  }
});

app.patch('/api/equipment/:id', (req, res) => {
  const id = Number(req.params.id);
  const { condition_status } = req.body ?? {};
  if (!Number.isInteger(id) || !condition_status) {
    return res.status(400).json({ error: 'Invalid equipment ID or condition_status.' });
  }
  try {
    const db = getDb();
    const result = db
      .prepare(`
        UPDATE equipment_maintenance
        SET condition_status = ?,
            last_service_date = CASE WHEN ? = 'Operational' THEN '2026-12-02' ELSE last_service_date END,
            next_service_due = CASE WHEN ? = 'Operational' THEN date('2026-12-02', '+90 days') ELSE next_service_due END
        WHERE equipment_id = ?
      `)
      .run(String(condition_status), String(condition_status), String(condition_status), id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Equipment record not found.' });
    }
    res.json({ updated: true });
  } catch (err) {
    const mapped = mapSqliteError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// ---------------------------------------------------------------------------
// 7. DBMS Lab: Schema Introspection, Presets, Read-Only Query Runner, Reset
// ---------------------------------------------------------------------------
app.get('/api/dbms/schema', (_req, res) => {
  try {
    const db = getDb();
    const tablesRaw = db
      .prepare(`
        SELECT name, sql
        FROM sqlite_master
        WHERE type = 'table' AND name NOT LIKE 'sqlite_%'
        ORDER BY name ASC
      `)
      .all() as Array<{ name: string; sql: string }>;

    const tables = tablesRaw.map((t) => {
      const safeName = t.name.replace(/"/g, '""');
      const columns = db.prepare(`PRAGMA table_info("${safeName}")`).all();
      const foreignKeys = db.prepare(`PRAGMA foreign_key_list("${safeName}")`).all();
      const indexes = db.prepare(`PRAGMA index_list("${safeName}")`).all();
      const countRow = db.prepare(`SELECT COUNT(*) AS row_count FROM "${safeName}"`).get() as { row_count: number };
      return {
        name: t.name,
        sql: t.sql,
        rowCount: countRow.row_count,
        columns,
        foreignKeys,
        indexes,
      };
    });

    const views = db
      .prepare(`SELECT name, sql FROM sqlite_master WHERE type = 'view' ORDER BY name ASC`)
      .all();
    const triggers = db
      .prepare(`SELECT name, tbl_name, sql FROM sqlite_master WHERE type = 'trigger' ORDER BY name ASC`)
      .all();
    const indexes = db
      .prepare(`SELECT name, tbl_name, sql FROM sqlite_master WHERE type = 'index' AND sql IS NOT NULL ORDER BY name ASC`)
      .all();

    const fullSchemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');

    res.json({
      tables,
      views,
      triggers,
      indexes,
      fullSchemaSql,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to introspect database schema.' });
  }
});

app.get('/api/dbms/presets', (_req, res) => {
  res.json(SQL_PRESETS);
});

app.post('/api/dbms/query', (req, res) => {
  const { sql } = req.body ?? {};
  if (typeof sql !== 'string') {
    return res.status(400).json({ error: 'Request body must include a SQL string.' });
  }

  const validation = validateReadOnlySql(sql);
  if (!validation.valid || !validation.cleanedSql) {
    return res.status(400).json({ error: validation.error });
  }

  let roDb: ReturnType<typeof getReadOnlyDb> | null = null;
  try {
    roDb = getReadOnlyDb();
    const start = performance.now();
    const stmt = roDb.prepare(validation.cleanedSql);
    const rows = stmt.all() as Array<Record<string, unknown>>;
    const elapsedMs = Number((performance.now() - start).toFixed(2));

    const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
    const truncated = rows.length > 500;
    const limitedRows = truncated ? rows.slice(0, 500) : rows;

    res.json({
      columns,
      rows: limitedRows,
      rowCount: rows.length,
      truncated,
      elapsedMs,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'SQL execution failed.';
    res.status(400).json({ error: msg });
  } finally {
    try {
      roDb?.close();
    } catch {
      // ignore close errors
    }
  }
});

app.post('/api/dbms/reset', (_req, res) => {
  try {
    resetDatabase();
    res.json({ reset: true, message: 'Database restored to initial 3NF seeded state.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to reset database.' });
  }
});

app.get('/api/dbms/download/:file', (req, res) => {
  const file = req.params.file;
  if (file === 'schema.sql') {
    res.setHeader('Content-Type', 'application/sql; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="ironledger_schema.sql"');
    return res.send(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  }
  if (file === 'seed.sql') {
    res.setHeader('Content-Type', 'application/sql; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="ironledger_seed.sql"');
    return res.send(fs.readFileSync(SEED_PATH, 'utf8'));
  }
  res.status(404).json({ error: 'Requested SQL file not found.' });
});

// ---------------------------------------------------------------------------
// Vite Middleware (Dev) or Static Dist Serving (Prod)
// ---------------------------------------------------------------------------
async function startServer() {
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
    console.log(`IronLedger DBMS server listening on http://localhost:${PORT}`);
  });
}

startServer();
