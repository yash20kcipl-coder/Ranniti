import { query } from './dbPool';
import { RoleQueries } from './role.queries';
import { CacheService } from '../services/cache.service';
import { Tenant } from '../models/tenant.model';

// ─── Shared SELECT projection (no JOIN to admin_users) ────────────────────────
const TENANT_SELECT = `
  t.id,
  t.name,
  t.email,
  t.password_hash         AS "passwordHash",
  t.mobile,
  t.avatar,
  t.organization_name     AS "organizationName",
  t.tenant_db_name        AS "tenantDbName",
  t.pc_ids                AS "pcIds",
  t.ac_ids                AS "acIds",
  t.party_ids             AS "partyIds",
  t.tenant_role_id        AS "tenantRoleId",
  tr.role_name            AS "tenantRoleName",
  t.status,
  t.provisioning_progress AS "provisioningProgress",
  t.total_voters_copied   AS "totalVotersCopied",
  t.current_step          AS "currentStep",
  t.current_phase         AS "currentPhase",
  t.active_table          AS "activeTable",
  t.processed_records     AS "processedRecords",
  t.total_records         AS "totalRecords",
  t.error_message         AS "errorMessage",
  t.created_at            AS "createdAt",
  t.updated_at            AS "updatedAt"
`;

export class TenantQueries {
  /**
   * Creates a new row in the tenants table.
   */
  static async createTenant(data: {
    name: string;
    email: string;
    passwordHash: string;
    mobile: string;
    organizationName: string;
    tenantDbName: string;
    pcIds: string[];
    acIds: string[];
    partyIds?: string[];
    avatar?: string | null;
    tenantRoleId?: string | null;
  }): Promise<Tenant> {
    let resolvedRoleId = data.tenantRoleId || null;
    if (!resolvedRoleId) {
      const defaultRole = await RoleQueries.getDefaultTenantRole();
      if (defaultRole) {
        resolvedRoleId = defaultRole.id;
      }
    }

    const res = await query(
      `INSERT INTO tenants
         (name, email, password_hash, mobile, avatar, organization_name, tenant_db_name, pc_ids, ac_ids, party_ids, tenant_role_id, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'pending')
       RETURNING id`,
      [
        data.name,
        data.email.toLowerCase().trim(),
        data.passwordHash,
        data.mobile,
        data.avatar || null,
        data.organizationName,
        data.tenantDbName,
        data.pcIds,
        data.acIds,
        data.partyIds || [],
        resolvedRoleId,
      ]
    );

    const created = await this.getById(res.rows[0].id);
    if (!created) {
      throw new Error(`Failed to retrieve newly created tenant ${res.rows[0].id}`);
    }
    return created;
  }

  /**
   * Updates provisioning progress and status fields on the tenants table.
   */
  static async updateProvisioningStatus(
    tenantId: string,
    update: {
      status: Tenant['status'];
      provisioningProgress?: number;
      totalVotersCopied?: number;
      errorMessage?: string | null;
      currentStep?: string;
      currentPhase?: string;
      activeTable?: string | null;
      processedRecords?: number;
      totalRecords?: number;
    }
  ): Promise<void> {
    await query(
      `UPDATE tenants
       SET
         status                = $2,
         provisioning_progress = COALESCE($3, provisioning_progress),
         total_voters_copied   = COALESCE($4, total_voters_copied),
         error_message         = $5,
         current_step          = COALESCE($6, current_step),
         current_phase         = COALESCE($7, current_phase),
         active_table          = $8,
         processed_records     = COALESCE($9, processed_records),
         total_records         = COALESCE($10, total_records),
         updated_at            = NOW()
       WHERE id = $1`,
      [
        tenantId,
        update.status,
        update.provisioningProgress ?? null,
        update.totalVotersCopied ?? null,
        update.errorMessage ?? null,
        update.currentStep ?? null,
        update.currentPhase ?? null,
        update.activeTable !== undefined ? update.activeTable : null,
        update.processedRecords ?? null,
        update.totalRecords ?? null,
      ]
    );
  }

  /**
   * Marks any orphaned 'provisioning' tenants as 'failed' on server startup
   * so interrupted runs surface a retryable state instead of spinning forever.
   */
  static async markOrphanedProvisioningAsFailed(): Promise<number> {
    const res = await query(
      `UPDATE tenants
       SET status = 'failed',
           error_message = 'Provisioning interrupted by server restart',
           updated_at = NOW()
       WHERE status = 'provisioning'`,
      []
    );
    return res.rowCount || 0;
  }

  /**
   * Retrieves a single tenant by primary key.
   */
  static async getById(tenantId: string): Promise<Tenant | null> {
    const res = await query(
      `SELECT ${TENANT_SELECT}
       FROM tenants t
       LEFT JOIN tenant_roles tr ON tr.id = t.tenant_role_id
       WHERE t.id = $1`,
      [tenantId]
    );
    return res.rows[0] || null;
  }

  /**
   * Retrieves a tenant by their login email (case-insensitive).
   */
  static async getByEmail(email: string): Promise<Tenant | null> {
    const res = await query(
      `SELECT ${TENANT_SELECT}
       FROM tenants t
       LEFT JOIN tenant_roles tr ON tr.id = t.tenant_role_id
       WHERE LOWER(t.email) = LOWER($1)`,
      [email]
    );
    return res.rows[0] || null;
  }

  /**
   * Retrieves a tenant by mobile (for login fallback).
   */
  static async getByMobile(mobile: string): Promise<Tenant | null> {
    const res = await query(
      `SELECT ${TENANT_SELECT}
       FROM tenants t
       LEFT JOIN tenant_roles tr ON tr.id = t.tenant_role_id
       WHERE t.mobile = $1`,
      [mobile]
    );
    return res.rows[0] || null;
  }

  /**
   * Retrieves a tenant by tenant_db_name (used internally by provisioning).
   */
  static async getByDbName(tenantDbName: string): Promise<Tenant | null> {
    const res = await query(
      `SELECT ${TENANT_SELECT}
       FROM tenants t
       LEFT JOIN tenant_roles tr ON tr.id = t.tenant_role_id
       WHERE t.tenant_db_name = $1`,
      [tenantDbName]
    );
    return res.rows[0] || null;
  }

  /**
   * Lists all tenants ordered by creation date descending.
   */
  static async getAllTenants(): Promise<Tenant[]> {
    const res = await query(
      `SELECT ${TENANT_SELECT}
       FROM tenants t
       LEFT JOIN tenant_roles tr ON tr.id = t.tenant_role_id
       ORDER BY t.created_at DESC`
    );
    return res.rows;
  }

  /**
   * Updates profile and constituency scope for a tenant.
   */
  static async updateTenant(
    tenantId: string,
    data: {
      name?: string;
      email?: string;
      mobile?: string;
      organizationName?: string;
      pcIds?: string[];
      acIds?: string[];
      partyIds?: string[];
      tenantRoleId?: string | null;
      avatar?: string | null;
    }
  ): Promise<Tenant | null> {
    const existing = await this.getById(tenantId);
    if (!existing) return null;

    const name = data.name !== undefined ? data.name : existing.name;
    const email = data.email !== undefined ? data.email.toLowerCase().trim() : existing.email;
    const mobile = data.mobile !== undefined ? data.mobile : existing.mobile;
    const organizationName = data.organizationName !== undefined ? data.organizationName : existing.organizationName;
    const pcIds = data.pcIds !== undefined ? data.pcIds : (existing.pcIds || []);
    const acIds = data.acIds !== undefined ? data.acIds : (existing.acIds || []);
    const partyIds = data.partyIds !== undefined ? data.partyIds : (existing.partyIds || []);

    let resolvedRoleId: string | null = null;
    if (data.tenantRoleId !== undefined) {
      resolvedRoleId = data.tenantRoleId;
    } else {
      resolvedRoleId = existing.tenantRoleId || null;
    }

    if (!resolvedRoleId) {
      const defaultRole = await RoleQueries.getDefaultTenantRole();
      if (defaultRole) {
        resolvedRoleId = defaultRole.id;
      }
    }

    await query(
      `UPDATE tenants
       SET name              = $1,
           email             = LOWER(TRIM($2)),
           mobile            = $3,
           organization_name = $4,
           pc_ids            = $5,
           ac_ids            = $6,
           party_ids         = $7,
           tenant_role_id    = $8,
           avatar            = COALESCE($9, avatar),
           updated_at        = NOW()
       WHERE id = $10`,
      [
        name,
        email,
        mobile,
        organizationName,
        pcIds,
        acIds,
        partyIds,
        resolvedRoleId,
        data.avatar ?? null,
        tenantId,
      ]
    );
    return this.getById(tenantId);
  }

  /**
   * Updates tenant status only.
   * Accepted values: pending | provisioning | active | failed | suspended
   */
  static async updateTenantStatus(tenantId: string, status: Tenant['status']): Promise<Tenant | null> {
    await query(
      `UPDATE tenants SET status = $1, updated_at = NOW() WHERE id = $2`,
      [status, tenantId]
    );
    return this.getById(tenantId);
  }

  /**
   * Updates tenant password hash (used by change-password flow).
   */
  static async updateTenantPassword(tenantId: string, passwordHash: string): Promise<void> {
    await query(
      `UPDATE tenants SET password_hash = $1, updated_at = NOW() WHERE id = $2`,
      [passwordHash, tenantId]
    );
  }

  /**
   * Updates tenant avatar path.
   */
  static async updateTenantAvatar(tenantId: string, avatar: string): Promise<void> {
    await query(
      `UPDATE tenants SET avatar = $1, updated_at = NOW() WHERE id = $2`,
      [avatar, tenantId]
    );
  }

  /**
   * Deletes a tenant by ID.
   */
  static async deleteTenant(tenantId: string): Promise<void> {
    await query(`DELETE FROM tenants WHERE id = $1`, [tenantId]);
  }

  /**
   * Checks (with short Redis cache) whether a tenant DB still exists and is not suspended.
   */
  static async isTenantDbActive(tenantDbName: string): Promise<boolean> {
    if (!tenantDbName || !tenantDbName.trim()) return false;
    const dbName = tenantDbName.trim();
    return CacheService.getOrSet(`ranniti:tenant:active:${dbName}`, 60, async () => {
      const res = await query(
        `SELECT status FROM tenants WHERE tenant_db_name = $1 LIMIT 1`,
        [dbName]
      );
      const status = res.rows[0]?.status;
      return Boolean(status && status !== 'suspended');
    });
  }

  /**
   * Immediately invalidates cached tenant auth/status keys on delete or status change.
   */
  static async invalidateTenantDbStatusCache(tenantDbName?: string | null, tenantId?: string | null): Promise<void> {
    if (tenantDbName && tenantDbName.trim()) {
      await CacheService.del(`ranniti:tenant:active:${tenantDbName.trim()}`).catch(() => {});
    }
    if (tenantId) {
      await CacheService.del(`ranniti:tenant:db:${tenantId}`).catch(() => {});
    }
  }
}
