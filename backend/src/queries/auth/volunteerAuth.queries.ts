import { query as masterQuery } from '../dbPool';
import { TenantPoolManager } from '../../services/pool/tenantPoolManager';
import { CacheService } from '../../services/cache.service';

export interface VolunteerProfileSummary {
  userId: string;
  name: string;
  email: string;
  mobile?: string;
  avatar?: string;
  role: string;
  roleName?: string | null;
  status: string;
  tenantId: string;
  tenantDbName: string;
  organizationName: string;
  hasMpin: boolean;
  hasMobileAccess: boolean;
}

export interface VolunteerUserRecord {
  id: string;
  name: string;
  email: string;
  status: string;
  mobile?: string;
  avatar?: string;
  createdAt: Date;
  updatedAt: Date;
  tenantDbName: string;
  passwordHash: string;
  mpinHash?: string | null;
  accessibleTabs?: any;
  roleName?: string | null;
  assignedAc?: string | null;
  assignedPc?: string | null;
  assignedBoothIds?: string[];
  assignedAcId?: string | null;
  assignedPcId?: string | null;
  assignedAcName?: string | null;
  assignedPcName?: string | null;
  parentLeaderId?: string | null;
  voterId?: string | null;
  epicNo?: string | null;
  hasMobileAccess?: boolean;
  role: 'pc_leader' | 'ac_leader' | 'sub_leader' | 'supporter' | string;
}

export class VolunteerAuthQueries {
  static async getVolunteerAssignedBoothIds(userId: string, tenantDbName: string): Promise<string[]> {
    try {
      const res = await TenantPoolManager.query(tenantDbName, `SELECT booth_id FROM user_booth_assignments WHERE user_id = $1`, [userId]);
      return res.rows.map((row: { booth_id: string }) => row.booth_id);
    } catch {
      return [];
    }
  }

  static async assignBoothsToVolunteer(userId: string, boothIds: string[], tenantDbName: string): Promise<void> {
    if (!tenantDbName) return;
    await TenantPoolManager.query(tenantDbName, `DELETE FROM user_booth_assignments WHERE user_id = $1`, [userId]);
    const uniqueBooths = Array.from(new Set((boothIds || []).filter(Boolean)));
    if (uniqueBooths.length > 0) {
      await TenantPoolManager.query(
        tenantDbName,
        `INSERT INTO user_booth_assignments (user_id, booth_id)
         SELECT $1::uuid, b_id
         FROM UNNEST($2::uuid[]) AS b_id
         ON CONFLICT DO NOTHING`,
        [userId, uniqueBooths]
      );
    }
  }

  static async findVolunteerByIdentifier(identifier: string, tenantDbName?: string | null): Promise<VolunteerUserRecord | null> {
    const cleanIdentifier = identifier.toLowerCase().trim();
    const digitsOnly = cleanIdentifier.replace(/\D/g, '');
    const last10 = digitsOnly.length >= 10 ? digitsOnly.slice(-10) : '';
    const sql = last10
      ? `
        SELECT id, name, email, password_hash AS "passwordHash", mpin_hash AS "mpinHash", 
               role, role_name AS "roleName", mobile, avatar, status, tenant_db_name AS "tenantDbName",
               parent_leader_id AS "parentLeaderId", assigned_ac_id AS "assignedAcId",
               voter_id AS "voterId", epic_no AS "epicNo", has_mobile_access AS "hasMobileAccess",
               accessible_tabs AS "accessibleTabs",
               created_at AS "createdAt", updated_at AS "updatedAt"
        FROM tenant_users 
        WHERE LOWER(email) = $1
           OR mobile = $1
           OR RIGHT(REGEXP_REPLACE(COALESCE(mobile, ''), '\\D', '', 'g'), 10) = $2
        LIMIT 1
      `
      : `
        SELECT id, name, email, password_hash AS "passwordHash", mpin_hash AS "mpinHash", 
               role, role_name AS "roleName", mobile, avatar, status, tenant_db_name AS "tenantDbName",
               parent_leader_id AS "parentLeaderId", assigned_ac_id AS "assignedAcId",
               voter_id AS "voterId", epic_no AS "epicNo", has_mobile_access AS "hasMobileAccess",
               accessible_tabs AS "accessibleTabs",
               created_at AS "createdAt", updated_at AS "updatedAt"
        FROM tenant_users 
        WHERE LOWER(email) = $1 OR mobile = $1
        LIMIT 1
      `;
    const queryParams = last10 ? [cleanIdentifier, last10] : [cleanIdentifier];

    if (tenantDbName && tenantDbName.trim()) {
      const res = await TenantPoolManager.query(tenantDbName.trim(), sql, queryParams);
      if (res.rows[0]) {
        const user = res.rows[0];
        user.tenantDbName = tenantDbName.trim();
        user.assignedBoothIds = await this.getVolunteerAssignedBoothIds(user.id, user.tenantDbName);
        return user;
      }
      // Scoped to a specific tenant DB: do not fall through to other tenants
      return null;
    }

    const tenantRes = await masterQuery(
      `SELECT tenant_db_name FROM tenants WHERE tenant_db_name IS NOT NULL AND status NOT IN ('suspended', 'failed')`
    );

    for (const tRow of tenantRes.rows) {
      const dbName = tRow.tenant_db_name;
      try {
        const res = await TenantPoolManager.query(dbName, sql, queryParams);
        if (res.rows[0]) {
          const user = res.rows[0];
          user.tenantDbName = dbName;
          user.assignedBoothIds = await this.getVolunteerAssignedBoothIds(user.id, dbName);
          return user;
        }
      } catch {
        // Continue searching other tenant DBs
      }
    }
    return null;
  }

  static async findVolunteerById(id: string, tenantDbName?: string | null): Promise<VolunteerUserRecord | null> {
    const sql = `
      SELECT 
        u.id, u.name, u.email, u.password_hash AS "passwordHash", u.mpin_hash AS "mpinHash", 
        u.role, u.role_name AS "roleName", u.mobile, u.avatar, u.status, u.tenant_db_name AS "tenantDbName",
        u.parent_leader_id AS "parentLeaderId", u.assigned_ac_id AS "assignedAcId",
        u.voter_id AS "voterId", COALESCE(v.epic_no, u.epic_no) AS "epicNo", u.has_mobile_access AS "hasMobileAccess",
        u.accessible_tabs AS "accessibleTabs",
        u.created_at AS "createdAt", u.updated_at AS "updatedAt",
        a.name AS "assignedAcName",
        a.name AS "assignedAc",
        COALESCE(p.id, def_p.id) AS "assignedPcId",
        COALESCE(p.name, def_p.name) AS "assignedPcName",
        COALESCE(p.name, def_p.name) AS "assignedPc",
        COALESCE(
          (SELECT array_agg(uba.booth_id) FROM user_booth_assignments uba WHERE uba.user_id = u.id),
          ARRAY[]::uuid[]
        ) AS "assignedBoothIds"
      FROM tenant_users u
      LEFT JOIN voters v ON v.id = u.voter_id
      LEFT JOIN assembly_constituencies a ON a.id = u.assigned_ac_id
      LEFT JOIN parliamentary_constituencies p ON p.id = a.pc_id
      LEFT JOIN LATERAL (SELECT id, name FROM parliamentary_constituencies LIMIT 1) def_p ON true
      WHERE u.id = $1
    `;

    if (tenantDbName && tenantDbName.trim()) {
      try {
        const res = await TenantPoolManager.query(tenantDbName.trim(), sql, [id]);
        if (res.rows[0]) {
          const user = res.rows[0];
          user.tenantDbName = tenantDbName.trim();
          user.assignedBoothIds = user.assignedBoothIds || [];
          return user;
        }
      } catch {
        // Fallback
      }
    }

    const tenantRes = await masterQuery(
      `SELECT tenant_db_name FROM tenants WHERE tenant_db_name IS NOT NULL AND status NOT IN ('suspended', 'failed')`
    );

    for (const tRow of tenantRes.rows) {
      const dbName = tRow.tenant_db_name;
      try {
        const res = await TenantPoolManager.query(dbName, sql, [id]);
        if (res.rows[0]) {
          const user = res.rows[0];
          user.tenantDbName = dbName;
          user.assignedBoothIds = user.assignedBoothIds || [];
          return user;
        }
      } catch {
        // Continue
      }
    }
    return null;
  }

  static async createVolunteer(
    data: {
      name: string;
      email: string;
      passwordHash: string;
      role: string;
      roleName?: string | null;
      mobile?: string;
      avatar?: string | null;
      parentLeaderId?: string | null;
      assignedAcId?: string | null;
      assignedBoothIds?: string[];
      accessibleTabs?: any;
      voterId?: string | null;
      epicNo?: string | null;
      hasMobileAccess?: boolean;
    },
    tenantDbName: string
  ): Promise<VolunteerUserRecord> {
    let validParentLeaderId: string | null = null;
    if (data.parentLeaderId && data.parentLeaderId !== 'null') {
      try {
        const parentCheck = await TenantPoolManager.query(
          tenantDbName,
          `SELECT id FROM tenant_users WHERE id = $1 LIMIT 1`,
          [data.parentLeaderId]
        );
        if (parentCheck.rows.length > 0) {
          validParentLeaderId = data.parentLeaderId;
        }
      } catch {
        validParentLeaderId = null;
      }
    }

    const ROLE_NAME_MAP: Record<string, string> = {
      pc_leader: 'PC Leader',
      ac_leader: 'AC Leader',
      sub_leader: 'Sub-Leader',
      supporter: 'Volunteer',
      leader: 'Assembly Leader',
      tenant_user: 'Tenant Web User',
    };
    const effectiveRoleName =
      data.roleName && (data.roleName === 'Campaign Supporter / Volunteer' || data.roleName === 'Campaign Supporter')
        ? 'Volunteer'
        : (ROLE_NAME_MAP[data.role] || data.roleName || null);

    const hasMobileAccess = data.hasMobileAccess !== undefined ? Boolean(data.hasMobileAccess) : true;

    const res = await TenantPoolManager.query(
      tenantDbName,
      `INSERT INTO tenant_users (name, email, password_hash, role, role_name, mobile, avatar, tenant_db_name, parent_leader_id, assigned_ac_id, accessible_tabs, voter_id, epic_no, has_mobile_access)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       RETURNING id, name, email, password_hash AS "passwordHash", 
                 role, role_name AS "roleName", mobile, avatar, status, tenant_db_name AS "tenantDbName",
                 parent_leader_id AS "parentLeaderId", assigned_ac_id AS "assignedAcId",
                 voter_id AS "voterId", epic_no AS "epicNo", has_mobile_access AS "hasMobileAccess",
                 accessible_tabs AS "accessibleTabs",
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      [
        data.name,
        data.email.toLowerCase().trim(),
        data.passwordHash,
        data.role,
        effectiveRoleName,
        data.mobile || null,
        data.avatar || null,
        tenantDbName,
        validParentLeaderId,
        data.assignedAcId || null,
        data.accessibleTabs ? JSON.stringify(data.accessibleTabs) : null,
        data.voterId || null,
        data.epicNo ? data.epicNo.trim().toUpperCase() : null,
        hasMobileAccess,
      ]
    );
    const user = res.rows[0];
    user.tenantDbName = tenantDbName;
    if (data.assignedBoothIds && data.assignedBoothIds.length > 0) {
      await this.assignBoothsToVolunteer(user.id, data.assignedBoothIds, tenantDbName);
      user.assignedBoothIds = data.assignedBoothIds;
    } else {
      user.assignedBoothIds = [];
    }
    await this.invalidateMobileTenantCache(data.mobile);
    await this.invalidateMobileTenantCache(data.email);
    return user;
  }

  static async updateVolunteerProfile(
    id: string,
    data: { name?: string; mobile?: string; avatar?: string; status?: string; role?: string; roleName?: string; assignedAcId?: string; parentLeaderId?: string; assignedBoothIds?: string[]; voterId?: string | null; epicNo?: string | null; hasMobileAccess?: boolean },
    tenantDbName: string
  ): Promise<VolunteerUserRecord> {
    const fields: string[] = [];
    const params: any[] = [];
    let paramIdx = 1;

    const ROLE_NAME_MAP: Record<string, string> = {
      pc_leader: 'PC Leader',
      ac_leader: 'AC Leader',
      sub_leader: 'Sub-Leader',
      supporter: 'Volunteer',
      leader: 'Assembly Leader',
      tenant_user: 'Tenant Web User',
    };

    if (data.name !== undefined) {
      fields.push(`name = $${paramIdx++}`);
      params.push(data.name);
    }
    if ((data as any).email !== undefined) {
      fields.push(`email = $${paramIdx++}`);
      params.push((data as any).email.toLowerCase().trim());
    }
    if ((data as any).passwordHash !== undefined) {
      fields.push(`password_hash = $${paramIdx++}`);
      params.push((data as any).passwordHash);
    }
    if ((data as any).accessibleTabs !== undefined) {
      fields.push(`accessible_tabs = $${paramIdx++}`);
      params.push(typeof (data as any).accessibleTabs === 'string' ? (data as any).accessibleTabs : JSON.stringify((data as any).accessibleTabs));
    }
    if (data.mobile !== undefined) {
      fields.push(`mobile = $${paramIdx++}`);
      params.push(data.mobile);
    }
    if (data.avatar !== undefined) {
      fields.push(`avatar = $${paramIdx++}`);
      params.push(data.avatar);
    }
    if (data.status !== undefined) {
      fields.push(`status = $${paramIdx++}`);
      params.push(data.status);
    }
    if (data.role !== undefined) {
      fields.push(`role = $${paramIdx++}`);
      params.push(data.role);
    }
    if (data.roleName !== undefined) {
      fields.push(`role_name = $${paramIdx++}`);
      params.push(data.roleName);
    } else if (data.role !== undefined) {
      fields.push(`role_name = $${paramIdx++}`);
      params.push(ROLE_NAME_MAP[data.role] || data.role);
    }
    if (data.assignedAcId !== undefined) {
      fields.push(`assigned_ac_id = $${paramIdx++}`);
      params.push(data.assignedAcId || null);
    }
    if (data.voterId !== undefined) {
      fields.push(`voter_id = $${paramIdx++}`);
      params.push(data.voterId || null);
    }
    if (data.epicNo !== undefined) {
      fields.push(`epic_no = $${paramIdx++}`);
      params.push(data.epicNo ? data.epicNo.trim().toUpperCase() : null);
    }
    if (data.hasMobileAccess !== undefined) {
      fields.push(`has_mobile_access = $${paramIdx++}`);
      params.push(Boolean(data.hasMobileAccess));
    }
    if (data.parentLeaderId !== undefined) {
      let validParentLeaderId: string | null = null;
      if (data.parentLeaderId && data.parentLeaderId !== 'null') {
        try {
          const parentCheck = await TenantPoolManager.query(
            tenantDbName,
            `SELECT id FROM tenant_users WHERE id = $1 LIMIT 1`,
            [data.parentLeaderId]
          );
          if (parentCheck.rows.length > 0) {
            validParentLeaderId = data.parentLeaderId;
          }
        } catch {
          validParentLeaderId = null;
        }
      }
      fields.push(`parent_leader_id = $${paramIdx++}`);
      params.push(validParentLeaderId);
    }

    if (data.assignedBoothIds !== undefined && Array.isArray(data.assignedBoothIds)) {
      await this.assignBoothsToVolunteer(id, data.assignedBoothIds, tenantDbName);
    }

    if (fields.length > 0) {
      fields.push(`updated_at = NOW()`);
      params.push(id);
      await TenantPoolManager.query(
        tenantDbName,
        `UPDATE tenant_users SET ${fields.join(', ')} WHERE id = $${paramIdx}`,
        params
      );
    }
    const updated = await this.findVolunteerById(id, tenantDbName);
    if (updated) {
      await this.invalidateMobileTenantCache(updated.mobile);
      await this.invalidateMobileTenantCache(updated.email);
    }
    return updated!;
  }

  static async updateVolunteerMpin(id: string, mpinHash: string, tenantDbName: string): Promise<void> {
    await TenantPoolManager.query(
      tenantDbName,
      `UPDATE tenant_users SET mpin_hash = $1, updated_at = NOW() WHERE id = $2`,
      [mpinHash, id]
    );
    const user = await this.findVolunteerById(id, tenantDbName);
    if (user) {
      await this.invalidateMobileTenantCache(user.mobile);
      await this.invalidateMobileTenantCache(user.email);
    }
  }

  static async invalidateMobileTenantCache(identifier?: string | null): Promise<void> {
    if (!identifier || !identifier.trim()) return;
    const clean = identifier.toLowerCase().trim();
    const digitsOnly = clean.replace(/\D/g, '');
    const last10 = digitsOnly.length >= 10 ? digitsOnly.slice(-10) : '';
    const keys = [`ranniti:mobile:tenants:${clean}`];
    if (last10 && last10 !== clean) {
      keys.push(`ranniti:mobile:tenants:${last10}`);
    }
    await CacheService.del(...keys);
  }

  /**
   * Find all tenant profiles associated with a mobile number or email across all active tenants.
   * Cached in Redis for 15 minutes (invalidated on user create/update/delete).
   */
  static async findAllVolunteersByIdentifier(identifier: string): Promise<VolunteerProfileSummary[]> {
    const cleanIdentifier = identifier.toLowerCase().trim();
    if (!cleanIdentifier) return [];

    const digitsOnly = cleanIdentifier.replace(/\D/g, '');
    const last10 = digitsOnly.length >= 10 ? digitsOnly.slice(-10) : '';
    const cacheKey = `ranniti:mobile:tenants:${last10 || cleanIdentifier}`;

    return CacheService.getOrSet<VolunteerProfileSummary[]>(cacheKey, 900, async () => {
      const tenantRes = await masterQuery(
        `SELECT id, tenant_db_name, organization_name
         FROM tenants
         WHERE tenant_db_name IS NOT NULL AND status NOT IN ('suspended', 'failed')
         ORDER BY created_at ASC`
      );

      const sql = last10
        ? `
          SELECT id, name, email, mobile, avatar, role, role_name AS "roleName", status,
                 has_mobile_access AS "hasMobileAccess",
                 (mpin_hash IS NOT NULL AND mpin_hash <> '') AS "hasMpin"
          FROM tenant_users
          WHERE LOWER(email) = $1
             OR mobile = $1
             OR RIGHT(REGEXP_REPLACE(COALESCE(mobile, ''), '\\D', '', 'g'), 10) = $2
          LIMIT 1
        `
        : `
          SELECT id, name, email, mobile, avatar, role, role_name AS "roleName", status,
                 has_mobile_access AS "hasMobileAccess",
                 (mpin_hash IS NOT NULL AND mpin_hash <> '') AS "hasMpin"
          FROM tenant_users
          WHERE LOWER(email) = $1 OR mobile = $1
          LIMIT 1
        `;

      const queryParams = last10 ? [cleanIdentifier, last10] : [cleanIdentifier];

      const results = await Promise.allSettled(
        tenantRes.rows.map(async (tRow: { id: string; tenant_db_name: string; organization_name: string }) => {
          const res = await TenantPoolManager.query(tRow.tenant_db_name, sql, queryParams);
          const row = res.rows[0];
          if (!row) return null;
          return {
            userId: row.id,
            name: row.name,
            email: row.email,
            mobile: row.mobile,
            avatar: row.avatar,
            role: row.role,
            roleName: row.roleName,
            status: row.status,
            tenantId: tRow.id,
            tenantDbName: tRow.tenant_db_name,
            organizationName: tRow.organization_name || tRow.tenant_db_name,
            hasMpin: Boolean(row.hasMpin),
            hasMobileAccess: row.hasMobileAccess !== false,
          } as VolunteerProfileSummary;
        })
      );

      return results
        .filter((r): r is PromiseFulfilledResult<VolunteerProfileSummary | null> => r.status === 'fulfilled' && r.value !== null)
        .map((r) => r.value!);
    });
  }
}

