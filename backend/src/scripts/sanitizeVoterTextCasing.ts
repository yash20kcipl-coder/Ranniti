import { query as masterQuery, closeDbPool } from '../queries/dbPool';
import { getTenantDbPool } from '../utils/tenantDbProvisioner';
import { logger } from '../utils/logger';
import {
  formatTitleCase,
  formatPersonName,
  formatAddressCase,
  normalizeVoterStatus,
} from '../utils/textUtils';

const IS_DRY_RUN = process.argv.includes('--dry-run');
const BATCH_SIZE = 5000;

async function sanitizeMasterTables(
  queryFn: (sql: string, params?: any[]) => Promise<any>,
  dbLabel: string
) {
  logger.info(`[Sanitize:${dbLabel}] Checking master lookup tables...`);

  const tables = [
    { table: 'states', col: 'name' },
    { table: 'districts', col: 'name' },
    { table: 'parliamentary_constituencies', col: 'name' },
    { table: 'assembly_constituencies', col: 'name' },
    { table: 'talukas', col: 'name' },
    { table: 'villages', col: 'name' },
    { table: 'wards', col: 'name' },
    { table: 'booths', col: 'name' },
    { table: 'booths', col: 'location_building' },
    { table: 'religions', col: 'name' },
    { table: 'castes', col: 'name' },
    { table: 'parties', col: 'name' },
    { table: 'parties', col: 'alliance' },
    { table: 'profession_categories', col: 'name' },
    { table: 'professions', col: 'name' },
  ];

  for (const { table, col } of tables) {
    try {
      const res = await queryFn(
        `SELECT id, ${col} AS val FROM ${table} WHERE ${col} IS NOT NULL AND TRIM(${col}) != ''`
      );
      let updated = 0;
      for (const row of res.rows) {
        const formatted = formatTitleCase(row.val);
        if (formatted && formatted !== row.val) {
          updated++;
          if (!IS_DRY_RUN) {
            await queryFn(`UPDATE ${table} SET ${col} = $2, updated_at = NOW() WHERE id = $1`, [
              row.id,
              formatted,
            ]);
          }
        }
      }
      if (updated > 0) {
        logger.info(
          `[Sanitize:${dbLabel}] ${IS_DRY_RUN ? '[DRY-RUN] Would update' : 'Updated'} ${updated} rows in ${table}.${col}`
        );
      }
    } catch (err: any) {
      logger.debug(`[Sanitize:${dbLabel}] Skipped ${table}.${col}: ${err.message}`);
    }
  }
}

async function sanitizeVoters(
  queryFn: (sql: string, params?: any[]) => Promise<any>,
  dbLabel: string
) {
  logger.info(`[Sanitize:${dbLabel}] Scanning voters for casing/whitespace issues...`);

  await queryFn(`SET statement_timeout = '600000'`);

  let lastId = '00000000-0000-0000-0000-000000000000';
  let scanned = 0;
  let totalUpdated = 0;
  let batchIndex = 1;

  while (true) {
    const res = await queryFn(
      `SELECT
         id, epic_no, eng_first_name, eng_middle_name, eng_surname,
         guardian_name, house_no, full_address, voter_address,
         taluka, village, status
       FROM voters
       WHERE id > $1
       ORDER BY id ASC
       LIMIT ${BATCH_SIZE}`,
      [lastId]
    );

    if (res.rows.length === 0) break;
    scanned += res.rows.length;
    lastId = res.rows[res.rows.length - 1].id;

    const ids: string[] = [];
    const epicNos: string[] = [];
    const firstNames: (string | null)[] = [];
    const middleNames: (string | null)[] = [];
    const surnames: (string | null)[] = [];
    const guardianNames: (string | null)[] = [];
    const houseNos: (string | null)[] = [];
    const fullAddresses: (string | null)[] = [];
    const voterAddresses: (string | null)[] = [];
    const talukas: (string | null)[] = [];
    const villages: (string | null)[] = [];
    const statuses: string[] = [];

    for (const r of res.rows) {
      const nextEpic = r.epic_no ? String(r.epic_no).trim().toUpperCase() : r.epic_no;
      const nextFirst = r.eng_first_name ? formatPersonName(r.eng_first_name) || null : null;
      const nextMiddle = r.eng_middle_name ? formatPersonName(r.eng_middle_name) || null : null;
      const nextSurname = r.eng_surname ? formatPersonName(r.eng_surname) || null : null;
      const nextGuardian = r.guardian_name ? formatPersonName(r.guardian_name) || null : null;
      const nextHouse = r.house_no ? formatAddressCase(r.house_no) || null : null;
      const nextFullAddr = r.full_address ? formatAddressCase(r.full_address) || null : null;
      const nextVoterAddr = r.voter_address ? formatAddressCase(r.voter_address) || null : null;
      const nextTaluka = r.taluka ? formatTitleCase(r.taluka) || null : null;
      const nextVillage = r.village ? formatTitleCase(r.village) || null : null;
      const nextStatus = normalizeVoterStatus(r.status);

      const changed =
        nextEpic !== r.epic_no ||
        nextFirst !== r.eng_first_name ||
        nextMiddle !== r.eng_middle_name ||
        nextSurname !== r.eng_surname ||
        nextGuardian !== r.guardian_name ||
        nextHouse !== r.house_no ||
        nextFullAddr !== r.full_address ||
        nextVoterAddr !== r.voter_address ||
        nextTaluka !== r.taluka ||
        nextVillage !== r.village ||
        nextStatus !== r.status;

      if (changed) {
        ids.push(r.id);
        epicNos.push(nextEpic);
        firstNames.push(nextFirst);
        middleNames.push(nextMiddle);
        surnames.push(nextSurname);
        guardianNames.push(nextGuardian);
        houseNos.push(nextHouse);
        fullAddresses.push(nextFullAddr);
        voterAddresses.push(nextVoterAddr);
        talukas.push(nextTaluka);
        villages.push(nextVillage);
        statuses.push(nextStatus);
      }
    }

    if (ids.length > 0) {
      totalUpdated += ids.length;
      if (!IS_DRY_RUN) {
        await queryFn(
          `UPDATE voters v
           SET epic_no = u.epic_no,
               eng_first_name = u.eng_first_name,
               eng_middle_name = u.eng_middle_name,
               eng_surname = u.eng_surname,
               guardian_name = u.guardian_name,
               house_no = u.house_no,
               full_address = u.full_address,
               voter_address = u.voter_address,
               taluka = u.taluka,
               village = u.village,
               status = u.status,
               updated_at = NOW()
           FROM UNNEST(
             $1::uuid[], $2::varchar[], $3::text[], $4::text[], $5::text[],
             $6::text[], $7::varchar[], $8::text[], $9::text[], $10::text[],
             $11::text[], $12::varchar[]
           ) AS u(
             id, epic_no, eng_first_name, eng_middle_name, eng_surname,
             guardian_name, house_no, full_address, voter_address, taluka,
             village, status
           )
           WHERE v.id = u.id`,
          [
            ids,
            epicNos,
            firstNames,
            middleNames,
            surnames,
            guardianNames,
            houseNos,
            fullAddresses,
            voterAddresses,
            talukas,
            villages,
            statuses,
          ]
        );
      }
    }

    if (batchIndex % 20 === 0 || res.rows.length < BATCH_SIZE) {
      logger.info(
        `[Sanitize:${dbLabel}] Scanned ${scanned.toLocaleString()} voters | ${IS_DRY_RUN ? 'Would update' : 'Updated'}: ${totalUpdated.toLocaleString()}`
      );
    }
    batchIndex++;
  }

  logger.info(
    `[Sanitize:${dbLabel}] Voter sanitization complete! Scanned: ${scanned.toLocaleString()}, ${IS_DRY_RUN ? 'Would update' : 'Updated'}: ${totalUpdated.toLocaleString()}`
  );
}

async function run() {
  const startTime = Date.now();
  logger.info('===============================================================');
  logger.info(`🚀 STARTING DATABASE TEXT CASING SANITIZATION ${IS_DRY_RUN ? '(DRY RUN)' : ''}`);
  logger.info('===============================================================');

  try {
    // 1. Sanitize Master DB
    await sanitizeMasterTables(masterQuery, 'MASTER_DB');
    await sanitizeVoters(masterQuery, 'MASTER_DB');

    // 2. Sanitize Tenant DBs
    const tenantsRes = await masterQuery(
      `SELECT id, name, tenant_db_name FROM tenants WHERE status = 'active'`
    );

    for (const tenant of tenantsRes.rows) {
      const tenantDbName = tenant.tenant_db_name;
      if (!tenantDbName) continue;

      logger.info(`---------------------------------------------------------------`);
      logger.info(`Processing Tenant DB: ${tenant.name} (${tenantDbName})`);
      logger.info(`---------------------------------------------------------------`);

      const tenantPool = getTenantDbPool(tenantDbName);
      try {
        await sanitizeMasterTables(
          (sql, params) => tenantPool.query(sql, params),
          `TENANT:${tenantDbName}`
        );
        await sanitizeVoters(
          (sql, params) => tenantPool.query(sql, params),
          `TENANT:${tenantDbName}`
        );
      } catch (err: any) {
        logger.error(`[Sanitize:TENANT:${tenantDbName}] Error: ${err.message}`);
      } finally {
        await tenantPool.end();
      }
    }

    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    logger.info('===============================================================');
    logger.info(`✅ TEXT CASING SANITIZATION COMPLETED IN ${duration}s`);
    logger.info('===============================================================');
  } catch (err: any) {
    logger.error(`Fatal error during sanitization: ${err.message}`, err);
  } finally {
    await closeDbPool();
  }
}

run();
