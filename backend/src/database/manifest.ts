import fs from 'fs';
import path from 'path';

export type SchemaTarget = 'master' | 'tenant' | 'both';

export interface TableManifestEntry {
  /** Table schema filename under backend/src/database/tables/ (must match <table_name>.sql). */
  file: string;
  /** Database(s) where this table lives. */
  target: SchemaTarget;
}

/**
 * Single source of truth for all database table schemas, ordered by foreign-key dependencies.
 * Every file under src/database/tables/ must be registered here exactly once.
 */
export const TABLE_MANIFEST: TableManifestEntry[] = [
  // Core geographic & lookup masters (shared)
  { file: 'states.sql', target: 'both' },
  { file: 'districts.sql', target: 'both' },
  { file: 'parliamentary_constituencies.sql', target: 'both' },
  { file: 'assembly_constituencies.sql', target: 'both' },
  { file: 'talukas.sql', target: 'both' },
  { file: 'villages.sql', target: 'both' },
  { file: 'wards.sql', target: 'both' },
  { file: 'booths.sql', target: 'both' },
  { file: 'religions.sql', target: 'both' },
  { file: 'castes.sql', target: 'both' },
  { file: 'parties.sql', target: 'both' },
  { file: 'profession_categories.sql', target: 'both' },
  { file: 'professions.sql', target: 'both' },
  { file: 'external_influencers.sql', target: 'both' },
  { file: 'voters.sql', target: 'both' },

  // Roles, platform admins, tenants, and tenant users
  { file: 'tenant_roles.sql', target: 'master' },
  { file: 'tenant_user_roles.sql', target: 'both' },
  { file: 'admin_users.sql', target: 'master' },
  { file: 'tenants.sql', target: 'master' },
  { file: 'tenant_users.sql', target: 'tenant' },
  { file: 'user_booth_assignments.sql', target: 'tenant' },
  { file: 'user_synced_contacts.sql', target: 'both' },

  // Settings & messaging
  { file: 'campaign_settings.sql', target: 'both' },
  { file: 'whatsapp_templates.sql', target: 'both' },

  // Elections & polling turnout
  { file: 'elections.sql', target: 'both' },
  { file: 'tenant_elections.sql', target: 'master' },
  { file: 'voter_election_statuses.sql', target: 'tenant' },
  { file: 'election_booth_turnout.sql', target: 'tenant' },

  // Sync queues, rollups & volunteer telemetry
  { file: 'tenant_sync_outbox.sql', target: 'tenant' },
  { file: 'master_voter_sync_queue.sql', target: 'master' },
  { file: 'tenant_dashboard_stats.sql', target: 'both' },
  { file: 'volunteer_activity_logs.sql', target: 'tenant' },
  { file: 'volunteer_field_updates.sql', target: 'tenant' },

  // Platform-only utilities & audits
  { file: 'otp_verifications.sql', target: 'master' },
  { file: 'app_versions.sql', target: 'master' },
  { file: 'audit_logs.sql', target: 'master' },
  { file: 'bulk_upload_demos.sql', target: 'master' },
];

export const getTableEntriesForTarget = (dbType: 'master' | 'tenant'): TableManifestEntry[] =>
  TABLE_MANIFEST.filter((entry) => entry.target === 'both' || entry.target === dbType);

export const getTableNamesForTarget = (dbType: 'master' | 'tenant'): string[] =>
  getTableEntriesForTarget(dbType).map((entry) => entry.file.replace(/\.sql$/, ''));

export const getSharedTableNames = (): string[] =>
  TABLE_MANIFEST.filter((entry) => entry.target === 'both').map((entry) => entry.file.replace(/\.sql$/, ''));

/**
 * Resolves the database/tables directory across tsx dev mode, compiled dist/, and repo-root cwd.
 */
export const resolveTablesDir = (): string => {
  const candidateDirs = [
    path.join(__dirname, 'tables'),
    path.join(__dirname, '../../src/database/tables'),
    path.join(process.cwd(), 'src/database/tables'),
    path.join(process.cwd(), 'dist/database/tables'),
    path.join(process.cwd(), 'backend/src/database/tables'),
    path.join(process.cwd(), 'backend/dist/database/tables'),
  ];

  const found = candidateDirs.find(
    (dir) => fs.existsSync(dir) && fs.readdirSync(dir).some((file) => file.endsWith('.sql'))
  );

  if (!found) {
    throw new Error(
      `Database tables directory not found. Checked:\n${candidateDirs.map((d) => `  - ${d}`).join('\n')}`
    );
  }

  return found;
};
