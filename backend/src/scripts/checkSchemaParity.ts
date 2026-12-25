import {
  checkMasterTenantParity,
  checkRequiredTablesExist,
  validateDatabaseRulesStatic,
  validateProvisionServiceColumns,
  validateTableManifest,
} from '../database/parityCheck';
import { logger } from '../utils/logger';
import { getTenantDbPool } from '../utils/tenantDbProvisioner';
import { closeDbPool, dbPool, query as mainQuery } from '../queries/dbPool';

async function main(): Promise<void> {
  const staticOnly = process.argv.includes('--static-only');
  let hasErrors = false;

  // 1. Static manifest <-> disk check (always runs, no DB required)
  const manifestResult = validateTableManifest();
  if (!manifestResult.valid) {
    hasErrors = true;
    logger.error('❌ Table manifest validation failed:');
    for (const err of manifestResult.errors) {
      logger.error(`   - ${err}`);
    }
  } else {
    logger.info(`✅ Table manifest valid (${manifestResult.fileCount} table SQL files synced).`);
  }

  // 1b. Static provision service COLUMNS <-> table SQL check
  const provisionColsResult = validateProvisionServiceColumns();
  if (!provisionColsResult.valid) {
    hasErrors = true;
    logger.error('❌ Provision service COLUMNS validation failed:');
    for (const err of provisionColsResult.errors) {
      logger.error(`   - ${err}`);
    }
  } else if (provisionColsResult.checkedCount > 0) {
    logger.info(`✅ Provision service COLUMNS valid (${provisionColsResult.checkedCount} table sync definitions matched).`);
  }

  // 1c. Static DB safety & hygiene rules (no destructive DDL, doc files present, no inline runtime DDL)
  const rulesResult = validateDatabaseRulesStatic();
  if (!rulesResult.valid) {
    hasErrors = true;
    logger.error('❌ Static database rule validation failed:');
    for (const err of rulesResult.errors) {
      logger.error(`   - ${err}`);
    }
  } else {
    logger.info('✅ Static database rules valid (no destructive DDL, docs present, no inline runtime DDL).');
  }

  if (staticOnly) {
    if (hasErrors) process.exitCode = 1;
    return;
  }

  // 2. Live Master DB required tables check
  try {
    const masterCheck = await checkRequiredTablesExist(dbPool, 'master', 'master');
    if (!masterCheck.valid) {
      hasErrors = true;
      logger.error('❌ Master DB table check failed:');
      for (const issue of masterCheck.issues) {
        logger.error(`   - ${issue}`);
      }
    } else {
      logger.info('✅ Master DB has all required manifest tables.');
    }

    // 3. Live Tenant DB required tables + Master-vs-Tenant shared column/type parity check
    const tenantsExist = await mainQuery<{ exists: boolean }>(
      `SELECT to_regclass('public.tenants') IS NOT NULL AS exists`
    );

    if (tenantsExist.rows[0]?.exists) {
      const tenantsRes = await mainQuery<{ tenant_db_name: string }>(
        `SELECT tenant_db_name FROM tenants WHERE tenant_db_name IS NOT NULL ORDER BY tenant_db_name ASC`
      );

      for (const row of tenantsRes.rows) {
        const tenantDbName = row.tenant_db_name;
        const tenantPool = getTenantDbPool(tenantDbName);
        try {
          const [tCheck, parityCheck] = await Promise.all([
            checkRequiredTablesExist(tenantPool, 'tenant', tenantDbName),
            checkMasterTenantParity(dbPool, tenantPool, tenantDbName),
          ]);
          const issues = [...tCheck.issues, ...parityCheck.issues];
          if (issues.length > 0) {
            hasErrors = true;
            logger.error(`❌ Schema parity issues for '${tenantDbName}':`);
            for (const issue of issues) {
              logger.error(`   - ${issue}`);
            }
          } else {
            logger.info(`✅ Tenant '${tenantDbName}' matches Master shared schema.`);
          }
        } catch (err: any) {
          hasErrors = true;
          logger.error(`❌ Could not verify tenant '${tenantDbName}': ${err.message}`);
        } finally {
          await tenantPool.end().catch(() => { });
        }
      }
    }
  } finally {
    await closeDbPool();
  }

  if (hasErrors) {
    process.exitCode = 1;
  } else {
    logger.info('🎉 Schema parity check passed.');
  }
}

main().catch(async (err) => {
  logger.error('❌ Schema parity check crashed:', err);
  await closeDbPool();
  process.exit(1);
});
