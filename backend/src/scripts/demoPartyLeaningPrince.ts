import { TenantPoolManager } from '../services/pool/tenantPoolManager';
import { closeDbPool } from '../queries/dbPool';
import { logger } from '../utils/logger';

const TARGET_TENANT_DB = 'ranniti_tenant_prince_2873';
const BOOTH_BATCH_SIZE = 50;

/**
 * Reversible Demo Party-Leaning Seeder for `ranniti_tenant_prince_2873`.
 * Updates voters in fast booth batches to avoid statement_timeout.
 *
 * Usage:
 *   Seed demo party leanings:   npx tsx src/scripts/demoPartyLeaningPrince.ts
 *   Remove demo party leanings: npx tsx src/scripts/demoPartyLeaningPrince.ts --reset
 */
async function main() {
  const isReset = process.argv.includes('--reset');

  try {
    const boothsRes = await TenantPoolManager.query(
      TARGET_TENANT_DB,
      `SELECT DISTINCT booth_id FROM voters WHERE booth_id IS NOT NULL`
    );
    const boothIds: string[] = boothsRes.rows.map((r: any) => r.booth_id);

    if (isReset) {
      logger.info(`🧹 Resetting demo party leaning data in '${TARGET_TENANT_DB}' (${boothIds.length} booths)...`);
      let cleared = 0;
      for (let i = 0; i < boothIds.length; i += BOOTH_BATCH_SIZE) {
        const batch = boothIds.slice(i, i + BOOTH_BATCH_SIZE);
        const res = await TenantPoolManager.query(
          TARGET_TENANT_DB,
          `UPDATE voters SET party_id = NULL WHERE party_id IS NOT NULL AND booth_id = ANY($1::uuid[])`,
          [batch]
        );
        cleared += res.rowCount || 0;
      }
      const noBoothRes = await TenantPoolManager.query(
        TARGET_TENANT_DB,
        `UPDATE voters SET party_id = NULL WHERE party_id IS NOT NULL AND booth_id IS NULL`
      );
      cleared += noBoothRes.rowCount || 0;
      logger.info(`✅ Cleared party_id on ${cleared} voters.`);
      return;
    }

    logger.info(`🚀 Seeding reversible party leaning demo data into '${TARGET_TENANT_DB}' (${boothIds.length} booths)...`);

    const partiesRes = await TenantPoolManager.query(
      TARGET_TENANT_DB,
      `SELECT id, name, abbreviation FROM parties ORDER BY name ASC`
    );
    const parties: Array<{ id: string; name: string; abbreviation: string }> = partiesRes.rows;

    if (parties.length === 0) {
      throw new Error(`No parties found in '${TARGET_TENANT_DB}'`);
    }

    const findPartyId = (abbrs: string[], fallbackIndex: number) => {
      const found = parties.find((p) =>
        abbrs.some((a) => (p.abbreviation || '').toLowerCase() === a.toLowerCase())
      );
      return found?.id || parties[fallbackIndex % parties.length].id;
    };

    const p1 = findPartyId(['BJP'], 0);
    const p2 = findPartyId(['INC'], 1);
    const p3 = findPartyId(['AAP'], 2);
    const p4 = findPartyId(['BSP'], 3);
    const p5 = findPartyId(['IND'], 4);
    const p6 = findPartyId(['SP', 'SHS', 'NCP'], 5);

    let totalUpdated = 0;
    for (let i = 0; i < boothIds.length; i += BOOTH_BATCH_SIZE) {
      const batch = boothIds.slice(i, i + BOOTH_BATCH_SIZE);
      const res = await TenantPoolManager.query(
        TARGET_TENANT_DB,
        `UPDATE voters
         SET party_id = CASE
           WHEN (abs(hashtext(id::text)) % 100) < 28 THEN $1::uuid
           WHEN (abs(hashtext(id::text)) % 100) < 46 THEN $2::uuid
           WHEN (abs(hashtext(id::text)) % 100) < 55 THEN $3::uuid
           WHEN (abs(hashtext(id::text)) % 100) < 60 THEN $4::uuid
           WHEN (abs(hashtext(id::text)) % 100) < 65 THEN $5::uuid
           WHEN (abs(hashtext(id::text)) % 100) < 68 THEN $6::uuid
           ELSE NULL
         END
         WHERE is_dead IS NOT TRUE AND booth_id = ANY($7::uuid[])`,
        [p1, p2, p3, p4, p5, p6, batch]
      );
      totalUpdated += res.rowCount || 0;
      logger.info(`   Batch ${Math.floor(i / BOOTH_BATCH_SIZE) + 1}/${Math.ceil(boothIds.length / BOOTH_BATCH_SIZE)} — ${totalUpdated} voters processed`);
    }

    const summaryRes = await TenantPoolManager.query(
      TARGET_TENANT_DB,
      `SELECT COALESCE(p.abbreviation, 'Undecided') AS party, COUNT(*)::int AS voters
       FROM voters v
       LEFT JOIN parties p ON p.id = v.party_id
       WHERE v.is_dead IS NOT TRUE
       GROUP BY COALESCE(p.abbreviation, 'Undecided')
       ORDER BY voters DESC`
    );

    logger.info(`✅ Updated ${totalUpdated} voters in '${TARGET_TENANT_DB}'. Breakdown:`);
    console.table(summaryRes.rows);
  } finally {
    await closeDbPool();
  }
}

main().catch((err) => {
  logger.error('Failed to run demoPartyLeaningPrince:', err);
  process.exit(1);
});
