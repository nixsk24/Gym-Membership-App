import fs from 'node:fs';
import path from 'node:path';
import { Pool, type PoolClient } from 'pg';
import { PGlite } from '@electric-sql/pglite';

const ROOT_DIR = process.cwd();
const SCHEMA_PATH = path.join(ROOT_DIR, 'database', 'schema.sql');
const VIEWS_PATH = path.join(ROOT_DIR, 'database', 'views.sql');
const SEED_PATH = path.join(ROOT_DIR, 'database', 'seed.sql');
const PGLITE_DATA_DIR = path.join(ROOT_DIR, 'database', '.pgdata');

export interface DbClient {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
}

let pgPool: Pool | null = null;
let pgLite: PGlite | null = null;
let initPromise: Promise<void> | null = null;

async function shiftStaleSessionsIfNeeded(
  runQuery: DbClient['query']
): Promise<void> {
  const upcoming = await runQuery<{ upcoming_count: number }>(
    `SELECT COUNT(*)::INTEGER AS upcoming_count
     FROM workout_sessions
     WHERE session_date >= CURRENT_DATE`
  );
  if ((upcoming.rows[0]?.upcoming_count ?? 0) === 0) {
    const shiftRes = await runQuery<{ shift_days: number | null }>(
      `SELECT (CURRENT_DATE - MIN(session_date))::INTEGER AS shift_days
       FROM workout_sessions`
    );
    const shiftDays = shiftRes.rows[0]?.shift_days;
    if (shiftDays && shiftDays > 0) {
      await runQuery(
        `UPDATE workout_sessions
         SET session_date = session_date + $1::INTEGER`,
        [shiftDays]
      );
    }
  }
}

async function ensureSchemaAndSeed(execSql: (sql: string) => Promise<void>, runQuery: DbClient['query']): Promise<void> {
  const check = await runQuery<{ has_members: boolean; has_accounts: boolean }>(
    `SELECT
      EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'members'
      ) AS has_members,
      EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'user_accounts'
      ) AS has_accounts`
  );

  const row = check.rows[0];
  if (!row?.has_members || !row?.has_accounts) {
    if (row?.has_members && !row?.has_accounts) {
      await execSql(`
        DROP VIEW IF EXISTS vw_expiring_subscriptions, vw_trainer_workload, vw_monthly_revenue_by_plan, vw_active_member_profiles CASCADE;
        DROP TABLE IF EXISTS user_accounts, attendance_logs, session_bookings, workout_sessions, trainers, payments, subscriptions, members, membership_plans CASCADE;
      `);
    }
    const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
    const viewsSql = fs.readFileSync(VIEWS_PATH, 'utf8');
    const seedSql = fs.readFileSync(SEED_PATH, 'utf8');
    await execSql(schemaSql);
    await execSql(viewsSql);
    await execSql(seedSql);
  }

  await shiftStaleSessionsIfNeeded(runQuery);
}

export async function ensureUpcomingSessions(): Promise<void> {
  const engine = await getEngine();
  if (engine.kind === 'pg') {
    await shiftStaleSessionsIfNeeded(
      <T = Record<string, unknown>>(sql: string, params?: unknown[]) =>
        engine.pool.query(sql, params) as unknown as Promise<{ rows: T[] }>
    );
  } else {
    await shiftStaleSessionsIfNeeded((sql, params) => engine.db.query(sql, params));
  }
}

async function getEngine(): Promise<
  | { kind: 'pg'; pool: Pool }
  | { kind: 'pglite'; db: PGlite }
> {
  const databaseUrl = process.env.DATABASE_URL?.trim();

  if (databaseUrl) {
    if (!pgPool) {
      pgPool = new Pool({
        connectionString: databaseUrl,
        max: 10,
        connectionTimeoutMillis: 15000,
      });
      pgPool.on('error', (err) => {
        console.error('Unexpected PostgreSQL pool error:', err);
      });
    }
    if (!initPromise) {
      initPromise = ensureSchemaAndSeed(
        async (sql) => {
          await pgPool!.query(sql);
        },
        <T = Record<string, unknown>>(sql: string, params?: unknown[]) =>
          pgPool!.query(sql, params) as unknown as Promise<{ rows: T[] }>
      );
    }
    await initPromise;
    return { kind: 'pg', pool: pgPool };
  }

  // Zero-config embedded PostgreSQL (PGlite) when DATABASE_URL is not set
  if (!initPromise) {
    initPromise = (async () => {
      if (!fs.existsSync(path.dirname(PGLITE_DATA_DIR))) {
        fs.mkdirSync(path.dirname(PGLITE_DATA_DIR), { recursive: true });
      }

      const startPglite = async () => {
        const pidFile = path.join(PGLITE_DATA_DIR, 'postmaster.pid');
        if (fs.existsSync(pidFile)) {
          fs.rmSync(pidFile, { force: true });
        }
        const instance = new PGlite(PGLITE_DATA_DIR);
        await instance.waitReady;
        return instance;
      };

      try {
        pgLite = await startPglite();
      } catch (err) {
        console.warn('Embedded PostgreSQL data directory could not start cleanly; rebuilding from SQL scripts:', err);
        fs.rmSync(PGLITE_DATA_DIR, { recursive: true, force: true });
        pgLite = await startPglite();
      }

      await ensureSchemaAndSeed(
        async (sql) => {
          await pgLite!.exec(sql);
        },
        (sql, params) => pgLite!.query(sql, params)
      );
    })().catch((err) => {
      pgLite = null;
      initPromise = null;
      throw err;
    });
  }
  await initPromise;
  return { kind: 'pglite', db: pgLite! };
}

export async function initDatabase(): Promise<void> {
  await getEngine();
}

export async function closeDatabase(): Promise<void> {
  if (pgLite) {
    try {
      await pgLite.close();
    } catch {
      // ignore shutdown errors
    }
    pgLite = null;
  }
  if (pgPool) {
    try {
      await pgPool.end();
    } catch {
      // ignore shutdown errors
    }
    pgPool = null;
  }
  initPromise = null;
}

export async function query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  const engine = await getEngine();
  if (engine.kind === 'pg') {
    const res = await engine.pool.query(sql, params);
    return res.rows as T[];
  }
  const res = await engine.db.query<T>(sql, params);
  return res.rows;
}

export async function queryOne<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}

export async function withTransaction<T>(fn: (tx: DbClient) => Promise<T>): Promise<T> {
  const engine = await getEngine();

  if (engine.kind === 'pg') {
    const client: PoolClient = await engine.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn({
        query: <R = Record<string, unknown>>(sql: string, params: unknown[] = []) =>
          client.query(sql, params) as unknown as Promise<{ rows: R[] }>,
      });
      await client.query('COMMIT');
      return result;
    } catch (err) {
      try {
        await client.query('ROLLBACK');
      } catch {
        // ignore rollback error
      }
      throw err;
    } finally {
      client.release();
    }
  }

  // PGlite explicit transaction
  return await engine.db.transaction(async (tx) => {
    return await fn({
      query: <R = Record<string, unknown>>(sql: string, params: unknown[] = []) =>
        tx.query<R>(sql, params),
    });
  });
}
