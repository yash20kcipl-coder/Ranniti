import { TenantDbProvisioner } from '../utils/tenantDbProvisioner';
import { closeDbPool } from '../queries/dbPool';
import { closeRedis } from '../config/redis';
import { TenantPoolManager } from '../services/pool/tenantPoolManager';
import { logger } from '../utils/logger';

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  logger.info(dryRun ? '🔎 [DRY RUN] Checking tenant database schemas...' : '🚀 Starting tenant database migration runner...');
  try {
    await TenantDbProvisioner.runMigrationsOnAllTenants({ dryRun });
    logger.info(dryRun ? '✅ [DRY RUN] Tenant database check complete (no changes made).' : '✅ Tenant database migrations completed successfully.');
  } catch (err) {
    logger.error('❌ Migration runner failed:', err);
    process.exitCode = 1;
  } finally {
    await TenantPoolManager.closeAll();
    await closeDbPool();
    await closeRedis();
  }
}

main();
