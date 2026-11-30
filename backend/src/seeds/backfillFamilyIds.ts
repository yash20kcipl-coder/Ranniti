import { logger } from '../utils/logger';
import { dbPool, query, closeDbPool } from '../queries/dbPool';
import { TenantPoolManager } from '../services/pool/tenantPoolManager';
import { FamilyMappingService } from '../services/tenant/familyMapping.service';

async function getTargetClient(tenantDbName: string | null) {
  if (tenantDbName) {
    return TenantPoolManager.getPool(tenantDbName).connect();
  }
  return dbPool.connect();
}

/**
 * Backfill missing family_id values and auto-map unmapped booths for a single database
 * (Master DB when tenantDbName is null, or a specific Tenant DB).
 */
export async function backfillDatabaseFamilies(tenantDbName: string | null): Promise<number> {
  const dbLabel = tenantDbName || 'Master DB';
  logger.info(`[Backfill:${dbLabel}] Starting Family ID backfill & booth auto-mapping...`);

  const client = await getTargetClient(tenantDbName);
  let unmappedBoothIds: string[] = [];

  try {
    await client.query('SET statement_timeout = 300000');

    // 1. Bulk-assign missing family_id to any family heads / influencers that don't have one yet
    const headUpdateRes = await client.query(`
      UPDATE voters v
      SET family_id = 'FAM-B' || LPAD(COALESCE(b.booth_number::text, '000'), 3, '0')
                    || '-H' || COALESCE(NULLIF(REGEXP_REPLACE(UPPER(COALESCE(v.house_no, '')), '^(H\\.?NO\\.?|HOUSE\\s*NO\\.?|FLAT\\s*NO\\.?|PLOT\\s*NO\\.?|H\\.?\\s*N\\.?)\\s*|[^A-Z0-9]', '', 'g'), ''), 'NA')
                    || '-' || (100 + FLOOR(RANDOM() * 900))::int,
          is_family_influencer = TRUE,
          updated_at = NOW()
      FROM booths b
      WHERE v.booth_id = b.id
        AND v.family_id IS NULL
        AND (v.is_family_influencer = TRUE OR EXISTS (SELECT 1 FROM voters child WHERE child.family_influencer_id = v.id))
    `);
    logger.info(`[Backfill:${dbLabel}] Assigned family_id to ${headUpdateRes.rowCount || 0} unlabelled family head(s).`);

    // 2. Single-query bulk propagation of family_id from heads to all linked child voters
    const childUpdateRes = await client.query(`
      UPDATE voters child
      SET family_id = head.family_id,
          updated_at = NOW()
      FROM voters head
      WHERE child.family_influencer_id = head.id
        AND child.family_id IS NULL
        AND head.family_id IS NOT NULL
    `);
    logger.info(`[Backfill:${dbLabel}] Propagated family_id to ${childUpdateRes.rowCount || 0} linked family member(s).`);

    // 3. Only auto-map booths that still have unmapped living voters
    const boothsRes = await client.query(`
      SELECT DISTINCT booth_id
      FROM voters
      WHERE booth_id IS NOT NULL
        AND family_id IS NULL
        AND (is_dead IS NOT TRUE)
    `);
    unmappedBoothIds = (boothsRes.rows || []).map((r: any) => r.booth_id).filter(Boolean);
  } finally {
    await client.query('RESET statement_timeout').catch(() => {});
    client.release();
  }

  logger.info(`[Backfill:${dbLabel}] Auto-mapping families across ${unmappedBoothIds.length} booth(s) with unmapped voters...`);
  let totalMapped = 0;

  for (let i = 0; i < unmappedBoothIds.length; i++) {
    const boothId = unmappedBoothIds[i];
    try {
      const res = await FamilyMappingService.autoMapBoothFamilies(tenantDbName, { boothId });
      totalMapped += res.votersMapped;
    } catch (err: any) {
      logger.warn(`[Backfill:${dbLabel}] Error mapping booth ${boothId}: ${err.message}`);
    }

    if ((i + 1) % 25 === 0 || i + 1 === unmappedBoothIds.length) {
      logger.info(`[Backfill:${dbLabel}] Progress: ${i + 1}/${unmappedBoothIds.length} booths processed (${totalMapped} voters mapped).`);
    }
  }

  logger.info(`[Backfill:${dbLabel}] Completed! Auto-mapped ${totalMapped} voters across ${unmappedBoothIds.length} booth(s).`);
  return totalMapped;
}

export async function runFamilyIdBackfill() {
  logger.info('[Backfill] Starting Family ID backfill across Master DB and all active Tenant DBs...');

  try {
    await backfillDatabaseFamilies(null);

    // Also backfill every active provisioned Tenant DB so tenant data stays in parity with Master DB
    const tenantsRes = await query(
      `SELECT tenant_db_name AS "dbName" FROM tenants WHERE status IN ('ready', 'active') AND tenant_db_name IS NOT NULL`
    );
    const tenantDbs: string[] = (tenantsRes.rows || []).map((r: any) => r.dbName).filter(Boolean);
    logger.info(`[Backfill] Found ${tenantDbs.length} active tenant database(s) to backfill.`);

    for (const dbName of tenantDbs) {
      try {
        await backfillDatabaseFamilies(dbName);
      } catch (tenantErr: any) {
        logger.error(`[Backfill] Failed to backfill tenant DB '${dbName}': ${tenantErr.message}`);
      }
    }
  } catch (err: any) {
    logger.error(`[Backfill] Error during family ID backfill: ${err.message}`);
  }
}

if (require.main === module) {
  runFamilyIdBackfill()
    .then(async () => {
      await TenantPoolManager.closeAllPools();
      await closeDbPool();
    })
    .catch(async (err) => {
      console.error(err);
      await TenantPoolManager.closeAllPools().catch(() => {});
      await closeDbPool();
    });
}
