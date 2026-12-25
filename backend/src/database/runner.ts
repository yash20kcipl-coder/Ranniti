import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { Pool, PoolClient } from 'pg';
import { logger } from '../utils/logger';
import { getTableEntriesForTarget, resolveTablesDir, TABLE_MANIFEST } from './manifest';

const SCHEMA_MIGRATIONS_DDL = `
  CREATE TABLE IF NOT EXISTS schema_migrations (
    file_name  TEXT PRIMARY KEY,
    checksum   TEXT NOT NULL,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
`;

const MIGRATION_STATEMENT_TIMEOUT_MS = 300000; // 5 minutes (Rule 25)

const computeChecksum = (sql: string): string =>
  crypto.createHash('sha256').update(sql.replace(/\r\n/g, '\n')).digest('hex');

export interface ApplySchemaOptions {
  /** When true, only reads schema_migrations (if present) and logs pending files without executing any DDL. */
  dryRun?: boolean;
}

export interface ApplySchemaResult {
  applied: string[];
  skipped: string[];
  pending: string[];
}

/**
 * Applies a specific list of table schema files inside transactions with SHA-256 checksum tracking.
 * Unchanged files already recorded in `schema_migrations` are skipped automatically.
 */
async function applyTableFilesWithClient(
  client: PoolClient,
  files: string[],
  dbLabel: string,
  options: ApplySchemaOptions = {}
): Promise<ApplySchemaResult> {
  const { dryRun = false } = options;
  const tablesDir = resolveTablesDir();

  await client.query(`SET statement_timeout = ${MIGRATION_STATEMENT_TIMEOUT_MS}`);
  try {
    let appliedChecksums = new Map<string, string>();
    if (dryRun) {
      const tableCheck = await client.query<{ exists: boolean }>(
        `SELECT to_regclass('public.schema_migrations') IS NOT NULL AS exists`
      );
      if (tableCheck.rows[0]?.exists) {
        const existingRes = await client.query<{ file_name: string; checksum: string }>(
          `SELECT file_name, checksum FROM schema_migrations`
        );
        appliedChecksums = new Map(existingRes.rows.map((row) => [row.file_name, row.checksum]));
      }
    } else {
      await client.query(SCHEMA_MIGRATIONS_DDL);
      const existingRes = await client.query<{ file_name: string; checksum: string }>(
        `SELECT file_name, checksum FROM schema_migrations`
      );
      appliedChecksums = new Map(existingRes.rows.map((row) => [row.file_name, row.checksum]));
    }

    const applied: string[] = [];
    const skipped: string[] = [];
    const pending: string[] = [];

    for (const fileName of files) {
      const filePath = path.join(tablesDir, fileName);
      if (!fs.existsSync(filePath)) {
        throw new Error(
          `Table schema file '${fileName}' not found at '${filePath}'. Ensure .sql files are copied during build.`
        );
      }

      const sql = fs.readFileSync(filePath, 'utf8');
      const checksum = computeChecksum(sql);

      if (appliedChecksums.get(fileName) === checksum) {
        skipped.push(fileName);
        continue;
      }

      if (dryRun) {
        const reason = appliedChecksums.has(fileName) ? 'checksum changed' : 'not yet tracked';
        pending.push(fileName);
        logger.info(`[SchemaRunner:${dbLabel}] [DRY RUN] Would apply '${fileName}' (${reason})`);
        continue;
      }

      await client.query('BEGIN');
      try {
        await client.query(`SET LOCAL statement_timeout = ${MIGRATION_STATEMENT_TIMEOUT_MS}`);
        await client.query(sql);
        await client.query(
          `INSERT INTO schema_migrations (file_name, checksum, applied_at)
           VALUES ($1, $2, NOW())
           ON CONFLICT (file_name) DO UPDATE SET
             checksum = EXCLUDED.checksum,
             applied_at = NOW()`,
          [fileName, checksum]
        );
        await client.query('COMMIT');
        applied.push(fileName);
        logger.info(`[SchemaRunner:${dbLabel}] Applied '${fileName}'`);
      } catch (err) {
        await client.query('ROLLBACK').catch(() => { });
        throw err;
      }
    }

    return { applied, skipped, pending };
  } finally {
    await client.query('RESET statement_timeout').catch(() => { });
  }
}

/**
 * Applies all manifest table files for the given DB target ('master' | 'tenant').
 */
export async function applySchemaForTarget(
  pool: Pool,
  dbType: 'master' | 'tenant',
  dbLabel: string = dbType,
  options: ApplySchemaOptions = {}
): Promise<ApplySchemaResult> {
  const entries = getTableEntriesForTarget(dbType);
  const files = entries.map((e) => e.file);

  const client = await pool.connect();
  try {
    const result = await applyTableFilesWithClient(client, files, dbLabel, options);
    if (options.dryRun) {
      logger.info(
        `[SchemaRunner:${dbLabel}] [DRY RUN] ${result.pending.length} pending, ${result.skipped.length} unchanged (no DB writes executed).`
      );
    } else {
      logger.info(
        `[SchemaRunner:${dbLabel}] Done — ${result.applied.length} applied, ${result.skipped.length} unchanged.`
      );
    }
    return result;
  } finally {
    client.release();
  }
}

/**
 * Ensures a subset of manifest table files are applied (useful for standalone seeders).
 * Respects manifest dependency ordering regardless of input order.
 */
export async function ensureTablesApplied(
  pool: Pool,
  fileNames: string[],
  dbLabel: string = 'master'
): Promise<ApplySchemaResult> {
  const requested = new Set(fileNames);
  const orderedFiles = TABLE_MANIFEST.map((e) => e.file).filter((f) => requested.has(f));

  const unknownFiles = fileNames.filter((f) => !orderedFiles.includes(f));
  if (unknownFiles.length > 0) {
    throw new Error(`Unknown table schema file(s) not in TABLE_MANIFEST: ${unknownFiles.join(', ')}`);
  }

  const client = await pool.connect();
  try {
    return await applyTableFilesWithClient(client, orderedFiles, dbLabel);
  } finally {
    client.release();
  }
}
