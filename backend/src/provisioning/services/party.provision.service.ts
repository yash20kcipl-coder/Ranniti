import { Pool } from 'pg';
import { logger } from '../../utils/logger';
import { bulkUpsert } from '../helpers/bulkUpsert';
import { query as masterQuery } from '../../queries/dbPool';
import { TenantQueries } from '../../queries/tenant.queries';
import { getTenantDbPool } from '../../utils/tenantDbProvisioner';

export class PartyProvisionService {
  static readonly TABLE_NAME = 'parties';
  static readonly COLUMNS = ['id', 'name', 'abbreviation', 'symbol_logo', 'alliance', 'color', 'created_at', 'updated_at'];

  /**
   * Syncs party records from master DB into the tenant database.
   * When partyIds is non-empty, only those parties are synced and unassigned parties are pruned.
   * When partyIds is empty/omitted, all parties are synced (unrestricted legacy fallback).
   */
  static async sync(tenantPool: Pool, partyIds?: string[]): Promise<{ count: number }> {
    const scoped = Array.isArray(partyIds) && partyIds.length > 0;
    const res = scoped
      ? await masterQuery(
          `SELECT id, name, abbreviation, symbol_logo, alliance, color, created_at, updated_at
           FROM ${this.TABLE_NAME}
           WHERE id = ANY($1::uuid[])`,
          [partyIds]
        )
      : await masterQuery(
          `SELECT id, name, abbreviation, symbol_logo, alliance, color, created_at, updated_at FROM ${this.TABLE_NAME}`
        );
    const rows = res.rows;

    await bulkUpsert(tenantPool, this.TABLE_NAME, this.COLUMNS, rows);

    if (scoped) {
      await tenantPool.query(
        `DELETE FROM ${this.TABLE_NAME} WHERE NOT (id = ANY($1::uuid[]))`,
        [partyIds]
      );
    }

    logger.info(`[PartyProvisionService] Synced ${rows.length} parties${scoped ? ' (scoped)' : ''}.`);

    return { count: rows.length };
  }

  /**
   * Standalone sync for a given tenant ID.
   */
  static async syncForTenant(tenantId: string, partyIds?: string[]): Promise<{ count: number }> {
    const tenant = await TenantQueries.getById(tenantId);
    if (!tenant) throw new Error(`Tenant '${tenantId}' not found`);

    const resolvedPartyIds = partyIds !== undefined ? partyIds : tenant.partyIds;
    const pool = getTenantDbPool(tenant.tenantDbName);
    try {
      return await this.sync(pool, resolvedPartyIds);
    } finally {
      await pool.end().catch(() => { });
    }
  }

  /**
   * Compare master vs tenant record counts for parties.
   */
  static async getStats(tenantPool: Pool): Promise<{ masterCount: number; tenantCount: number; synced: boolean }> {
    const mRes = await masterQuery(`SELECT COUNT(*)::int AS total FROM ${this.TABLE_NAME}`);
    const masterCount = mRes.rows[0]?.total || 0;

    const tRes = await tenantPool.query(`SELECT COUNT(*)::int AS total FROM ${this.TABLE_NAME}`);
    const tenantCount = tRes.rows[0]?.total || 0;

    return {
      masterCount,
      tenantCount,
      synced: masterCount === tenantCount,
    };
  }
}
