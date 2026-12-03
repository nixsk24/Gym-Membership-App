import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const DB_DIR = path.join(ROOT_DIR, 'db');
export const DB_PATH = path.join(DB_DIR, 'gym_ops.db');
export const SCHEMA_PATH = path.join(DB_DIR, 'schema.sql');
export const SEED_PATH = path.join(DB_DIR, 'seed.sql');

let dbInstance: DatabaseSync | null = null;

function ensureInitialized(db: DatabaseSync): void {
  const row = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'members'")
    .get() as { name?: string } | undefined;

  if (!row?.name) {
    const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
    const seedSql = fs.readFileSync(SEED_PATH, 'utf8');
    db.exec(schemaSql);
    db.exec(seedSql);
  }
}

export function getDb(): DatabaseSync {
  if (!dbInstance) {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    dbInstance = new DatabaseSync(DB_PATH, { enableForeignKeyConstraints: true });
    dbInstance.exec('PRAGMA foreign_keys = ON;');
    ensureInitialized(dbInstance);
  }
  return dbInstance;
}

export function resetDatabase(): void {
  const db = getDb();
  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  const seedSql = fs.readFileSync(SEED_PATH, 'utf8');
  db.exec('PRAGMA foreign_keys = OFF;');
  db.exec(schemaSql);
  db.exec(seedSql);
  db.exec('PRAGMA foreign_keys = ON;');
}

export function getReadOnlyDb(): DatabaseSync {
  getDb(); // Ensure schema & seed exist before opening read-only handle
  return new DatabaseSync(DB_PATH, {
    readOnly: true,
    enableForeignKeyConstraints: true,
  });
}

function stripSqlCommentsAndStrings(sql: string): string {
  // Remove single-quoted strings and comments so keyword checks ignore string literals
  return sql
    .replace(/--[^\r\n]*/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/'(?:''|[^'])*'/g, "''");
}

export function validateReadOnlySql(rawSql: string): { valid: boolean; cleanedSql?: string; error?: string } {
  const trimmed = rawSql.trim();
  if (!trimmed) {
    return { valid: false, error: 'SQL query cannot be empty.' };
  }

  // Strip comments first to inspect real tokens
  const noTrailingSemicolon = trimmed.replace(/;+\s*$/, '');
  const sanitizedForCheck = stripSqlCommentsAndStrings(noTrailingSemicolon).trim();

  if (!sanitizedForCheck) {
    return { valid: false, error: 'SQL query contains only comments.' };
  }

  if (sanitizedForCheck.includes(';')) {
    return { valid: false, error: 'Multiple SQL statements are not allowed in the read-only explorer.' };
  }

  const upper = sanitizedForCheck.toUpperCase();
  const allowedStart =
    upper.startsWith('SELECT ') ||
    upper.startsWith('SELECT\n') ||
    upper.startsWith('SELECT\t') ||
    upper.startsWith('WITH ') ||
    upper.startsWith('WITH\n') ||
    upper.startsWith('EXPLAIN ');

  if (!allowedStart) {
    return {
      valid: false,
      error: 'Only read-only SELECT, WITH (CTE), or EXPLAIN QUERY PLAN statements are permitted.',
    };
  }

  const forbiddenPattern =
    /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|REPLACE|ATTACH|DETACH|PRAGMA|VACUUM|REINDEX|BEGIN|COMMIT|ROLLBACK)\b/i;
  const match = sanitizedForCheck.match(forbiddenPattern);
  if (match) {
    return {
      valid: false,
      error: `Keyword "${match[1].toUpperCase()}" is restricted in read-only mode.`,
    };
  }

  return { valid: true, cleanedSql: noTrailingSemicolon };
}
