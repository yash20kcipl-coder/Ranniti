import { Pool } from 'pg';
import { logger } from '../../utils/logger';
import { TenantQueries } from '../../queries/tenant.queries';
import { getTenantDbPool } from '../../utils/tenantDbProvisioner';
import { resolveConstituencyScope } from '../helpers/scopeResolver';
import { query as masterQuery, dbPool } from '../../queries/dbPool';
import { syncBoothTotalVotersForAcs } from '../../utils/boothCountSync';

export interface VoterCopyProgressCallback {
  (
    copiedCount: number,
    totalVoters: number,
    progressPct: number,
    currentStep: string,
    currentPhase: string,
    activeTable: string
  ): void;
}

export class VoterProvisionService {
  static readonly TABLE_NAME = 'voters';

  /**
   * Temporarily drops heavy secondary B-tree & GIN trigram indexes prior to bulk ingestion.
   * Decreases write amplification by ~90% (from 30 index updates per row to 2), achieving
   * 4x-5x faster bulk ingestion throughput.
   */
  static async dropSecondaryAndSearchIndexes(tenantPool: Pool): Promise<void> {
    try {
      await tenantPool.query(`
        -- Secondary B-tree & Functional Indexes
        DROP INDEX IF EXISTS idx_voters_booth_serial;
        DROP INDEX IF EXISTS idx_voters_booth_serial_id;
        DROP INDEX IF EXISTS idx_voters_booth_num_serial_id;
        DROP INDEX IF EXISTS idx_voters_ac_booth_num_serial_id;
        DROP INDEX IF EXISTS idx_voters_state_id;
        DROP INDEX IF EXISTS idx_voters_district_id;
        DROP INDEX IF EXISTS idx_voters_pc_id;
        DROP INDEX IF EXISTS idx_voters_ac_id;
        DROP INDEX IF EXISTS idx_voters_ward_id;
        DROP INDEX IF EXISTS idx_voters_village_id;
        DROP INDEX IF EXISTS idx_voters_religion_id;
        DROP INDEX IF EXISTS idx_voters_caste_id;
        DROP INDEX IF EXISTS idx_voters_status;
        DROP INDEX IF EXISTS idx_voters_is_dead;
        DROP INDEX IF EXISTS idx_voters_party_id;
        DROP INDEX IF EXISTS idx_voters_blood_group;
        DROP INDEX IF EXISTS idx_voters_gender;
        DROP INDEX IF EXISTS idx_voters_age;
        DROP INDEX IF EXISTS idx_voters_section_no;
        DROP INDEX IF EXISTS idx_voters_created_at;
        DROP INDEX IF EXISTS idx_voters_booth_house;
        DROP INDEX IF EXISTS idx_voters_family_inf;
        DROP INDEX IF EXISTS idx_voters_social_inf;
        DROP INDEX IF EXISTS idx_voters_family_id;
        DROP INDEX IF EXISTS idx_voters_booth_family_id;
        DROP INDEX IF EXISTS idx_voters_relation;
        DROP INDEX IF EXISTS idx_voters_guardian_name;
        DROP INDEX IF EXISTS idx_voters_ac_id_id;
        DROP INDEX IF EXISTS idx_voters_clean_mobile_10;
        DROP INDEX IF EXISTS idx_voters_booth_clean_mobile_10;

        -- Heavy GIN Search Indexes
        DROP INDEX IF EXISTS idx_voters_eng_fname_trgm;
        DROP INDEX IF EXISTS idx_voters_eng_sname_trgm;
        DROP INDEX IF EXISTS idx_voters_epic_no_trgm;
        DROP INDEX IF EXISTS idx_voters_mobile_no_trgm;
        DROP INDEX IF EXISTS idx_voters_house_no_trgm;
        DROP INDEX IF EXISTS idx_voters_first_name_trgm;
        DROP INDEX IF EXISTS idx_voters_surname_trgm;
      `);
      logger.info('[VoterProvisionService] Dropped secondary and GIN search indexes for accelerated ingestion.');
    } catch (err: any) {
      logger.warn('[VoterProvisionService] Error dropping secondary indexes (non-fatal):', err.message);
    }
  }

  // Backwards compatibility alias
  static async dropSearchIndexes(tenantPool: Pool): Promise<void> {
    return this.dropSecondaryAndSearchIndexes(tenantPool);
  }

  /**
   * Recreates all secondary B-tree & GIN trigram indexes post-import one-by-one
   * with elevated maintenance memory and per-index progress reporting,
   * followed by an ANALYZE pass to ensure optimal query execution plans.
   */
  static async buildSearchIndexes(
    tenantPool: Pool,
    tenantId: string,
    progressPct: number = 95,
    onProgress?: VoterCopyProgressCallback
  ): Promise<void> {
    logger.info('[VoterProvisionService] Rebuilding secondary & GIN search indexes with maintenance memory...');
    const initialStepText = 'Building Secondary & Search Indexes';

    const reportProgress = async (processed: number, total: number, pct: number, step: string) => {
      if (onProgress) {
        onProgress(processed, total, pct, step, 'indexing', 'voters');
      } else {
        await TenantQueries.updateProvisioningStatus(tenantId, {
          status: 'provisioning',
          provisioningProgress: pct,
          currentStep: step,
          currentPhase: 'indexing',
          activeTable: 'voters',
        });
      }
    };

    await reportProgress(0, 0, progressPct, initialStepText);

    const indexStatements: Array<{ name: string; sql: string }> = [
      // 1. Secondary B-tree and functional indexes
      { name: 'idx_voters_booth_serial', sql: `CREATE INDEX IF NOT EXISTS idx_voters_booth_serial ON voters(booth_id, serial_no);` },
      { name: 'idx_voters_booth_serial_id', sql: `CREATE INDEX IF NOT EXISTS idx_voters_booth_serial_id ON voters(booth_id, serial_no ASC NULLS LAST, id ASC);` },
      { name: 'idx_voters_booth_num_serial_id', sql: `CREATE INDEX IF NOT EXISTS idx_voters_booth_num_serial_id ON voters(booth_number ASC NULLS LAST, serial_no ASC NULLS LAST, id ASC);` },
      { name: 'idx_voters_ac_booth_num_serial_id', sql: `CREATE INDEX IF NOT EXISTS idx_voters_ac_booth_num_serial_id ON voters(ac_id, booth_number ASC NULLS LAST, serial_no ASC NULLS LAST, id ASC);` },
      { name: 'idx_voters_state_id', sql: `CREATE INDEX IF NOT EXISTS idx_voters_state_id ON voters(state_id);` },
      { name: 'idx_voters_district_id', sql: `CREATE INDEX IF NOT EXISTS idx_voters_district_id ON voters(district_id);` },
      { name: 'idx_voters_pc_id', sql: `CREATE INDEX IF NOT EXISTS idx_voters_pc_id ON voters(pc_id);` },
      { name: 'idx_voters_ac_id', sql: `CREATE INDEX IF NOT EXISTS idx_voters_ac_id ON voters(ac_id);` },
      { name: 'idx_voters_ward_id', sql: `CREATE INDEX IF NOT EXISTS idx_voters_ward_id ON voters(ward_id);` },
      { name: 'idx_voters_village_id', sql: `CREATE INDEX IF NOT EXISTS idx_voters_village_id ON voters(village_id);` },
      { name: 'idx_voters_religion_id', sql: `CREATE INDEX IF NOT EXISTS idx_voters_religion_id ON voters(religion_id);` },
      { name: 'idx_voters_caste_id', sql: `CREATE INDEX IF NOT EXISTS idx_voters_caste_id ON voters(caste_id);` },
      { name: 'idx_voters_status', sql: `CREATE INDEX IF NOT EXISTS idx_voters_status ON voters(status);` },
      { name: 'idx_voters_is_dead', sql: `CREATE INDEX IF NOT EXISTS idx_voters_is_dead ON voters(is_dead);` },
      { name: 'idx_voters_party_id', sql: `CREATE INDEX IF NOT EXISTS idx_voters_party_id ON voters(party_id);` },
      { name: 'idx_voters_blood_group', sql: `CREATE INDEX IF NOT EXISTS idx_voters_blood_group ON voters(blood_group);` },
      { name: 'idx_voters_gender', sql: `CREATE INDEX IF NOT EXISTS idx_voters_gender ON voters(gender);` },
      { name: 'idx_voters_age', sql: `CREATE INDEX IF NOT EXISTS idx_voters_age ON voters(age);` },
      { name: 'idx_voters_section_no', sql: `CREATE INDEX IF NOT EXISTS idx_voters_section_no ON voters(section_no);` },
      { name: 'idx_voters_created_at', sql: `CREATE INDEX IF NOT EXISTS idx_voters_created_at ON voters(created_at DESC);` },
      { name: 'idx_voters_booth_house', sql: `CREATE INDEX IF NOT EXISTS idx_voters_booth_house ON voters(booth_id, house_no);` },
      { name: 'idx_voters_family_inf', sql: `CREATE INDEX IF NOT EXISTS idx_voters_family_inf ON voters(family_influencer_id);` },
      { name: 'idx_voters_social_inf', sql: `CREATE INDEX IF NOT EXISTS idx_voters_social_inf ON voters(social_influencer_id);` },
      { name: 'idx_voters_family_id', sql: `CREATE INDEX IF NOT EXISTS idx_voters_family_id ON voters(family_id);` },
      { name: 'idx_voters_booth_family_id', sql: `CREATE INDEX IF NOT EXISTS idx_voters_booth_family_id ON voters(booth_id, family_id);` },
      { name: 'idx_voters_relation', sql: `CREATE INDEX IF NOT EXISTS idx_voters_relation ON voters(relation);` },
      { name: 'idx_voters_guardian_name', sql: `CREATE INDEX IF NOT EXISTS idx_voters_guardian_name ON voters(guardian_name);` },
      { name: 'idx_voters_ac_id_id', sql: `CREATE INDEX IF NOT EXISTS idx_voters_ac_id_id ON voters(ac_id, id);` },
      {
        name: 'idx_voters_clean_mobile_10',
        sql: `CREATE INDEX IF NOT EXISTS idx_voters_clean_mobile_10 ON voters (RIGHT(REGEXP_REPLACE(mobile_no, '\\D', '', 'g'), 10)) WHERE mobile_no IS NOT NULL AND LENGTH(REGEXP_REPLACE(mobile_no, '\\D', '', 'g')) >= 10;`,
      },
      {
        name: 'idx_voters_booth_clean_mobile_10',
        sql: `CREATE INDEX IF NOT EXISTS idx_voters_booth_clean_mobile_10 ON voters (booth_id, RIGHT(REGEXP_REPLACE(mobile_no, '\\D', '', 'g'), 10)) WHERE mobile_no IS NOT NULL;`,
      },
      // 2. GIN Trigram Search Indexes
      { name: 'idx_voters_eng_fname_trgm', sql: `CREATE INDEX IF NOT EXISTS idx_voters_eng_fname_trgm ON voters USING gin(eng_first_name gin_trgm_ops);` },
      { name: 'idx_voters_eng_mname_trgm', sql: `CREATE INDEX IF NOT EXISTS idx_voters_eng_mname_trgm ON voters USING gin(eng_middle_name gin_trgm_ops);` },
      { name: 'idx_voters_eng_sname_trgm', sql: `CREATE INDEX IF NOT EXISTS idx_voters_eng_sname_trgm ON voters USING gin(eng_surname gin_trgm_ops);` },
      { name: 'idx_voters_epic_no_trgm', sql: `CREATE INDEX IF NOT EXISTS idx_voters_epic_no_trgm ON voters USING gin(epic_no gin_trgm_ops);` },
      { name: 'idx_voters_mobile_no_trgm', sql: `CREATE INDEX IF NOT EXISTS idx_voters_mobile_no_trgm ON voters USING gin(mobile_no gin_trgm_ops);` },
      { name: 'idx_voters_house_no_trgm', sql: `CREATE INDEX IF NOT EXISTS idx_voters_house_no_trgm ON voters USING gin(house_no gin_trgm_ops);` },
      { name: 'idx_voters_first_name_trgm', sql: `CREATE INDEX IF NOT EXISTS idx_voters_first_name_trgm ON voters USING gin(first_name gin_trgm_ops);` },
      { name: 'idx_voters_middle_name_trgm', sql: `CREATE INDEX IF NOT EXISTS idx_voters_middle_name_trgm ON voters USING gin(middle_name gin_trgm_ops);` },
      { name: 'idx_voters_surname_trgm', sql: `CREATE INDEX IF NOT EXISTS idx_voters_surname_trgm ON voters USING gin(surname gin_trgm_ops);` },
      { name: 'idx_voters_guardian_name_trgm', sql: `CREATE INDEX IF NOT EXISTS idx_voters_guardian_name_trgm ON voters USING gin(guardian_name gin_trgm_ops);` },
    ];

    const client = await tenantPool.connect();
    try {
      await client.query(`SET statement_timeout = 300000;`); // 5 minutes per individual index
      await client.query(`SET maintenance_work_mem = '128MB';`);

      const total = indexStatements.length;
      const pctRange = Math.max(0, 99 - progressPct);

      for (let i = 0; i < total; i++) {
        const idx = indexStatements[i];
        await client.query(idx.sql);

        const pct = Math.min(99, progressPct + Math.floor(((i + 1) / total) * pctRange));
        await reportProgress(i + 1, total, pct, `Building Search Indexes (${i + 1}/${total})`);
      }

      // 3. Update query planner statistics
      await reportProgress(total, total, 99, 'Analyzing Voters Table');
      await client.query(`ANALYZE voters;`);
      logger.info('[VoterProvisionService] Successfully built all secondary & search indexes, analyzed voters table.');
    } finally {
      await client.query(`RESET statement_timeout;`).catch(() => { });
      client.release();
    }
  }

  /**
   * Bulk copies voters from master DB into the tenant DB in 2 passes:
   * Pass 1: Chunked INSERT with self-referential foreign keys (influencer IDs) nulled out.
   * Pass 2: Chunked UPDATE restoring influencer links after all voter IDs exist in the tenant DB.
   */
  static async copyVotersInChunks(
    tenantPool: Pool,
    tenantId: string,
    acIds: string[],
    progressBase: number,
    progressRange: number,
    shouldTruncate = true,
    onProgress?: VoterCopyProgressCallback
  ): Promise<number> {
    if (!acIds || acIds.length === 0) return 0;

    // Clear existing voters in tenant pool if full provisioning
    if (shouldTruncate) {
      await tenantPool.query(`TRUNCATE TABLE voters CASCADE;`);
    }

    // Drop secondary and GIN indexes before bulk copying to maximize write throughput (10x-15x faster)
    await this.dropSecondaryAndSearchIndexes(tenantPool);

    // Fetch valid column names and referenced FK IDs in the tenant DB to prevent mismatch/FK errors
    const [
      targetColsRes,
      validStatesRes,
      validDistrictsRes,
      validPcsRes,
      validWardsRes,
      validVillagesRes,
      validBoothsRes,
      validReligionsRes,
      validCastesRes,
      validPartiesRes,
      validExternalInfRes,
    ] = await Promise.all([
      tenantPool.query(`SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'voters'`),
      tenantPool.query(`SELECT id FROM states`),
      tenantPool.query(`SELECT id FROM districts`),
      tenantPool.query(`SELECT id FROM parliamentary_constituencies`),
      tenantPool.query(`SELECT id FROM wards`),
      tenantPool.query(`SELECT id FROM villages`),
      tenantPool.query(`SELECT id FROM booths`),
      tenantPool.query(`SELECT id FROM religions`),
      tenantPool.query(`SELECT id FROM castes`),
      tenantPool.query(`SELECT id FROM parties`),
      tenantPool.query(`SELECT id FROM external_influencers`),
    ]);
    const targetCols = new Set(targetColsRes.rows.map((r: any) => r.column_name));
    const toIdSet = (res: any) => new Set<string>((res.rows || []).map((r: any) => r.id));
    const validStateIds = toIdSet(validStatesRes);
    const validDistrictIds = toIdSet(validDistrictsRes);
    const validPcIds = toIdSet(validPcsRes);
    const validWardIds = toIdSet(validWardsRes);
    const validVillageIds = toIdSet(validVillagesRes);
    const validBoothIds = toIdSet(validBoothsRes);
    const validReligionIds = toIdSet(validReligionsRes);
    const validCasteIds = toIdSet(validCastesRes);
    const validPartyIds = toIdSet(validPartiesRes);
    const validExternalInfIds = toIdSet(validExternalInfRes);
    const safeFk = (val: any, valid: Set<string>) => (val && valid.has(val) ? val : null);

    // Connect to master with relaxed statement timeout to prevent 15s timeout aborts on large ACs
    const masterClient = await dbPool.connect();
    let totalVoters = 0;

    try {
      await masterClient.query('SET statement_timeout = 300000'); // 5 minutes timeout for bulk operations

      const countRes = await masterClient.query(
        `SELECT COUNT(*)::int AS total FROM voters WHERE ac_id = ANY($1::uuid[])`,
        [acIds]
      );
      totalVoters = countRes.rows[0]?.total || 0;
      logger.info(`[VoterProvisionService] Found ${totalVoters} voters to copy to tenant DB.`);
      if (totalVoters === 0) return 0;

      let copiedCount = 0;
      const CHUNK_SIZE = 5000;
      let lastId: string | null = null;

      // ── Pass 1: Multi-row chunked INSERT (indexed keyset pagination per AC) ────────
      for (const targetAcId of acIds) {
        let lastId: string | null = null;
        while (true) {
          const querySql: string = lastId
            ? `SELECT * FROM voters WHERE ac_id = $1::uuid AND id > $2::uuid ORDER BY id ASC LIMIT ${CHUNK_SIZE}`
            : `SELECT * FROM voters WHERE ac_id = $1::uuid ORDER BY id ASC LIMIT ${CHUNK_SIZE}`;
          const params: any[] = lastId ? [targetAcId, lastId] : [targetAcId];
          const chunkRes = await masterClient.query(querySql, params);
          const batch: Record<string, any>[] = chunkRes.rows;
          if (!batch || batch.length === 0) break;

          const client = await tenantPool.connect();
          try {
            await client.query('SET statement_timeout = 300000'); // 5 minutes for bulk batch insert
            await client.query('BEGIN');

            const rawColumns = Object.keys(batch[0]);
            const columns = rawColumns.filter((c) => targetCols.has(c));
            const colNames = columns.map((c) => `"${c}"`).join(', ');

            const SUB_CHUNK = 1000;
            for (let offset = 0; offset < batch.length; offset += SUB_CHUNK) {
              const subChunk = batch.slice(offset, offset + SUB_CHUNK);
              const values: any[] = [];
              const valueTuples: string[] = [];
              let paramIdx = 1;

              for (const v of subChunk) {
                const rowData: Record<string, any> = {
                  ...v,
                  state_id: safeFk(v.state_id, validStateIds),
                  district_id: safeFk(v.district_id, validDistrictIds),
                  pc_id: safeFk(v.pc_id, validPcIds),
                  ward_id: safeFk(v.ward_id, validWardIds),
                  village_id: safeFk(v.village_id, validVillageIds),
                  booth_id: safeFk(v.booth_id, validBoothIds),
                  religion_id: safeFk(v.religion_id, validReligionIds),
                  caste_id: safeFk(v.caste_id, validCasteIds),
                  party_id: safeFk(v.party_id, validPartyIds),
                  family_influencer_id: null,
                  social_influencer_id: null,
                  external_social_influencer_id: safeFk(v.external_social_influencer_id, validExternalInfIds),
                };
                const rowPlaceholders: string[] = [];
                for (const col of columns) {
                  values.push(rowData[col] ?? null);
                  rowPlaceholders.push(`$${paramIdx++}`);
                }
                valueTuples.push(`(${rowPlaceholders.join(', ')})`);
              }

              const multiRowSql = `
                INSERT INTO voters (${colNames})
                VALUES ${valueTuples.join(', ')}
                ON CONFLICT (epic_no) DO UPDATE SET
                  family_id = COALESCE(voters.family_id, EXCLUDED.family_id),
                  is_family_influencer = (COALESCE(voters.is_family_influencer, FALSE) OR COALESCE(EXCLUDED.is_family_influencer, FALSE))
              `;
              await client.query(multiRowSql, values);
            }

            await client.query('COMMIT');
          } catch (err) {
            await client.query('ROLLBACK');
            throw err;
          } finally {
            await client.query('RESET statement_timeout').catch(() => { });
            client.release();
          }

          copiedCount += batch.length;
          lastId = batch[batch.length - 1].id;

          const insertProgressRange = Math.round(progressRange * 0.85);
          const pct = Math.min(
            progressBase + insertProgressRange,
            progressBase + Math.round((copiedCount / totalVoters) * insertProgressRange)
          );
          const stepText = `Copying Voters (${copiedCount.toLocaleString()} / ${totalVoters.toLocaleString()})`;

          if (onProgress) {
            onProgress(copiedCount, totalVoters, pct, stepText, 'voters', 'voters');
          } else {
            TenantQueries.updateProvisioningStatus(tenantId, {
              status: 'provisioning',
              provisioningProgress: pct,
              totalVotersCopied: copiedCount,
              currentStep: stepText,
              currentPhase: 'voters',
              activeTable: 'voters',
              processedRecords: copiedCount,
              totalRecords: totalVoters,
            }).catch((e) => logger.error('[VoterProvisionService] Progress update error:', e));
          }

          if (batch.length < CHUNK_SIZE) break;
        }
      }

      // ── Pass 2: Restore self-referential influencer links safely ───────────
      logger.info(`[VoterProvisionService] Restoring influencer links for ${totalVoters} voters...`);
      const infPct = progressBase + Math.round(progressRange * 0.88);
      const infStepText = 'Restoring Influencer Links & Relations';

      if (onProgress) {
        onProgress(copiedCount, totalVoters, infPct, infStepText, 'influencers', 'voters');
      } else {
        TenantQueries.updateProvisioningStatus(tenantId, {
          status: 'provisioning',
          provisioningProgress: infPct,
          currentStep: infStepText,
          currentPhase: 'influencers',
          activeTable: 'voters',
          processedRecords: copiedCount,
          totalRecords: totalVoters,
        }).catch((e) => logger.error('[VoterProvisionService] Progress update error:', e));
      }

      await VoterProvisionService.restoreInfluencerLinks(masterClient, tenantPool, acIds);

      logger.info(`[VoterProvisionService] Finished restoring influencer links.`);
      await syncBoothTotalVotersForAcs(acIds, null, tenantPool);
      return copiedCount;
    } finally {
      await masterClient.query('RESET statement_timeout').catch(() => { });
      masterClient.release();
    }
  }

  /**
   * Restore self-referential family_influencer_id and social_influencer_id links in a tenant DB
   * by resolving head/influencer EPIC numbers from Master DB to the tenant DB's own voter IDs.
   * Matching by epic_no ensures links remain valid even when voters already existed in the
   * tenant DB with different UUIDs or when heads are inserted in later chunks.
   */
  static async restoreInfluencerLinks(
    masterClient: any,
    tenantPool: any,
    acIds: string[]
  ): Promise<void> {
    for (const targetAcId of acIds) {
      let lastInfId: string | null = null;
      const INF_CHUNK_SIZE = 2500;

      while (true) {
        const infQuery: string = lastInfId
          ? `SELECT v.id, v.epic_no, v.family_id,
                    fi.epic_no AS fam_epic_no,
                    si.epic_no AS soc_epic_no
             FROM voters v
             LEFT JOIN voters fi ON v.family_influencer_id = fi.id
             LEFT JOIN voters si ON v.social_influencer_id = si.id
             WHERE v.ac_id = $1::uuid
               AND (v.family_influencer_id IS NOT NULL OR v.social_influencer_id IS NOT NULL)
               AND v.id > $2::uuid
             ORDER BY v.id ASC
             LIMIT ${INF_CHUNK_SIZE}`
          : `SELECT v.id, v.epic_no, v.family_id,
                    fi.epic_no AS fam_epic_no,
                    si.epic_no AS soc_epic_no
             FROM voters v
             LEFT JOIN voters fi ON v.family_influencer_id = fi.id
             LEFT JOIN voters si ON v.social_influencer_id = si.id
             WHERE v.ac_id = $1::uuid
               AND (v.family_influencer_id IS NOT NULL OR v.social_influencer_id IS NOT NULL)
             ORDER BY v.id ASC
             LIMIT ${INF_CHUNK_SIZE}`;

        const infParams: any[] = lastInfId ? [targetAcId, lastInfId] : [targetAcId];
        const infRes = await masterClient.query(infQuery, infParams);
        const infBatch: Record<string, any>[] = infRes.rows;
        if (!infBatch || infBatch.length === 0) break;

        const SUB_INF = 1000;
        const client = await tenantPool.connect();
        try {
          await client.query('SET statement_timeout = 300000');
          await client.query('BEGIN');
          for (let offset = 0; offset < infBatch.length; offset += SUB_INF) {
            const subInf = infBatch.slice(offset, offset + SUB_INF);
            const valueTuples: string[] = [];
            const params: any[] = [];
            let p = 1;
            for (const iv of subInf) {
              valueTuples.push(`($${p++}::text, $${p++}::text, $${p++}::text, $${p++}::text)`);
              params.push(iv.epic_no, iv.family_id || null, iv.fam_epic_no || null, iv.soc_epic_no || null);
            }

            await client.query(
              `UPDATE voters AS v
               SET family_influencer_id = CASE
                     WHEN vals.fam_epic_no IS NOT NULL AND f.id IS NOT NULL AND f.id != v.id THEN f.id
                     ELSE v.family_influencer_id
                   END,
                   social_influencer_id = CASE
                     WHEN vals.soc_epic_no IS NOT NULL AND s.id IS NOT NULL AND s.id != v.id THEN s.id
                     ELSE v.social_influencer_id
                   END,
                   family_id = COALESCE(v.family_id, vals.family_id),
                   updated_at = NOW()
               FROM (VALUES ${valueTuples.join(', ')}) AS vals(epic_no, family_id, fam_epic_no, soc_epic_no)
               LEFT JOIN voters f ON f.epic_no = vals.fam_epic_no
               LEFT JOIN voters s ON s.epic_no = vals.soc_epic_no
               WHERE v.epic_no = vals.epic_no
                 AND (
                   (vals.fam_epic_no IS NOT NULL AND f.id IS NOT NULL AND f.id != v.id)
                   OR
                   (vals.soc_epic_no IS NOT NULL AND s.id IS NOT NULL AND s.id != v.id)
                 )`,
              params
            );
          }
          await client.query('COMMIT');
        } catch (err) {
          await client.query('ROLLBACK');
          throw err;
        } finally {
          await client.query('RESET statement_timeout').catch(() => { });
          client.release();
        }

        lastInfId = infBatch[infBatch.length - 1].id;
        if (infBatch.length < INF_CHUNK_SIZE) break;
      }
    }
  }

  /**
   * Delete voters scoped to removed/de-scoped AC IDs.
   */
  static async removeVoters(tenantPool: Pool, removedAcIds: string[]): Promise<{ deleted: number }> {
    if (!removedAcIds.length) return { deleted: 0 };
    const res = await tenantPool.query(
      `DELETE FROM voters WHERE ac_id = ANY($1::uuid[])`,
      [removedAcIds]
    );
    return { deleted: res.rowCount || 0 };
  }

  /**
   * Standalone sync for a given tenant ID based on assigned AC scope.
   */
  static async syncForTenant(tenantId: string, shouldTruncate = false): Promise<{ count: number }> {
    const tenant = await TenantQueries.getById(tenantId);
    if (!tenant) throw new Error(`Tenant '${tenantId}' not found`);

    const { resolvedAcIds } = await resolveConstituencyScope(tenant.acIds || [], tenant.pcIds || []);
    const pool = getTenantDbPool(tenant.tenantDbName);
    try {
      const count = await this.copyVotersInChunks(pool, tenantId, resolvedAcIds, 0, 95, shouldTruncate);
      await this.buildSearchIndexes(pool, tenantId, 100);
      return { count };
    } finally {
      await pool.end().catch(() => { });
    }
  }

  /**
   * Compare master vs tenant count for the tenant's scoped voters.
   */
  static async getStats(tenantPool: Pool, acIds: string[] = []): Promise<{ masterCount: number; tenantCount: number; diff: number; synced: boolean }> {
    let masterCount = 0;
    if (acIds.length > 0) {
      const mRes = await masterQuery(
        `SELECT COUNT(*)::int AS total FROM voters WHERE ac_id = ANY($1::uuid[])`,
        [acIds]
      );
      masterCount = mRes.rows[0]?.total || 0;
    }

    const tRes = await tenantPool.query(`SELECT COUNT(*)::int AS total FROM voters`);
    const tenantCount = tRes.rows[0]?.total || 0;
    const diff = masterCount - tenantCount;

    return {
      masterCount,
      tenantCount,
      diff,
      synced: diff === 0,
    };
  }
}
