import fs from 'fs';
import path from 'path';
import { logger } from '../utils/logger';
import { dbPool, closeDbPool } from '../queries/dbPool';

const migrationFiles = [
  'create_master_tables.sql',
  'create_roles_and_permissions_tables.sql',
  'create_admin_users_table.sql',
  'create_tenants_table.sql',
  'create_campaign_settings_tables.sql',
  'create_voters_table.sql',
  'alter_voter_name_columns_to_text.sql',
  'create_otp_verifications_table.sql',
  'create_app_versions_table.sql',
  'create_audit_logs_table.sql',
  'create_bulk_upload_demos_table.sql',
  'create_tenant_dashboard_stats_table.sql',
  'create_user_synced_contacts_table.sql',
  'remove_push_triggers_column.sql',
  'remove_voter_type_column.sql',
  'add_color_to_parties.sql',
  'create_elections_table.sql',
  'create_tenant_elections_table.sql',
  'create_case_insensitive_unique_indexes_for_masters.sql',
  'create_profession_master_tables.sql',
  'create_master_voter_sync_queue_table.sql',
  'standardize_gariyadhar_labels.sql',
  'remove_pincode_village_entry.sql',
  'add_booth_number_to_voters.sql',
  'add_survey_field_points_to_campaign_settings.sql',
  'add_ac_social_influencer_flag.sql',
  'use_single_social_influencer_scope.sql',
  'drop_target_and_snapshot_from_elections.sql',
  'add_tags_to_voters.sql',
  'add_migrated_to_to_voters.sql',
  'create_external_influencers_table.sql',
  'add_influencer_performance_indexes.sql',
  'add_gender_counts_to_booths.sql',
];

export async function runMasterMigrations(): Promise<void> {
  logger.info('🚀 Executing Master Database Migrations...');
  const candidateDirs = [
    path.join(__dirname, '../database/migrations'),
    path.join(__dirname, '../../src/database/migrations'),
    path.join(process.cwd(), 'src/database/migrations'),
    path.join(process.cwd(), 'dist/database/migrations'),
    path.join(process.cwd(), 'backend/src/database/migrations'),
    path.join(process.cwd(), 'backend/dist/database/migrations'),
  ];
  const migrationsDir =
    candidateDirs.find((dir) => fs.existsSync(dir) && fs.readdirSync(dir).some((f) => f.endsWith('.sql'))) ||
    candidateDirs[0];

  const client = await dbPool.connect();
  try {
    // Allow long-running backfill migrations (e.g. booth gender counts) on large Master DBs
    await client.query('SET statement_timeout = 300000');
    for (const fileName of migrationFiles) {
      const filePath = path.join(migrationsDir, fileName);
      if (fs.existsSync(filePath)) {
        const sql = fs.readFileSync(filePath, 'utf8');
        await client.query(sql);
        logger.info(`✅ Executed migration '${fileName}' on Master DB`);
      } else {
        logger.warn(`⚠️ Migration file not found: ${fileName}`);
      }
    }
  } finally {
    await client.query('RESET statement_timeout').catch(() => {});
    client.release();
  }

  logger.info('🎉 All Master Database Migrations applied successfully.');
}

if (require.main === module) {
  runMasterMigrations()
    .then(() => closeDbPool())
    .then(() => process.exit(0))
    .catch(async (err) => {
      logger.error('❌ Master Database Migration Failed:', err);
      await closeDbPool();
      process.exit(1);
    });
}
