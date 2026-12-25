import { logger } from '../utils/logger';
import { dbPool, closeDbPool } from '../queries/dbPool';
import { applySchemaForTarget } from '../database/runner';

  export async function runMasterMigrations(options: { dryRun?: boolean } = {}): Promise<void> {
    const { dryRun = false } = options;
    logger.info(dryRun ? '🔎 [DRY RUN] Checking Master Database Table Schemas...' : '🚀 Executing Master Database Table Schemas...');
    await applySchemaForTarget(dbPool, 'master', 'master', { dryRun });
    logger.info(dryRun ? '✅ [DRY RUN] Master Database check complete (no changes made).' : '🎉 Master Database table schemas are up to date.');
  }

  if (require.main === module) {
    const dryRun = process.argv.includes('--dry-run');
    runMasterMigrations({ dryRun })
      .then(() => closeDbPool())
      .then(() => process.exit(0))
      .catch(async (err) => {
        logger.error('❌ Master Database Migration Failed:', err);
        await closeDbPool();
        process.exit(1);
      });
  }
