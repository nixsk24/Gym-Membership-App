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

async function ensureSchemaAndSeed(execSql: (sql: string) => Promise<void>, runQuery: DbClient['query']): Promise<void> {
  const check = await runQuery<{ exists: boolean }>(
    `SELECT EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = 'members'
    ) AS exists`
  );

  if (!check.rows[0]?.exists) {
    const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
    const viewsSql = fs.readFileSync(VIEWS_PATH, 'utf8');
    const seedSql = fs.readFileSync(SEED_PATH, 'utf8');
    await execSql(schemaSql);
    await execSql(viewsSql);
    await execSql(seedSql);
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
      try {
        if (!fs.existsSync(path.dirname(PGLITE_DATA_DIR))) {
          fs.mkdirSync(path.dirname(PGLITE_DATA_DIR), { recursive: true });
        }

        const runWithPglite = async (instance: PGlite) => {
          await instance.waitReady;
          await ensureSchemaAndSeed(
            async (sql) => {
              await instance.exec(sql);
            },
            (sql, params) => instance.query(sql, params)
          );
          pgLite = instance;
        };

        try {
          await runWithPglite(new PGlite(PGLITE_DATA_DIR));
        } catch (diskErr) {
          console.warn('PGlite disk data directory failed to initialize, recreating clean .pgdata:', diskErr);
          try {
            fs.rmSync(PGLITE_DATA_DIR, { recursive: true, force: true });
            await runWithPglite(new PGlite(PGLITE_DATA_DIR));
          } catch (retryErr) {
            console.warn('PGlite clean disk init failed, falling back to in-memory PGlite:', retryErr);
            await runWithPglite(new PGlite());
          }
        }
      } catch (err) {
        pgLite = null;
        initPromise = null;
        throw err;
      }
    })();
  }
  await initPromise;
  return { kind: 'pglite', db: pgLite! };
}

export async function initDatabase(): Promise<void> {
  await getEngine();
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
