import { logger } from '../../utils/logger';
import { UserRecord } from '../../queries/auth.queries';
import { query as masterQuery } from '../../queries/dbPool';
import { TenantPoolManager } from '../pool/tenantPoolManager';


export interface MobileBoothItem {
  id: string;
  boothNumber: number;
  name: string;
  locationBuilding: string | null;
  totalVoters: number;
  votedCount: number;
  maleCount: number;
  femaleCount: number;
  otherCount: number;
  acId: string | null;
  acName: string | null;
  wardId: string | null;
  wardName: string | null;
  wardNumber: number | null;
}

export interface MobileBoothListResult {
  booths: MobileBoothItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export class MobileBoothService {
  async getAssignedBooths(
    user: Omit<UserRecord, 'passwordHash'>,
    options: {
      search?: string;
      page?: number;
      limit?: number;
    } = {}
  ): Promise<MobileBoothListResult> {
    const pageNum = Math.max(1, Number(options.page) || 1);
    const limitNum = Math.max(1, Math.min(2000, Number(options.limit) || 25));
    const offsetNum = (pageNum - 1) * limitNum;
    const search = options.search?.trim();

    const executeTenantQuery = async (sqlStr: string, sqlParams: any[] = []) => {
      if (user.tenantDbName && user.tenantDbName.trim()) {
        return await TenantPoolManager.query(user.tenantDbName.trim(), sqlStr, sqlParams);
      }
      return await masterQuery(sqlStr, sqlParams);
    };

    // Use preloaded assignedBoothIds if present; fallback to DB query only if undefined
    let assignedBoothIds = user.assignedBoothIds;
    if (assignedBoothIds === undefined) {
      try {
        const ubaRes = await executeTenantQuery(
          `SELECT booth_id FROM user_booth_assignments WHERE user_id = $1`,
          [user.id]
        );
        assignedBoothIds = ubaRes.rows.map((r: { booth_id: string }) => r.booth_id);
      } catch (err) {
        logger.warn('[MobileBoothService] Error fetching user_booth_assignments:', err);
        assignedBoothIds = [];
      }
    }

    const conditions: string[] = ['1=1'];
    const params: any[] = [];

    // Role-based scoping
    if (assignedBoothIds && assignedBoothIds.length > 0) {
      params.push(assignedBoothIds);
      conditions.push(`b.id = ANY($${params.length})`);
    } else if (user.role === 'pc_leader' && user.assignedPcId) {
      params.push(user.assignedPcId);
      conditions.push(`a.pc_id = $${params.length}`);
    } else if (user.role === 'ac_leader' && user.assignedAcId) {
      params.push(user.assignedAcId);
      conditions.push(`b.ac_id = $${params.length}`);
    } else if (user.assignedAcId) {
      params.push(user.assignedAcId);
      conditions.push(`b.ac_id = $${params.length}`);
    } else if (user.assignedPcId) {
      params.push(user.assignedPcId);
      conditions.push(`a.pc_id = $${params.length}`);
    } else if (user.role !== 'super_admin' && user.role !== 'tenant_admin') {
      // If role is constrained but has no scope assigned, return empty
      return {
        booths: [],
        pagination: {
          total: 0,
          page: pageNum,
          limit: limitNum,
          totalPages: 0,
        },
      };
    }

    // Search filter across booth name, number, building location, or ward
    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(
        b.name ILIKE $${params.length}
        OR b.location_building ILIKE $${params.length}
        OR CAST(b.booth_number AS TEXT) ILIKE $${params.length}
        OR w.name ILIKE $${params.length}
      )`);
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    // Total Count & pre-aggregated booth list run in parallel (zero live scans of voters table)
    const countSql = `
      SELECT COUNT(*)::int AS total
      FROM booths b
      LEFT JOIN assembly_constituencies a ON b.ac_id = a.id
      LEFT JOIN wards w ON b.ward_id = w.id
      ${whereClause}
    `;

    const listParams = [...params];
    listParams.push(limitNum);
    const limitPlaceholder = `$${listParams.length}`;
    listParams.push(offsetNum);
    const offsetPlaceholder = `$${listParams.length}`;

    const listSql = `
      WITH page_booths AS (
        SELECT
          b.id,
          b.booth_number,
          b.name,
          b.location_building,
          COALESCE(b.total_voters, 0)::int AS total_voters,
          COALESCE(b.male_count, 0)::int AS male_count,
          COALESCE(b.female_count, 0)::int AS female_count,
          COALESCE(b.other_count, 0)::int AS other_count,
          b.ac_id,
          a.name AS ac_name,
          b.ward_id,
          w.name AS ward_name,
          w.ward_number
        FROM booths b
        LEFT JOIN assembly_constituencies a ON b.ac_id = a.id
        LEFT JOIN wards w ON b.ward_id = w.id
        ${whereClause}
        ORDER BY b.booth_number ASC, b.id ASC
        LIMIT ${limitPlaceholder} OFFSET ${offsetPlaceholder}
      ),
      active_election AS (
        SELECT id
        FROM elections
        WHERE is_active = true
        ORDER BY is_default DESC, created_at DESC
        LIMIT 1
      ),
      ebt_stats AS (
        SELECT
          ebt.booth_id,
          ebt.voted_count::int AS voted_count
        FROM election_booth_turnout ebt
        JOIN active_election ae ON ae.id = ebt.election_id
        JOIN page_booths pb ON pb.id = ebt.booth_id
      ),
      ves_stats AS (
        SELECT
          ves.booth_id,
          COUNT(DISTINCT ves.voter_id)::int AS voted_count
        FROM voter_election_statuses ves
        JOIN page_booths pb ON pb.id = ves.booth_id
        WHERE ves.has_voted = true
          AND NOT EXISTS (SELECT 1 FROM ebt_stats es WHERE es.booth_id = ves.booth_id)
        GROUP BY ves.booth_id
      )
      SELECT
        pb.id,
        pb.booth_number AS "boothNumber",
        pb.name,
        pb.location_building AS "locationBuilding",
        pb.total_voters AS "totalVoters",
        COALESCE(es.voted_count, ves.voted_count, 0)::int AS "votedCount",
        pb.male_count AS "maleCount",
        pb.female_count AS "femaleCount",
        pb.other_count AS "otherCount",
        pb.ac_id AS "acId",
        pb.ac_name AS "acName",
        pb.ward_id AS "wardId",
        pb.ward_name AS "wardName",
        pb.ward_number AS "wardNumber"
      FROM page_booths pb
      LEFT JOIN ebt_stats es ON es.booth_id = pb.id
      LEFT JOIN ves_stats ves ON ves.booth_id = pb.id
      ORDER BY pb.booth_number ASC, pb.id ASC
    `;

    const [countRes, listRes] = await Promise.all([
      executeTenantQuery(countSql, params),
      executeTenantQuery(listSql, listParams),
    ]);
    const total = parseInt(countRes.rows[0]?.total || '0', 10);
    const totalPages = Math.ceil(total / limitNum);

    const booths: MobileBoothItem[] = listRes.rows.map((row: any) => ({
      id: row.id,
      boothNumber: Number(row.boothNumber),
      name: row.name || `Booth #${row.boothNumber}`,
      locationBuilding: row.locationBuilding || null,
      totalVoters: Number(row.totalVoters || 0),
      votedCount: Number(row.votedCount || 0),
      maleCount: Number(row.maleCount || 0),
      femaleCount: Number(row.femaleCount || 0),
      otherCount: Number(row.otherCount || 0),
      acId: row.acId || null,
      acName: row.acName || null,
      wardId: row.wardId || null,
      wardName: row.wardName || null,
      wardNumber: row.wardNumber !== null && row.wardNumber !== undefined ? Number(row.wardNumber) : null,
    }));

    return {
      booths,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages,
      },
    };
  }
}

export const mobileBoothService = new MobileBoothService();
