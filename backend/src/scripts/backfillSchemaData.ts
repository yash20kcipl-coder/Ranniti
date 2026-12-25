import { Pool } from 'pg';
import { logger } from '../utils/logger';
import { getTenantDbPool } from '../utils/tenantDbProvisioner';
import { closeDbPool, dbPool, query as mainQuery } from '../queries/dbPool';

/**
 * One-time / on-demand data backfill script kept separate from table DDL files
 * so normal schema updates never re-scan large voters tables unnecessarily.
 */
async function backfillDatabase(pool: Pool, dbLabel: string): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('SET statement_timeout = 300000');

    // 1. Backfill voters.booth_number where missing or out of sync with booths
    const boothNumRes = await client.query(`
      UPDATE voters v
      SET booth_number = b.booth_number
      FROM booths b
      WHERE v.booth_id = b.id
        AND v.booth_number IS DISTINCT FROM b.booth_number
    `);
    logger.info(`[Backfill:${dbLabel}] Synced voters.booth_number (${boothNumRes.rowCount || 0} row(s))`);

    // 2. Backfill voters.social_influencer_scope from legacy boolean flags when NULL
    const scopeRes = await client.query(`
      DO $$
      BEGIN
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'voters' AND column_name = 'is_ac_social_influencer') THEN
          UPDATE voters SET social_influencer_scope = 'ac' WHERE is_ac_social_influencer = TRUE AND social_influencer_scope IS NULL;
        END IF;
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'voters' AND column_name = 'is_social_influencer') THEN
          UPDATE voters SET social_influencer_scope = 'booth' WHERE is_social_influencer = TRUE AND social_influencer_scope IS NULL;
        END IF;
      END $$;
    `);
    logger.info(`[Backfill:${dbLabel}] Verified voters.social_influencer_scope (${scopeRes.rowCount ?? 0})`);

    // 3. Backfill pre-aggregated booth gender counts & total_voters
    const boothCountRes = await client.query(`
      UPDATE booths b
      SET total_voters = COALESCE(sub.total_voters, 0),
          male_count = COALESCE(sub.male_count, 0),
          female_count = COALESCE(sub.female_count, 0),
          other_count = COALESCE(sub.other_count, 0),
          updated_at = NOW()
      FROM (
        SELECT
          b2.id AS booth_id,
          COUNT(v.id)::int AS total_voters,
          COUNT(*) FILTER (WHERE LOWER(v.gender) IN ('male', 'm'))::int AS male_count,
          COUNT(*) FILTER (WHERE LOWER(v.gender) IN ('female', 'f'))::int AS female_count,
          COUNT(*) FILTER (WHERE v.gender IS NOT NULL AND LOWER(v.gender) NOT IN ('male', 'm', 'female', 'f'))::int AS other_count
        FROM booths b2
        LEFT JOIN voters v ON v.booth_id = b2.id
        GROUP BY b2.id
      ) sub
      WHERE b.id = sub.booth_id
        AND (
          b.total_voters IS DISTINCT FROM sub.total_voters
          OR b.male_count IS DISTINCT FROM sub.male_count
          OR b.female_count IS DISTINCT FROM sub.female_count
          OR b.other_count IS DISTINCT FROM sub.other_count
        )
    `);
    logger.info(`[Backfill:${dbLabel}] Updated booth counts (${boothCountRes.rowCount || 0} booth(s))`);
  } finally {
    await client.query('RESET statement_timeout').catch(() => { });
    client.release();
  }
}

async function main(): Promise<void> {
  try {
    await backfillDatabase(dbPool, 'master');

    const tenantsExist = await mainQuery<{ exists: boolean }>(
      `SELECT to_regclass('public.tenants') IS NOT NULL AS exists`
    );
    if (tenantsExist.rows[0]?.exists) {
      const tenantsRes = await mainQuery<{ tenant_db_name: string }>(
        `SELECT tenant_db_name FROM tenants WHERE tenant_db_name IS NOT NULL ORDER BY tenant_db_name ASC`
      );
      for (const row of tenantsRes.rows) {
        const tenantPool = getTenantDbPool(row.tenant_db_name);
        try {
          await backfillDatabase(tenantPool, row.tenant_db_name);
        } finally {
          await tenantPool.end().catch(() => { });
        }
      }
    }
    logger.info('🎉 Schema data backfill complete.');
  } finally {
    await closeDbPool();
  }
}

main().catch(async (err) => {
  logger.error('❌ Schema data backfill failed:', err);
  await closeDbPool();
  process.exit(1);
});
