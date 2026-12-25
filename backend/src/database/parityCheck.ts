import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';
import {
  getSharedTableNames,
  getTableNamesForTarget,
  resolveTablesDir,
  TABLE_MANIFEST,
} from './manifest';

export interface ManifestValidationResult {
  valid: boolean;
  errors: string[];
  fileCount: number;
}

/**
 * Static validation: ensures src/database/tables/*.sql and TABLE_MANIFEST stay 100% synced
 * and comply with snake_case naming (no numeric/timestamp prefixes).
 */
export function validateTableManifest(): ManifestValidationResult {
  const errors: string[] = [];
  const tablesDir = resolveTablesDir();
  const diskFiles = fs
    .readdirSync(tablesDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  const seen = new Set<string>();
  const manifestFiles: string[] = [];

  for (const entry of TABLE_MANIFEST) {
    if (seen.has(entry.file)) {
      errors.push(`Duplicate entry in TABLE_MANIFEST: '${entry.file}'`);
    }
    seen.add(entry.file);
    manifestFiles.push(entry.file);

    if (/^\d/.test(entry.file)) {
      errors.push(`Schema filename must not have numeric/timestamp prefix (Rule 7): '${entry.file}'`);
    }
    if (!/^[a-z][a-z0-9_]*\.sql$/.test(entry.file)) {
      errors.push(`Schema filename must be descriptive snake_case ending in .sql: '${entry.file}'`);
    }
    if (!diskFiles.includes(entry.file)) {
      errors.push(`Listed in TABLE_MANIFEST but missing on disk: '${entry.file}'`);
    }
  }

  for (const file of diskFiles) {
    if (!seen.has(file)) {
      errors.push(`Exists on disk but missing from TABLE_MANIFEST: '${file}'`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    fileCount: manifestFiles.length,
  };
}

function extractSqlTableColumns(sql: string, tableName: string): Set<string> | null {
  const match = sql.match(new RegExp(`CREATE TABLE IF NOT EXISTS\\s+${tableName}\\s*\\(([\\s\\S]*?)\\n\\);`, 'i'));
  if (!match) return null;

  const cols = new Set<string>();
  const skipKeywords = new Set(['CONSTRAINT', 'PRIMARY', 'UNIQUE', 'FOREIGN', 'CHECK']);
  for (const rawLine of match[1].split('\n')) {
    const line = rawLine.replace(/--.*$/, '').trim();
    if (!line) continue;
    const colMatch = line.match(/^"?([a-z_][a-z0-9_]*)"?\s+[A-Z]/i);
    if (!colMatch) continue;
    if (skipKeywords.has(colMatch[1].toUpperCase())) continue;
    cols.add(colMatch[1].toLowerCase());
  }
  return cols;
}

/**
 * Static validation: ensures every hardcoded COLUMNS list in provisioning services
 * matches the corresponding src/database/tables/<table_name>.sql definition.
 */
export function validateProvisionServiceColumns(): { valid: boolean; errors: string[]; checkedCount: number } {
  const candidateDirs = [
    path.join(__dirname, '../provisioning/services'),
    path.join(__dirname, '../../src/provisioning/services'),
    path.join(process.cwd(), 'src/provisioning/services'),
    path.join(process.cwd(), 'backend/src/provisioning/services'),
  ];
  const servicesDir = candidateDirs.find(
    (dir) => fs.existsSync(dir) && fs.readdirSync(dir).some((f) => f.endsWith('.provision.service.ts'))
  );

  if (!servicesDir) {
    return { valid: true, errors: [], checkedCount: 0 };
  }

  const tablesDir = resolveTablesDir();
  const errors: string[] = [];
  let checkedCount = 0;

  const parseArray = (src: string, constName: string): string[] | null => {
    const m = src.match(new RegExp(`static readonly ${constName}\\s*=\\s*\\[([\\s\\S]*?)\\];`));
    if (!m) return null;
    return [...m[1].matchAll(/'([a-z0-9_]+)'/g)].map((x) => x[1]);
  };
  const parseString = (src: string, constName: string): string | null => {
    const m = src.match(new RegExp(`static readonly ${constName}\\s*=\\s*'([a-z0-9_]+)'`));
    return m ? m[1] : null;
  };

  for (const file of fs.readdirSync(servicesDir).filter((f) => f.endsWith('.provision.service.ts')).sort()) {
    const src = fs.readFileSync(path.join(servicesDir, file), 'utf8');
    const pairs: Array<{ table: string; cols: string[] }> = [];

    const mainTable = parseString(src, 'TABLE_NAME');
    const mainCols = parseArray(src, 'COLUMNS');
    if (mainTable && mainCols) pairs.push({ table: mainTable, cols: mainCols });

    const catTable = parseString(src, 'CATEGORY_TABLE');
    const catCols = parseArray(src, 'CATEGORY_COLUMNS');
    if (catTable && catCols) pairs.push({ table: catTable, cols: catCols });

    const profTable = parseString(src, 'PROFESSION_TABLE');
    const profCols = parseArray(src, 'PROFESSION_COLUMNS');
    if (profTable && profCols) pairs.push({ table: profTable, cols: profCols });

    for (const pair of pairs) {
      checkedCount++;
      const sqlPath = path.join(tablesDir, `${pair.table}.sql`);
      if (!fs.existsSync(sqlPath)) {
        errors.push(`[${file}] References table '${pair.table}' with no tables/${pair.table}.sql file`);
        continue;
      }
      const sqlCols = extractSqlTableColumns(fs.readFileSync(sqlPath, 'utf8'), pair.table);
      if (!sqlCols) {
        errors.push(`[${file}] Could not parse CREATE TABLE columns from tables/${pair.table}.sql`);
        continue;
      }
      const colSet = new Set(pair.cols);
      for (const c of pair.cols) {
        if (!sqlCols.has(c)) {
          errors.push(`[${file}] Lists unknown column '${pair.table}.${c}' not in tables/${pair.table}.sql`);
        }
      }
      for (const c of sqlCols) {
        if (!colSet.has(c)) {
          errors.push(`[${file}] Omits column '${pair.table}.${c}' defined in tables/${pair.table}.sql`);
        }
      }
    }
  }

  return { valid: errors.length === 0, errors, checkedCount };
}

/**
 * Static safety & hygiene checks enforced on every `db:check:static` / `prebuild`:
 * 1. No destructive DDL inside tables/*.sql (DROP TABLE/COLUMN/INDEX/TRIGGER, TRUNCATE, DELETE FROM).
 * 2. Every table SQL file has a matching doc file under backend/docs/database/tables/<table_name>.md.
 * 3. No inline CREATE TABLE / ALTER TABLE DDL inside runtime backend/src/ code.
 */
export function validateDatabaseRulesStatic(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const tablesDir = resolveTablesDir();
  const tableFiles = fs.readdirSync(tablesDir).filter((f) => f.endsWith('.sql')).sort();

  // 1. No destructive DDL in per-table SQL files
  const destructivePattern = /\b(DROP\s+TABLE|DROP\s+COLUMN|DROP\s+INDEX|DROP\s+TRIGGER|TRUNCATE|DELETE\s+FROM)\b/i;
  for (const file of tableFiles) {
    const sql = fs.readFileSync(path.join(tablesDir, file), 'utf8');
    const lines = sql.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (!trimmed || trimmed.startsWith('--')) continue;
      if (destructivePattern.test(trimmed)) {
        errors.push(`[tables/${file}:${i + 1}] Destructive DDL not allowed in table schema file: ${trimmed}`);
      }
    }
  }

  // 2. Doc file exists per table (skipped only if docs directory is absent in stripped prod builds)
  const docCandidateDirs = [
    path.join(__dirname, '../../docs/database/tables'),
    path.join(process.cwd(), 'docs/database/tables'),
    path.join(process.cwd(), 'backend/docs/database/tables'),
  ];
  const docsDir = docCandidateDirs.find((dir) => fs.existsSync(dir));
  if (docsDir) {
    for (const file of tableFiles) {
      const tableName = file.replace(/\.sql$/, '');
      const docPath = path.join(docsDir, `${tableName}.md`);
      if (!fs.existsSync(docPath)) {
        errors.push(`Missing table documentation file: docs/database/tables/${tableName}.md`);
      }
    }
  }

  // 3. No inline CREATE TABLE / ALTER TABLE DDL in runtime backend/src/ (outside database/, scripts/, seeds/)
  const srcCandidateDirs = [
    path.join(__dirname, '..'),
    path.join(__dirname, '../../src'),
    path.join(process.cwd(), 'src'),
    path.join(process.cwd(), 'backend/src'),
  ];
  const srcDir = srcCandidateDirs.find(
    (dir) => fs.existsSync(dir) && fs.existsSync(path.join(dir, 'server.ts'))
  );
  if (srcDir) {
    const excludedDirs = new Set(['database', 'scripts', 'seeds', 'node_modules', 'dist']);
    const inlineDdlPattern = /\b(CREATE\s+TABLE|ALTER\s+TABLE)\b/i;

    const scanDir = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) {
          if (dir === srcDir && excludedDirs.has(entry.name)) continue;
          scanDir(path.join(dir, entry.name));
          continue;
        }
        if (!entry.name.endsWith('.ts')) continue;
        const fullPath = path.join(dir, entry.name);
        const content = fs.readFileSync(fullPath, 'utf8');
        const lines = content.split('\n');
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i].trim();
          if (line.startsWith('//') || line.startsWith('*') || line.startsWith('/*')) continue;
          if (inlineDdlPattern.test(line)) {
            const relPath = path.relative(srcDir, fullPath);
            errors.push(`[src/${relPath}:${i + 1}] Inline DDL not allowed outside database/tables/: ${line}`);
          }
        }
      }
    };
    scanDir(srcDir);
  }

  return { valid: errors.length === 0, errors };
}

interface ColumnInfo {
  tableName: string;
  columnName: string;
  dataType: string;
  udtName: string;
}

async function fetchSchemaSnapshot(pool: Pool, tableNames: string[]): Promise<{
  existingTables: Set<string>;
  columns: Map<string, Map<string, ColumnInfo>>;
}> {
  if (tableNames.length === 0) {
    return { existingTables: new Set(), columns: new Map() };
  }

  const [tablesRes, colsRes] = await Promise.all([
    pool.query<{ table_name: string }>(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name = ANY($1::text[])`,
      [tableNames]
    ),
    pool.query<{
      table_name: string;
      column_name: string;
      data_type: string;
      udt_name: string;
    }>(
      `SELECT table_name, column_name, data_type, udt_name
       FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = ANY($1::text[])`,
      [tableNames]
    ),
  ]);

  const existingTables = new Set(tablesRes.rows.map((r) => r.table_name));
  const columns = new Map<string, Map<string, ColumnInfo>>();

  for (const row of colsRes.rows) {
    let tableCols = columns.get(row.table_name);
    if (!tableCols) {
      tableCols = new Map();
      columns.set(row.table_name, tableCols);
    }
    tableCols.set(row.column_name, {
      tableName: row.table_name,
      columnName: row.column_name,
      dataType: row.data_type,
      udtName: row.udt_name,
    });
  }

  return { existingTables, columns };
}

const formatType = (col: ColumnInfo): string =>
  col.dataType === 'ARRAY' ? col.udtName : col.dataType;

export interface ParityCheckResult {
  valid: boolean;
  issues: string[];
}

/**
 * Verifies all manifest tables for a target DB exist in `public`.
 */
export async function checkRequiredTablesExist(
  pool: Pool,
  dbType: 'master' | 'tenant',
  dbLabel: string
): Promise<ParityCheckResult> {
  const expected = getTableNamesForTarget(dbType);
  const { existingTables } = await fetchSchemaSnapshot(pool, expected);
  const issues: string[] = [];

  for (const table of expected) {
    if (!existingTables.has(table)) {
      issues.push(`[${dbLabel}] Missing table: '${table}'`);
    }
  }

  return { valid: issues.length === 0, issues };
}

/**
 * Compares all shared (`target: 'both'`) tables between Master DB and a Tenant DB
 * for missing tables, missing columns, and data-type mismatches.
 */
export async function checkMasterTenantParity(
  masterPool: Pool,
  tenantPool: Pool,
  tenantDbName: string
): Promise<ParityCheckResult> {
  const sharedTables = getSharedTableNames();
  const [masterSnap, tenantSnap] = await Promise.all([
    fetchSchemaSnapshot(masterPool, sharedTables),
    fetchSchemaSnapshot(tenantPool, sharedTables),
  ]);

  const issues: string[] = [];

  for (const table of sharedTables) {
    const inMaster = masterSnap.existingTables.has(table);
    const inTenant = tenantSnap.existingTables.has(table);

    if (!inMaster) {
      issues.push(`[master] Missing shared table: '${table}'`);
    }
    if (!inTenant) {
      issues.push(`[${tenantDbName}] Missing shared table: '${table}'`);
    }
    if (!inMaster || !inTenant) continue;

    const mCols = masterSnap.columns.get(table) || new Map<string, ColumnInfo>();
    const tCols = tenantSnap.columns.get(table) || new Map<string, ColumnInfo>();

    for (const [colName, mCol] of mCols.entries()) {
      const tCol = tCols.get(colName);
      if (!tCol) {
        issues.push(`[${tenantDbName}] ${table}.${colName} missing (master: ${formatType(mCol)})`);
        continue;
      }
      if (mCol.dataType !== tCol.dataType || mCol.udtName !== tCol.udtName) {
        issues.push(
          `Type mismatch on ${table}.${colName}: master=${formatType(mCol)}, ${tenantDbName}=${formatType(tCol)}`
        );
      }
    }

    for (const [colName, tCol] of tCols.entries()) {
      if (!mCols.has(colName)) {
        issues.push(`[master] ${table}.${colName} missing (${tenantDbName}: ${formatType(tCol)})`);
      }
    }
  }

  return { valid: issues.length === 0, issues };
}

/**
 * Throws a clear, actionable error if Master and Tenant shared schemas are out of sync.
 * Called before copying master data or voters during provisioning.
 */
export async function assertMasterTenantParity(
  masterPool: Pool,
  tenantPool: Pool,
  tenantDbName: string
): Promise<void> {
  const [masterTables, tenantTables, sharedParity] = await Promise.all([
    checkRequiredTablesExist(masterPool, 'master', 'master'),
    checkRequiredTablesExist(tenantPool, 'tenant', tenantDbName),
    checkMasterTenantParity(masterPool, tenantPool, tenantDbName),
  ]);

  const issues = [...masterTables.issues, ...tenantTables.issues, ...sharedParity.issues];
  if (issues.length > 0) {
    throw new Error(
      `Schema parity check failed before provisioning '${tenantDbName}'. Run 'npm run migrate' on Master and Tenant DBs.\n` +
      issues.map((i) => `  - ${i}`).join('\n')
    );
  }
}
