import { logger } from '../../utils/logger';
import { query as masterQuery } from '../../queries/dbPool';
import { getPartyPaletteColor } from '../../utils/partyColor';
import { TenantPoolManager } from '../../services/pool/tenantPoolManager';

export interface MobilePartySupportItem {
  partyId: string;
  partyName: string;
  abbreviation: string | null;
  symbolLogo: string | null;
  count: number;
  sharePct: number;
  color: string;
}

export interface MobilePartySupportResponse {
  boothId: string | null;
  totalVoters: number;
  decidedCount: number;
  undecidedCount: number;
  decidedPct: number;
  undecidedPct: number;
  partyBreakdown: MobilePartySupportItem[];
}

export interface MobileDashboardMetrics {
  assignedBoothsCount: number;
  totalVotersCount: number;
  hierarchy: {
    acLeadersCount: number;
    subLeadersCount: number;
    supportersCount: number;
  };
  influencers: {
    familyInfluencersCount: number;
    socialInfluencersCount: number;
    totalInfluencersCount: number;
  };
  syncedContactsVotersCount: number;
  genderData: {
    male: number;
    female: number;
    other: number;
  };
  ageData: {
    youth: number;
    adult: number;
    senior: number;
  };
  turnoutData: {
    votedCount: number;
    totalVoters: number;
  };
  activeElection?: {
    id: string;
    name: string;
    electionDate?: string;
    status?: string;
  } | null;
}

export class MobileDashboardService {
  /**
   * Fetches real-time dashboard metrics scoped to user's assigned PC / AC / booths in the target tenant DB
   */
  async getDashboardMetrics(params: {
    role: string;
    userId: string;
    tenantDbName?: string | null;
    assignedPcId?: string | null;
    assignedAcId?: string | null;
    assignedBoothIds?: string[];
    boothId?: string;
  }): Promise<MobileDashboardMetrics> {
    const { userId, role, tenantDbName, assignedPcId, assignedAcId, boothId } = params;
    let assignedBoothIds = params.assignedBoothIds;

    // Helper for executing query against tenant pool
    const executeTenantQuery = async (sqlStr: string, sqlParams: any[] = []) => {
      if (tenantDbName && tenantDbName.trim()) {
        const pool = TenantPoolManager.getPool(tenantDbName.trim());
        return await pool.query(sqlStr, sqlParams);
      }
      return await masterQuery(sqlStr, sqlParams);
    };

    // 1. Fetch assigned booth IDs only if not supplied/preloaded
    if (assignedBoothIds === undefined) {
      try {
        const boothRes = await executeTenantQuery(`SELECT booth_id FROM user_booth_assignments WHERE user_id = $1`, [userId]);
        assignedBoothIds = boothRes.rows.map((r: { booth_id: string }) => r.booth_id);
      } catch (err) {
        logger.warn(`[MobileDashboardService] Error fetching user_booth_assignments:`, err);
        assignedBoothIds = [];
      }
    }

    // Calculate assigned booths count
    let assignedBoothsCount = assignedBoothIds.length;
    if (assignedBoothsCount === 0 && assignedAcId) {
      try {
        const acBoothRes = await executeTenantQuery(
          `SELECT COUNT(*)::int AS count FROM booths WHERE ac_id = $1`,
          [assignedAcId]
        );
        assignedBoothsCount = acBoothRes.rows[0]?.count || 0;
      } catch (err) {
        logger.warn(`[MobileDashboardService] Error querying booth count for AC ${assignedAcId}:`, err);
      }
    } else if (assignedBoothsCount === 0 && assignedPcId) {
      try {
        const pcBoothRes = await executeTenantQuery(
          `SELECT COUNT(*)::int AS count
           FROM booths b
           JOIN assembly_constituencies a ON b.ac_id = a.id
           WHERE a.pc_id = $1`,
          [assignedPcId]
        );
        assignedBoothsCount = pcBoothRes.rows[0]?.count || 0;
      } catch (err) {
        logger.warn(`[MobileDashboardService] Error querying booth count for PC ${assignedPcId}:`, err);
      }
    }

    // Determine booth / AC / PC filter clause for tenant voters SQL query:
    // If assignedBoothIds are specified, they ALWAYS take precedence over broad AC/PC scope.
    // If an explicit boothId filter is requested, scope within user's allowed booths / AC / PC.
    const hasBoothFilter = assignedBoothIds && assignedBoothIds.length > 0;
    const hasAcFilter = Boolean(assignedAcId);
    const hasPcFilter = Boolean(assignedPcId);

    let whereClause = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (boothId) {
      if (hasBoothFilter) {
        if (assignedBoothIds!.includes(boothId)) {
          queryParams.push(boothId);
          whereClause += ` AND booth_id = $${queryParams.length}`;
        } else {
          whereClause += ' AND 1=0';
        }
      } else {
        queryParams.push(boothId);
        whereClause += ` AND booth_id = $${queryParams.length}`;
        if (hasAcFilter) {
          queryParams.push(assignedAcId);
          whereClause += ` AND ac_id = $${queryParams.length}`;
        } else if (hasPcFilter) {
          queryParams.push(assignedPcId);
          whereClause += ` AND pc_id = $${queryParams.length}`;
        }
      }
    } else if (hasBoothFilter) {
      queryParams.push(assignedBoothIds);
      whereClause += ` AND booth_id = ANY($${queryParams.length})`;
    } else if (hasAcFilter) {
      queryParams.push(assignedAcId);
      whereClause += ` AND ac_id = $${queryParams.length}`;
    } else if (hasPcFilter) {
      queryParams.push(assignedPcId);
      whereClause += ` AND pc_id = $${queryParams.length}`;
    }

    // 2. Query Voter Statistics, External Influencers & Synced Contacts in parallel
    let extSql = `SELECT COUNT(*)::int AS count FROM external_influencers`;
    const extParams: any[] = [];
    if (boothId) {
      extParams.push(boothId);
      extSql += ` WHERE (booth_id = $1 OR social_influencer_scope = 'ac')`;
    } else if (hasBoothFilter) {
      extParams.push(assignedBoothIds);
      extSql += ` WHERE (booth_id = ANY($1) OR social_influencer_scope = 'ac')`;
    }

    const syncSql = boothId
      ? `SELECT COUNT(DISTINCT usc.voter_id)::int AS count
         FROM user_synced_contacts usc
         JOIN voters v ON v.id = usc.voter_id
         WHERE usc.user_id = $1 AND v.booth_id = $2`
      : `SELECT COUNT(DISTINCT voter_id)::int AS count FROM user_synced_contacts WHERE user_id = $1`;
    const syncParams = boothId ? [userId, boothId] : [userId];

    const [voterCountRes, extRes, syncRes] = await Promise.all([
      executeTenantQuery(
        `SELECT COUNT(*)::int AS total,
                COUNT(CASE WHEN is_family_influencer = true THEN 1 END)::int AS family_influencers,
                COUNT(CASE WHEN social_influencer_scope IS NOT NULL THEN 1 END)::int AS social_influencers,
                COUNT(CASE WHEN LOWER(gender) IN ('male', 'm') THEN 1 END)::int AS male_count,
                COUNT(CASE WHEN LOWER(gender) IN ('female', 'f') THEN 1 END)::int AS female_count,
                COUNT(CASE WHEN LOWER(gender) NOT IN ('male', 'm', 'female', 'f') AND gender IS NOT NULL THEN 1 END)::int AS other_gender,
                COUNT(CASE WHEN age >= 18 AND age <= 30 THEN 1 END)::int AS youth_age,
                COUNT(CASE WHEN age >= 31 AND age <= 50 THEN 1 END)::int AS adult_age,
                COUNT(CASE WHEN age > 50 THEN 1 END)::int AS senior_age
         FROM voters ${whereClause}`,
        queryParams
      ),
      executeTenantQuery(extSql, extParams).catch(() => ({ rows: [{ count: 0 }] })),
      executeTenantQuery(syncSql, syncParams).catch(() => ({ rows: [{ count: 0 }] })),
    ]);

    const row = voterCountRes.rows[0] || {};
    const totalVotersCount = parseInt(row.total || '0', 10);
    let votedCount = 0;
    const familyInfluencersCount = parseInt(row.family_influencers || '0', 10);
    const socialInfluencersCount =
      parseInt(row.social_influencers || '0', 10) +
      parseInt(extRes.rows[0]?.count || '0', 10);
    const syncedContactsVotersCount = parseInt(syncRes.rows[0]?.count || '0', 10);

    // 3. Query Team Hierarchy Counts from Tenant DB (`tenant_users`)
    let acLeadersCount = 0;
    let subLeadersCount = 0;
    let supportersCount = 0;

    try {
      if (role === 'pc_leader') {
        const teamRes = await executeTenantQuery(
          `WITH RECURSIVE team_hierarchy AS (
             SELECT id, role, parent_leader_id
             FROM tenant_users
             WHERE parent_leader_id = $1 OR (role = 'ac_leader' AND id != $1)
             UNION ALL
             SELECT u.id, u.role, u.parent_leader_id
             FROM tenant_users u
             INNER JOIN team_hierarchy th ON u.parent_leader_id = th.id
           )
           SELECT role, COUNT(*)::int AS count
           FROM team_hierarchy
           GROUP BY role`,
          [userId]
        );
        for (const tRow of teamRes.rows) {
          if (tRow.role === 'ac_leader') acLeadersCount = parseInt(tRow.count, 10);
          if (tRow.role === 'sub_leader') subLeadersCount = parseInt(tRow.count, 10);
          if (tRow.role === 'supporter') supportersCount = parseInt(tRow.count, 10);
        }
      } else if (role === 'ac_leader') {
        const teamRes = await executeTenantQuery(
          `WITH RECURSIVE team_hierarchy AS (
             SELECT id, role, parent_leader_id
             FROM tenant_users
             WHERE parent_leader_id = $1
             UNION ALL
             SELECT u.id, u.role, u.parent_leader_id
             FROM tenant_users u
             INNER JOIN team_hierarchy th ON u.parent_leader_id = th.id
           )
           SELECT role, COUNT(*)::int AS count
           FROM team_hierarchy
           GROUP BY role`,
          [userId]
        );
        for (const tRow of teamRes.rows) {
          if (tRow.role === 'sub_leader') subLeadersCount = parseInt(tRow.count, 10);
          if (tRow.role === 'supporter') supportersCount = parseInt(tRow.count, 10);
        }
      } else if (role === 'sub_leader') {
        const teamRes = await executeTenantQuery(
          `SELECT role, COUNT(*)::int AS count 
           FROM tenant_users 
           WHERE parent_leader_id = $1
           GROUP BY role`,
          [userId]
        );
        for (const tRow of teamRes.rows) {
          if (tRow.role === 'supporter') supportersCount = parseInt(tRow.count, 10);
        }
      } else {
        const teamRes = await executeTenantQuery(
          `SELECT role, COUNT(*)::int AS count 
           FROM tenant_users 
           WHERE id != $1
           GROUP BY role`,
          [userId]
        );
        for (const tRow of teamRes.rows) {
          if (tRow.role === 'ac_leader') acLeadersCount = parseInt(tRow.count, 10);
          if (tRow.role === 'sub_leader') subLeadersCount = parseInt(tRow.count, 10);
          if (tRow.role === 'supporter') supportersCount = parseInt(tRow.count, 10);
        }
      }
    } catch (err) {
      logger.warn(`[MobileDashboardService] Error fetching team hierarchy counts from Tenant DB:`, err);
    }

    // 4. Query Active Election from Tenant DB
    let activeElection: { id: string; name: string; electionDate?: string; status?: string } | null = null;
    try {
      if (tenantDbName && tenantDbName.trim()) {
        const pool = TenantPoolManager.getPool(tenantDbName.trim());
        const { electionQueries } = await import('../../queries/election.queries');
        const resolved = await electionQueries.resolveDateBasedDefaultElection(pool);
        if (resolved) {
          activeElection = {
            id: resolved.id,
            name: resolved.name,
            electionDate: resolved.electionDate,
            status: resolved.status,
          };

          // Query live turnout for active election within user's assigned scope
          try {
            let turnoutWhere = 'WHERE ves.election_id = $1 AND ves.has_voted = true';
            const turnoutParams: any[] = [resolved.id];

            if (boothId) {
              if (hasBoothFilter && !assignedBoothIds!.includes(boothId)) {
                turnoutWhere += ' AND 1=0';
              } else {
                turnoutParams.push(boothId);
                turnoutWhere += ` AND ves.booth_id = $${turnoutParams.length}`;
                if (!hasBoothFilter && hasAcFilter) {
                  turnoutParams.push(assignedAcId);
                  turnoutWhere += ` AND v.ac_id = $${turnoutParams.length}`;
                } else if (!hasBoothFilter && hasPcFilter) {
                  turnoutParams.push(assignedPcId);
                  turnoutWhere += ` AND v.pc_id = $${turnoutParams.length}`;
                }
              }
            } else if (hasBoothFilter) {
              turnoutParams.push(assignedBoothIds);
              turnoutWhere += ` AND ves.booth_id = ANY($${turnoutParams.length})`;
            } else if (hasAcFilter) {
              turnoutParams.push(assignedAcId);
              turnoutWhere += ` AND v.ac_id = $${turnoutParams.length}`;
            } else if (hasPcFilter) {
              turnoutParams.push(assignedPcId);
              turnoutWhere += ` AND v.pc_id = $${turnoutParams.length}`;
            }

            const turnoutRes = await executeTenantQuery(
              `SELECT COUNT(DISTINCT ves.voter_id)::int AS voted_count
               FROM voter_election_statuses ves
               JOIN voters v ON v.id = ves.voter_id
               ${turnoutWhere}`,
              turnoutParams
            );
            votedCount = parseInt(turnoutRes.rows[0]?.voted_count || '0', 10);
          } catch (tErr) {
            logger.warn(`[MobileDashboardService] Error querying election turnout:`, tErr);
          }
        }
      }
    } catch (_elErr) {
      // Election table may not exist yet or empty
    }

    return {
      assignedBoothsCount,
      totalVotersCount,
      hierarchy: {
        acLeadersCount,
        subLeadersCount,
        supportersCount,
      },
      influencers: {
        familyInfluencersCount,
        socialInfluencersCount,
        totalInfluencersCount: familyInfluencersCount + socialInfluencersCount,
      },
      syncedContactsVotersCount,
      genderData: {
        male: parseInt(row.male_count || '0', 10),
        female: parseInt(row.female_count || '0', 10),
        other: parseInt(row.other_gender || '0', 10),
      },
      ageData: {
        youth: parseInt(row.youth_age || '0', 10),
        adult: parseInt(row.adult_age || '0', 10),
        senior: parseInt(row.senior_age || '0', 10),
      },
      turnoutData: {
        votedCount,
        totalVoters: totalVotersCount,
      },
      activeElection,
    };
  }

  /**
   * Fetches real-time party support & undecided voter breakdown scoped to the
   * user's assigned PC / AC / booths (and optional boothId filter).
   * Kept completely separate from getDashboardMetrics so existing clients are unaffected.
   */
  async getPartySupport(params: {
    role: string;
    userId: string;
    tenantDbName?: string | null;
    assignedPcId?: string | null;
    assignedAcId?: string | null;
    assignedBoothIds?: string[];
    boothId?: string;
  }): Promise<MobilePartySupportResponse> {
    const { userId, role, tenantDbName, assignedPcId, assignedAcId, boothId } = params;
    let assignedBoothIds = params.assignedBoothIds;

    const emptyResponse: MobilePartySupportResponse = {
      boothId: boothId || null,
      totalVoters: 0,
      decidedCount: 0,
      undecidedCount: 0,
      decidedPct: 0,
      undecidedPct: 0,
      partyBreakdown: [],
    };

    const executeTenantQuery = async (sqlStr: string, sqlParams: any[] = []) => {
      if (tenantDbName && tenantDbName.trim()) {
        const pool = TenantPoolManager.getPool(tenantDbName.trim());
        return await pool.query(sqlStr, sqlParams);
      }
      return await masterQuery(sqlStr, sqlParams);
    };

    if (assignedBoothIds === undefined) {
      try {
        const boothRes = await executeTenantQuery(
          `SELECT booth_id FROM user_booth_assignments WHERE user_id = $1`,
          [userId]
        );
        assignedBoothIds = boothRes.rows.map((r: { booth_id: string }) => r.booth_id);
      } catch (err) {
        logger.warn(`[MobileDashboardService] Error fetching user_booth_assignments for party support:`, err);
        assignedBoothIds = [];
      }
    }

    const hasBoothFilter = assignedBoothIds && assignedBoothIds.length > 0;
    const hasAcFilter = Boolean(assignedAcId);
    const hasPcFilter = Boolean(assignedPcId);
    const isBoothRestrictedRole = role === 'supporter' || role === 'sub_leader';

    // Guard unassigned field volunteers from viewing constituency-wide counts
    if (isBoothRestrictedRole && !hasBoothFilter && !hasAcFilter && !hasPcFilter) {
      return emptyResponse;
    }

    let whereClause = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (boothId) {
      if (hasBoothFilter) {
        if (!assignedBoothIds!.includes(boothId)) {
          return emptyResponse;
        }
        queryParams.push(boothId);
        whereClause += ` AND v.booth_id = $${queryParams.length}`;
      } else {
        queryParams.push(boothId);
        whereClause += ` AND v.booth_id = $${queryParams.length}`;
        if (hasAcFilter) {
          queryParams.push(assignedAcId);
          whereClause += ` AND v.ac_id = $${queryParams.length}`;
        } else if (hasPcFilter) {
          queryParams.push(assignedPcId);
          whereClause += ` AND v.pc_id = $${queryParams.length}`;
        }
      }
    } else if (hasBoothFilter) {
      queryParams.push(assignedBoothIds);
      whereClause += ` AND v.booth_id = ANY($${queryParams.length})`;
    } else if (hasAcFilter) {
      queryParams.push(assignedAcId);
      whereClause += ` AND v.ac_id = $${queryParams.length}`;
    } else if (hasPcFilter) {
      queryParams.push(assignedPcId);
      whereClause += ` AND v.pc_id = $${queryParams.length}`;
    }

    const buildPartyQuery = (includeOptionalCols: boolean) => `
      SELECT
        CASE WHEN p.id IS NULL THEN NULL ELSE v.party_id END AS "partyId",
        CASE WHEN p.id IS NULL THEN 'Undecided' ELSE p.name END AS "partyName",
        p.abbreviation AS "abbreviation",
        ${includeOptionalCols ? 'p.symbol_logo' : 'NULL::text'} AS "symbolLogo",
        ${includeOptionalCols ? 'p.color' : 'NULL::text'} AS "color",
        COUNT(*)::int AS "count"
      FROM voters v
      LEFT JOIN parties p ON p.id = v.party_id
      ${whereClause}
      GROUP BY
        CASE WHEN p.id IS NULL THEN NULL ELSE v.party_id END,
        CASE WHEN p.id IS NULL THEN 'Undecided' ELSE p.name END,
        p.abbreviation${includeOptionalCols ? ',\n        p.symbol_logo,\n        p.color' : ''}
      ORDER BY "count" DESC
    `;

    let rows: any[] = [];
    try {
      const res = await executeTenantQuery(buildPartyQuery(true), queryParams);
      rows = res.rows;
    } catch (err: any) {
      // Retry without optional columns if an older tenant DB has not migrated them yet
      if (err?.code === '42703') {
        logger.warn(`[MobileDashboardService] Optional parties column missing in tenant DB (${tenantDbName || 'master'}), retrying without color/symbol_logo`);
        const retryRes = await executeTenantQuery(buildPartyQuery(false), queryParams);
        rows = retryRes.rows;
      } else {
        throw err;
      }
    }

    let undecidedCount = 0;
    const rawParties: Array<{
      partyId: string;
      partyName: string;
      abbreviation: string | null;
      symbolLogo: string | null;
      color: string;
      count: number;
    }> = [];

    for (const r of rows) {
      const count = parseInt(String(r.count || '0'), 10) || 0;
      if (!r.partyId) {
        undecidedCount += count;
      } else if (count > 0) {
        rawParties.push({
          partyId: String(r.partyId),
          partyName: String(r.partyName || 'Unknown Party'),
          abbreviation: r.abbreviation ? String(r.abbreviation) : null,
          symbolLogo: r.symbolLogo ? String(r.symbolLogo) : null,
          color: r.color ? String(r.color) : getPartyPaletteColor(r.abbreviation, r.partyName),
          count,
        });
      }
    }

    const decidedCount = rawParties.reduce((sum, item) => sum + item.count, 0);
    const totalVoters = decidedCount + undecidedCount;
    const decidedPct = totalVoters > 0 ? Math.round((decidedCount / totalVoters) * 100) : 0;
    const undecidedPct = totalVoters > 0 ? Math.round((undecidedCount / totalVoters) * 100) : 0;

    const partyBreakdown: MobilePartySupportItem[] = rawParties.map((item) => ({
      partyId: item.partyId,
      partyName: item.partyName,
      abbreviation: item.abbreviation,
      symbolLogo: item.symbolLogo,
      count: item.count,
      sharePct: totalVoters > 0 ? Math.round((item.count / totalVoters) * 1000) / 10 : 0,
      color: item.color,
    }));

    return {
      boothId: boothId || null,
      totalVoters,
      decidedCount,
      undecidedCount,
      decidedPct,
      undecidedPct,
      partyBreakdown,
    };
  }
}

export const mobileDashboardService = new MobileDashboardService();
