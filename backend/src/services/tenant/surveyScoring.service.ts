import path from 'path';
import ExcelJS from 'exceljs';
import { logger } from '../../utils/logger';
import { Voter } from '../../models/voter.model';
import { query as mainQuery } from '../../queries/dbPool';
import { settingsQueries } from '../../queries/settings.queries';
import { TenantPoolManager } from '../pool/tenantPoolManager';
import { DEFAULT_SURVEY_FIELD_POINTS, SurveyFieldPointsConfig } from '../../config/surveyScoreWeights';

const FIELD_MAP: Record<string, keyof Voter> = {
  mobile_no: 'mobileNo',
  email: 'email',
  party_id: 'partyId',
  is_family_influencer: 'isFamilyInfluencer',
  is_social_influencer: 'socialInfluencerScope',
  caste_id: 'casteId',
  subcaste_name: 'subcasteName',
  religion_id: 'religionId',
  profession: 'profession',
  status: 'status',
  is_dead: 'isDead',
  dob: 'dob',
  full_address: 'fullAddress',
  blood_group: 'bloodGroup',
  aadhaar_no: 'aadhaarNo',
  pan_no: 'panNo',
};

const NEXT_QUEUE_FIELD_MAP: Record<
  string,
  { sqlEmpty: string; prop: string; isText: boolean }
> = {
  mobile_no: { sqlEmpty: `NULLIF(BTRIM(v.mobile_no), '') IS NULL`, prop: 'mobileNo', isText: true },
  party_id: { sqlEmpty: `v.party_id IS NULL`, prop: 'partyId', isText: false },
  email: { sqlEmpty: `NULLIF(BTRIM(v.email), '') IS NULL`, prop: 'email', isText: true },
  caste_id: { sqlEmpty: `v.caste_id IS NULL`, prop: 'casteId', isText: false },
  subcaste_name: { sqlEmpty: `NULLIF(BTRIM(v.subcaste_name), '') IS NULL`, prop: 'subcasteName', isText: true },
  religion_id: { sqlEmpty: `v.religion_id IS NULL`, prop: 'religionId', isText: false },
  profession: { sqlEmpty: `NULLIF(BTRIM(v.profession), '') IS NULL`, prop: 'profession', isText: true },
  dob: { sqlEmpty: `v.dob IS NULL`, prop: 'dob', isText: false },
  full_address: { sqlEmpty: `NULLIF(BTRIM(v.full_address), '') IS NULL`, prop: 'fullAddress', isText: true },
  blood_group: { sqlEmpty: `NULLIF(BTRIM(v.blood_group), '') IS NULL`, prop: 'bloodGroup', isText: true },
  aadhaar_no: { sqlEmpty: `NULLIF(BTRIM(v.aadhaar_no), '') IS NULL`, prop: 'aadhaarNo', isText: true },
  pan_no: { sqlEmpty: `NULLIF(BTRIM(v.pan_no), '') IS NULL`, prop: 'panNo', isText: true },
};

export interface VolunteerLeaderboardEntry {
  rank: number;
  volunteerId: string;
  name: string;
  mobile: string;
  avatar: string | null;
  role: string;
  voterId: string | null;
  epicNo: string | null;
  hasMobileAccess: boolean;
  totalScore: number;
  votersSurveyed: number;
  fieldsUpdated: number;
  contactPoints: number;
  politicalPoints: number;
  demographicPoints: number;
  statusPoints: number;
  lastActiveAt: string | null;
}

export interface SurveyAuditFeedItem {
  id: string;
  volunteerId: string;
  volunteerName: string;
  volunteerMobile: string;
  volunteerAvatar: string | null;
  voterId: string;
  voterEpicNo: string;
  voterName: string;
  boothId: string | null;
  boothName?: string;
  fieldName: string;
  fieldLabel: string;
  oldValue: string | null;
  newValue: string | null;
  pointsAwarded: number;
  createdAt: string;
}

export interface SurveyScoringFilters {
  timeRange?: 'today' | '7d' | '30d' | 'all';
  boothId?: string;
  role?: string;
  search?: string;
  hasMobileAccess?: 'all' | 'true' | 'false' | boolean;
  page?: number;
  limit?: number;
}

export class SurveyScoringService {
  /**
   * Helper to run queries in Tenant DB or fallback to Master DB
   */
  private static async executeQuery(sql: string, params: any[] = [], tenantDbName?: string | null) {
    if (tenantDbName && tenantDbName.trim()) {
      return await TenantPoolManager.query(tenantDbName.trim(), sql, params);
    }
    return await mainQuery(sql, params);
  }

  /**
   * Compare old voter and updated voter to record field updates and award gamification points
   */
  static async recordVoterFieldUpdates(options: {
    volunteerId: string;
    voterId: string;
    boothId?: string | null;
    oldVoter: Voter;
    updatedVoter: Voter;
    tenantDbName?: string | null;
  }): Promise<number> {
    const { volunteerId, voterId, boothId, oldVoter, updatedVoter, tenantDbName } = options;

    if (!volunteerId || !voterId || !oldVoter || !updatedVoter) {
      return 0;
    }

    try {
      // Survey score point rules are centrally managed by Super Admin in Master DB
      const pointsConfig: SurveyFieldPointsConfig = await settingsQueries.getSurveyFieldPoints(null);
      let totalAwardedForThisUpdate = 0;
      const insertRows: Array<{
        fieldName: string;
        oldValue: string | null;
        newValue: string | null;
        points: number;
      }> = [];

      for (const [dbField, voterProp] of Object.entries(FIELD_MAP)) {
        const rule = pointsConfig[dbField] || DEFAULT_SURVEY_FIELD_POINTS[dbField];
        if (!rule || !rule.enabled) continue;

        const oldRaw = oldVoter[voterProp];
        const newRaw = updatedVoter[voterProp];

        const oldStr = oldRaw !== undefined && oldRaw !== null ? String(oldRaw).trim() : '';
        const newStr = newRaw !== undefined && newRaw !== null ? String(newRaw).trim() : '';

        // If no change occurred, ignore
        if (oldStr === newStr) continue;

        // If rule requires the field to have previously been empty
        let points = rule.points;
        if (rule.requirePreviouslyEmpty && oldStr !== '') {
          points = 0; // Existing value was replaced; award 0 points to prevent point farming
        }

        insertRows.push({
          fieldName: dbField,
          oldValue: oldStr || null,
          newValue: newStr || null,
          points,
        });

        totalAwardedForThisUpdate += points;
      }

      if (insertRows.length === 0) {
        return 0;
      }

      // Batch insert into volunteer_field_updates
      const valuesSql: string[] = [];
      const queryParams: any[] = [];
      let paramIdx = 1;

      for (const row of insertRows) {
        valuesSql.push(`($${paramIdx}, $${paramIdx + 1}, $${paramIdx + 2}, $${paramIdx + 3}, $${paramIdx + 4}, $${paramIdx + 5}, $${paramIdx + 6})`);
        queryParams.push(
          volunteerId,
          voterId,
          boothId || null,
          row.fieldName,
          row.oldValue,
          row.newValue,
          row.points
        );
        paramIdx += 7;
      }

      const sql = `
        INSERT INTO volunteer_field_updates (
          volunteer_id, voter_id, booth_id, field_name, old_value, new_value, points_awarded
        ) VALUES ${valuesSql.join(', ')}
      `;

      await this.executeQuery(sql, queryParams, tenantDbName);
      logger.info(`[SurveyScoringService] Recorded ${insertRows.length} field updates for volunteer '${volunteerId}', voter '${voterId}'. Total points: +${totalAwardedForThisUpdate}`);
      return totalAwardedForThisUpdate;
    } catch (err: any) {
      logger.error(`[SurveyScoringService] Error recording voter field updates: ${err.message}`, err);
      return 0;
    }
  }

  /**
   * Get volunteer survey leaderboard with score breakdown
   */
  static async getLeaderboard(
    filters: SurveyScoringFilters = {},
    tenantDbName?: string | null
  ): Promise<{ leaderboard: VolunteerLeaderboardEntry[]; totalCount: number }> {
    const timeRange = filters.timeRange || '30d';

    let timeFilter = '';
    if (timeRange === 'today') {
      timeFilter = "AND vfu.created_at >= CURRENT_DATE";
    } else if (timeRange === '7d') {
      timeFilter = "AND vfu.created_at >= NOW() - INTERVAL '7 days'";
    } else if (timeRange === '30d') {
      timeFilter = "AND vfu.created_at >= NOW() - INTERVAL '30 days'";
    }

    const whereConditions: string[] = [
      "u.status = 'active'",
      "u.has_mobile_access = true",
      "u.role IN ('pc_leader', 'ac_leader', 'leader', 'sub_leader', 'supporter')",
    ];
    const params: any[] = [];
    let pIdx = 1;

    if (filters.role && filters.role !== 'all') {
      whereConditions.push(`u.role = $${pIdx}`);
      params.push(filters.role);
      pIdx++;
    }

    if (filters.boothId && filters.boothId !== 'all') {
      whereConditions.push(`EXISTS (SELECT 1 FROM user_booth_assignments uba WHERE uba.user_id = u.id AND uba.booth_id = $${pIdx}::uuid)`);
      params.push(filters.boothId);
      pIdx++;
    }

    if (filters.search && filters.search.trim()) {
      whereConditions.push(`(u.name ILIKE $${pIdx} OR u.mobile ILIKE $${pIdx} OR v.epic_no ILIKE $${pIdx} OR u.epic_no ILIKE $${pIdx})`);
      params.push(`%${filters.search.trim()}%`);
      pIdx++;
    }

    if (filters.hasMobileAccess !== undefined && String(filters.hasMobileAccess) !== '' && filters.hasMobileAccess !== 'all') {
      const boolVal = filters.hasMobileAccess === true || String(filters.hasMobileAccess).toLowerCase() === 'true';
      whereConditions.push(`u.has_mobile_access = $${pIdx}`);
      params.push(boolVal);
      pIdx++;
    }

    const whereClause = whereConditions.join(' AND ');

    const sql = `
      WITH volunteer_scores AS (
        SELECT
          vfu.volunteer_id,
          COALESCE(SUM(vfu.points_awarded), 0) AS total_score,
          COUNT(DISTINCT vfu.voter_id) AS voters_surveyed,
          COUNT(vfu.id) AS fields_updated,
          COALESCE(SUM(CASE WHEN vfu.field_name IN ('mobile_no', 'email') THEN vfu.points_awarded ELSE 0 END), 0) AS contact_points,
          COALESCE(SUM(CASE WHEN vfu.field_name IN ('party_id', 'is_family_influencer', 'is_social_influencer') THEN vfu.points_awarded ELSE 0 END), 0) AS political_points,
          COALESCE(SUM(CASE WHEN vfu.field_name IN ('caste_id', 'subcaste_name', 'religion_id', 'profession', 'dob') THEN vfu.points_awarded ELSE 0 END), 0) AS demographic_points,
          COALESCE(SUM(CASE WHEN vfu.field_name IN ('status', 'is_dead', 'full_address', 'blood_group', 'aadhaar_no', 'pan_no') THEN vfu.points_awarded ELSE 0 END), 0) AS status_points,
          MAX(vfu.created_at) AS last_active_at
        FROM volunteer_field_updates vfu
        WHERE 1=1 ${timeFilter}
        GROUP BY vfu.volunteer_id
      )
      SELECT
        u.id AS "volunteerId",
        u.name,
        u.mobile,
        u.avatar,
        u.role,
        u.voter_id AS "voterId",
        COALESCE(v.epic_no, u.epic_no) AS "epicNo",
        u.has_mobile_access AS "hasMobileAccess",
        COALESCE(vs.total_score, 0)::int AS "totalScore",
        COALESCE(vs.voters_surveyed, 0)::int AS "votersSurveyed",
        COALESCE(vs.fields_updated, 0)::int AS "fieldsUpdated",
        COALESCE(vs.contact_points, 0)::int AS "contactPoints",
        COALESCE(vs.political_points, 0)::int AS "politicalPoints",
        COALESCE(vs.demographic_points, 0)::int AS "demographicPoints",
        COALESCE(vs.status_points, 0)::int AS "statusPoints",
        vs.last_active_at AS "lastActiveAt"
      FROM tenant_users u
      LEFT JOIN voters v ON v.id = u.voter_id
      LEFT JOIN volunteer_scores vs ON vs.volunteer_id = u.id
      WHERE ${whereClause}
      ORDER BY "totalScore" DESC, "votersSurveyed" DESC, u.name ASC
    `;

    const res = await this.executeQuery(sql, params, tenantDbName);
    const rows = res.rows.map((row: any, idx: number) => ({
      rank: idx + 1,
      volunteerId: row.volunteerId,
      name: row.name,
      mobile: row.mobile,
      avatar: row.avatar,
      role: row.role,
      voterId: row.voterId || null,
      epicNo: row.epicNo || null,
      hasMobileAccess: row.hasMobileAccess !== false,
      totalScore: row.totalScore,
      votersSurveyed: row.votersSurveyed,
      fieldsUpdated: row.fieldsUpdated,
      contactPoints: row.contactPoints,
      politicalPoints: row.politicalPoints,
      demographicPoints: row.demographicPoints,
      statusPoints: row.statusPoints,
      lastActiveAt: row.lastActiveAt,
    }));

    return {
      leaderboard: rows,
      totalCount: rows.length,
    };
  }

  /**
   * Get single volunteer survey breakdown and recent activity
   */
  static async getVolunteerStats(
    volunteerId: string,
    tenantDbName?: string | null,
    timeRange: 'today' | '7d' | '30d' | 'all' = 'all'
  ): Promise<{
    volunteer: any;
    summary: {
      totalScore: number;
      votersSurveyed: number;
      fieldsUpdated: number;
      contactPoints: number;
      politicalPoints: number;
      demographicPoints: number;
      statusPoints: number;
    };
    fieldCounts: Record<string, number>;
    recentUpdates: Array<{
      id: string;
      voterId: string;
      voterName: string;
      voterEpicNo: string;
      voterAvatar: string | null;
      fieldName: string;
      fieldLabel: string;
      oldValue: string | null;
      newValue: string | null;
      pointsAwarded: number;
      createdAt: string;
    }>;
  }> {
    const userRes = await this.executeQuery(
      `SELECT id, name, mobile, avatar, role, status FROM tenant_users WHERE id = $1`,
      [volunteerId],
      tenantDbName
    );

    const volunteer = userRes.rows[0] || null;

    let timeFilterSql = '';
    if (timeRange === 'today') {
      timeFilterSql = `AND created_at >= CURRENT_DATE`;
    } else if (timeRange === '7d') {
      timeFilterSql = `AND created_at >= NOW() - INTERVAL '7 days'`;
    } else if (timeRange === '30d') {
      timeFilterSql = `AND created_at >= NOW() - INTERVAL '30 days'`;
    }

    const vfuTimeFilterSql = timeFilterSql.replace(/created_at/g, 'vfu.created_at');

    const statsRes = await this.executeQuery(
      `SELECT
        COALESCE(SUM(points_awarded), 0)::int AS "totalScore",
        COUNT(DISTINCT voter_id)::int AS "votersSurveyed",
        COUNT(*)::int AS "fieldsUpdated",
        COALESCE(SUM(CASE WHEN field_name IN ('mobile_no', 'email') THEN points_awarded ELSE 0 END), 0)::int AS "contactPoints",
        COALESCE(SUM(CASE WHEN field_name IN ('party_id', 'is_family_influencer', 'is_social_influencer') THEN points_awarded ELSE 0 END), 0)::int AS "politicalPoints",
        COALESCE(SUM(CASE WHEN field_name IN ('caste_id', 'subcaste_name', 'religion_id', 'profession', 'dob') THEN points_awarded ELSE 0 END), 0)::int AS "demographicPoints",
        COALESCE(SUM(CASE WHEN field_name IN ('status', 'is_dead', 'full_address', 'blood_group', 'aadhaar_no', 'pan_no') THEN points_awarded ELSE 0 END), 0)::int AS "statusPoints"
      FROM volunteer_field_updates
      WHERE volunteer_id = $1 ${timeFilterSql}`,
      [volunteerId],
      tenantDbName
    );

    const fieldCountsRes = await this.executeQuery(
      `SELECT field_name, COUNT(*)::int as count
       FROM volunteer_field_updates
       WHERE volunteer_id = $1 ${timeFilterSql}
       GROUP BY field_name`,
      [volunteerId],
      tenantDbName
    );

    const fieldCounts: Record<string, number> = {};
    for (const row of fieldCountsRes.rows) {
      fieldCounts[row.field_name] = row.count;
    }

    const recentRes = await this.executeQuery(
      `WITH recent_voters AS (
        SELECT voter_id, MAX(created_at) AS latest_at
        FROM volunteer_field_updates
        WHERE volunteer_id = $1 ${timeFilterSql}
        GROUP BY voter_id
        ORDER BY latest_at DESC
        LIMIT 15
      )
      SELECT
        vfu.id,
        vfu.voter_id AS "voterId",
        COALESCE(NULLIF(TRIM(CONCAT_WS(' ', v.eng_first_name, v.eng_middle_name, v.eng_surname)), ''), v.first_name, 'Voter') AS "voterName",
        v.epic_no AS "voterEpicNo",
        v.avatar AS "voterAvatar",
        vfu.field_name AS "fieldName",
        CASE
          WHEN vfu.field_name = 'caste_id' THEN COALESCE(c_old.name, vfu.old_value)
          WHEN vfu.field_name = 'religion_id' THEN COALESCE(r_old.name, vfu.old_value)
          WHEN vfu.field_name = 'party_id' THEN COALESCE(p_old.abbreviation, p_old.name, vfu.old_value)
          ELSE vfu.old_value
        END AS "oldValue",
        CASE
          WHEN vfu.field_name = 'caste_id' THEN COALESCE(c_new.name, vfu.new_value)
          WHEN vfu.field_name = 'religion_id' THEN COALESCE(r_new.name, vfu.new_value)
          WHEN vfu.field_name = 'party_id' THEN COALESCE(p_new.abbreviation, p_new.name, vfu.new_value)
          ELSE vfu.new_value
        END AS "newValue",
        vfu.points_awarded AS "pointsAwarded",
        vfu.created_at AS "createdAt"
      FROM recent_voters rv
      JOIN volunteer_field_updates vfu
        ON vfu.voter_id = rv.voter_id AND vfu.volunteer_id = $1 ${vfuTimeFilterSql}
      LEFT JOIN voters v ON v.id = vfu.voter_id
      LEFT JOIN castes c_old ON vfu.field_name = 'caste_id' AND c_old.id::text = vfu.old_value
      LEFT JOIN castes c_new ON vfu.field_name = 'caste_id' AND c_new.id::text = vfu.new_value
      LEFT JOIN religions r_old ON vfu.field_name = 'religion_id' AND r_old.id::text = vfu.old_value
      LEFT JOIN religions r_new ON vfu.field_name = 'religion_id' AND r_new.id::text = vfu.new_value
      LEFT JOIN parties p_old ON vfu.field_name = 'party_id' AND p_old.id::text = vfu.old_value
      LEFT JOIN parties p_new ON vfu.field_name = 'party_id' AND p_new.id::text = vfu.new_value
      ORDER BY rv.latest_at DESC, vfu.created_at DESC`,
      [volunteerId],
      tenantDbName
    );

    const formatUpdateVal = (fieldName: string, val: string | null): string | null => {
      if (!val) return val;
      if (fieldName === 'dob') {
        const parsed = new Date(val);
        if (!isNaN(parsed.getTime())) {
          return parsed.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
        }
      }
      return val;
    };

    const recentUpdates = recentRes.rows.map((r: any) => ({
      id: r.id,
      voterId: r.voterId,
      voterName: r.voterName,
      voterEpicNo: r.voterEpicNo || '',
      voterAvatar: r.voterAvatar || null,
      fieldName: r.fieldName,
      fieldLabel: DEFAULT_SURVEY_FIELD_POINTS[r.fieldName]?.label || r.fieldName.replace(/_/g, ' '),
      oldValue: formatUpdateVal(r.fieldName, r.oldValue),
      newValue: formatUpdateVal(r.fieldName, r.newValue),
      pointsAwarded: Number(r.pointsAwarded) || 0,
      createdAt: r.createdAt,
    }));

    return {
      volunteer,
      summary: statsRes.rows[0] || {
        totalScore: 0,
        votersSurveyed: 0,
        fieldsUpdated: 0,
        contactPoints: 0,
        politicalPoints: 0,
        demographicPoints: 0,
        statusPoints: 0,
      },
      fieldCounts,
      recentUpdates,
    };
  }

  /**
   * Mobile App: Get volunteer's own survey score, campaign rank, live point rules, and subordinate team scores
   */
  static async getMobileSurveyDashboard(
    options: {
      userId: string;
      role: string;
      timeRange?: 'today' | '7d' | '30d' | 'all';
    },
    tenantDbName?: string | null
  ) {
    const timeRange = options.timeRange || '30d';
    const [myStats, leaderboardData, rules] = await Promise.all([
      this.getVolunteerStats(options.userId, tenantDbName, timeRange),
      this.getLeaderboard({ timeRange }, tenantDbName),
      settingsQueries.getSurveyFieldPoints(null),
    ]);

    const myEntry = leaderboardData.leaderboard.find((r) => r.volunteerId === options.userId);
    const rank = myEntry?.rank ?? (leaderboardData.leaderboard.length + 1);

    let timeFilterSql = '';
    if (timeRange === 'today') {
      timeFilterSql = `AND vfu.created_at >= CURRENT_DATE`;
    } else if (timeRange === '7d') {
      timeFilterSql = `AND vfu.created_at >= NOW() - INTERVAL '7 days'`;
    } else if (timeRange === '30d') {
      timeFilterSql = `AND vfu.created_at >= NOW() - INTERVAL '30 days'`;
    }

    const teamSql = `
      SELECT
        u.id AS "volunteerId",
        u.name,
        u.mobile,
        u.avatar,
        u.role,
        COALESCE(SUM(vfu.points_awarded), 0)::int AS "totalScore",
        COUNT(DISTINCT vfu.voter_id)::int AS "votersSurveyed",
        COUNT(vfu.id)::int AS "fieldsUpdated",
        COALESCE(SUM(CASE WHEN vfu.field_name IN ('mobile_no', 'email') THEN vfu.points_awarded ELSE 0 END), 0)::int AS "contactPoints",
        COALESCE(SUM(CASE WHEN vfu.field_name IN ('party_id', 'is_family_influencer', 'is_social_influencer') THEN vfu.points_awarded ELSE 0 END), 0)::int AS "politicalPoints",
        COALESCE(SUM(CASE WHEN vfu.field_name IN ('caste_id', 'subcaste_name', 'religion_id', 'profession', 'dob') THEN vfu.points_awarded ELSE 0 END), 0)::int AS "demographicPoints",
        COALESCE(SUM(CASE WHEN vfu.field_name IN ('status', 'is_dead', 'full_address', 'blood_group', 'aadhaar_no', 'pan_no') THEN vfu.points_awarded ELSE 0 END), 0)::int AS "statusPoints",
        MAX(vfu.created_at) AS "lastActiveAt"
      FROM tenant_users u
      LEFT JOIN volunteer_field_updates vfu
        ON u.id = vfu.volunteer_id ${timeFilterSql}
      WHERE u.status = 'active'
        AND (u.parent_leader_id = $1 OR ($2 = 'pc_leader' AND u.role = 'ac_leader' AND u.id != $1))
      GROUP BY u.id, u.name, u.mobile, u.avatar, u.role
      ORDER BY "totalScore" DESC, "votersSurveyed" DESC, u.name ASC
    `;

    const teamRes = await this.executeQuery(teamSql, [options.userId, options.role], tenantDbName);
    const teamScores = teamRes.rows.map((row: any, idx: number) => ({
      rank: idx + 1,
      volunteerId: row.volunteerId,
      name: row.name,
      mobile: row.mobile,
      avatar: row.avatar || null,
      role: row.role,
      totalScore: Number(row.totalScore) || 0,
      votersSurveyed: Number(row.votersSurveyed) || 0,
      fieldsUpdated: Number(row.fieldsUpdated) || 0,
      contactPoints: Number(row.contactPoints) || 0,
      politicalPoints: Number(row.politicalPoints) || 0,
      demographicPoints: Number(row.demographicPoints) || 0,
      statusPoints: Number(row.statusPoints) || 0,
      lastActiveAt: row.lastActiveAt || null,
    }));

    return {
      rank,
      totalVolunteers: leaderboardData.totalCount,
      timeRange,
      myStats,
      rules,
      teamScores,
    };
  }

  private static resolveActiveQueueFields(pointsConfig: SurveyFieldPointsConfig): string[] {
    const keys = Object.keys(NEXT_QUEUE_FIELD_MAP);
    const hasExplicitQueueConfig = keys.some(
      (key) => typeof pointsConfig[key]?.includeInNextQueue === 'boolean'
    );
    return keys.filter((key) => {
      const rule = pointsConfig[key] || DEFAULT_SURVEY_FIELD_POINTS[key];
      if (!rule || !rule.enabled) return false;
      if (hasExplicitQueueConfig) {
        return rule.includeInNextQueue === true;
      }
      return key === 'mobile_no' || key === 'party_id';
    });
  }

  private static async resolveQueueBoothIds(options: {
    userId: string;
    tenantDbName?: string | null;
    assignedBoothIds?: string[];
  }): Promise<string[]> {
    if (options.assignedBoothIds !== undefined) return options.assignedBoothIds;
    try {
      const boothRes = await this.executeQuery(
        `SELECT booth_id FROM user_booth_assignments WHERE user_id = $1`,
        [options.userId],
        options.tenantDbName
      );
      return boothRes.rows.map((r: { booth_id: string }) => r.booth_id);
    } catch (err) {
      logger.warn('[SurveyScoringService] Error fetching user_booth_assignments:', err);
      return [];
    }
  }

  private static buildActiveVoterScopeClause(options: {
    role: string;
    assignedBoothIds: string[];
    assignedAcId?: string | null;
    assignedPcId?: string | null;
    boothId?: string;
  }): { conditions: string[]; params: any[]; nextParamIdx: number } | null {
    const { role, assignedBoothIds, assignedAcId, assignedPcId, boothId } = options;
    const conditions: string[] = [
      `COALESCE(v.is_dead, FALSE) = FALSE`,
      `LOWER(COALESCE(v.status, 'active')) NOT IN ('dead', 'deleted', 'shifted')`,
    ];
    const params: any[] = [];
    let pIdx = 1;

    const hasBoothScope = assignedBoothIds.length > 0;
    if (boothId) {
      if (hasBoothScope) {
        if (!assignedBoothIds.includes(boothId)) {
          return null;
        }
        conditions.push(`v.booth_id = $${pIdx}::uuid`);
        params.push(boothId);
        pIdx++;
      } else if (assignedAcId) {
        conditions.push(`v.booth_id = $${pIdx}::uuid`);
        params.push(boothId);
        pIdx++;
        conditions.push(`v.ac_id = $${pIdx}::uuid`);
        params.push(assignedAcId);
        pIdx++;
      } else if (assignedPcId) {
        conditions.push(`v.booth_id = $${pIdx}::uuid`);
        params.push(boothId);
        pIdx++;
        conditions.push(`v.pc_id = $${pIdx}::uuid`);
        params.push(assignedPcId);
        pIdx++;
      } else if (role === 'super_admin' || role === 'tenant_admin') {
        conditions.push(`v.booth_id = $${pIdx}::uuid`);
        params.push(boothId);
        pIdx++;
      } else {
        return null;
      }
    } else if (hasBoothScope) {
      conditions.push(`v.booth_id = ANY($${pIdx}::uuid[])`);
      params.push(assignedBoothIds);
      pIdx++;
    } else if (assignedAcId) {
      conditions.push(`v.ac_id = $${pIdx}::uuid`);
      params.push(assignedAcId);
      pIdx++;
    } else if (assignedPcId) {
      conditions.push(`v.pc_id = $${pIdx}::uuid`);
      params.push(assignedPcId);
      pIdx++;
    } else if (role !== 'super_admin' && role !== 'tenant_admin') {
      return null;
    }

    return { conditions, params, nextParamIdx: pIdx };
  }

  /**
   * Mobile App: Count voters missing each active Next-10 queue field (single-pass aggregate)
   */
  static async getPendingFieldCounts(options: {
    userId: string;
    role: string;
    tenantDbName?: string | null;
    assignedBoothIds?: string[];
    assignedAcId?: string | null;
    assignedPcId?: string | null;
    boothId?: string;
  }) {
    const { userId, role, tenantDbName, assignedAcId, assignedPcId, boothId } = options;

    const [pointsConfig, resolvedBoothIds] = await Promise.all([
      settingsQueries.getSurveyFieldPoints(null),
      this.resolveQueueBoothIds({
        userId,
        tenantDbName,
        assignedBoothIds: options.assignedBoothIds,
      }),
    ]);

    const activeQueueFields = this.resolveActiveQueueFields(pointsConfig);
    if (activeQueueFields.length === 0) {
      return {
        boothId: boothId || null,
        totalVoters: 0,
        pendingVotersCount: 0,
        fields: [] as Array<{ key: string; label: string; missingCount: number; points: number }>,
      };
    }

    const scope = this.buildActiveVoterScopeClause({
      role,
      assignedBoothIds: resolvedBoothIds,
      assignedAcId,
      assignedPcId,
      boothId,
    });
    if (!scope) {
      return {
        boothId: boothId || null,
        totalVoters: 0,
        pendingVotersCount: 0,
        fields: activeQueueFields.map((key) => {
          const rule = pointsConfig[key] || DEFAULT_SURVEY_FIELD_POINTS[key];
          return {
            key,
            label: rule?.label || key,
            missingCount: 0,
            points: rule?.enabled ? Number(rule.points) || 0 : 0,
          };
        }),
      };
    }

    const missingClause = activeQueueFields
      .map((key) => NEXT_QUEUE_FIELD_MAP[key].sqlEmpty)
      .join(' OR ');
    const perFieldSelect = activeQueueFields
      .map(
        (key) =>
          `COUNT(*) FILTER (WHERE ${NEXT_QUEUE_FIELD_MAP[key].sqlEmpty})::int AS "missing_${key}"`
      )
      .join(',\n        ');

    const sql = `
      SELECT
        COUNT(*)::int AS "totalVoters",
        COUNT(*) FILTER (WHERE ${missingClause})::int AS "pendingVotersCount",
        ${perFieldSelect}
      FROM voters v
      WHERE ${scope.conditions.join(' AND ')}
    `;

    const res = await this.executeQuery(sql, scope.params, tenantDbName);
    const row = res.rows[0] || {};
    const fields = activeQueueFields
      .map((key) => {
        const rule = pointsConfig[key] || DEFAULT_SURVEY_FIELD_POINTS[key];
        return {
          key,
          label: rule?.label || key,
          missingCount: Number(row[`missing_${key}`]) || 0,
          points: rule?.enabled ? Number(rule.points) || 0 : 0,
        };
      })
      .sort((a, b) => b.missingCount - a.missingCount);

    return {
      boothId: boothId || null,
      totalVoters: Number(row.totalVoters) || 0,
      pendingVotersCount: Number(row.pendingVotersCount) || 0,
      fields,
    };
  }

  /**
   * Mobile App: Get next N voters (ordered by booth_number, serial_no, id) missing Super Admin configured queue fields
   */
  static async getNextSurveyVoters(options: {
    userId: string;
    role: string;
    tenantDbName?: string | null;
    assignedBoothIds?: string[];
    assignedAcId?: string | null;
    assignedPcId?: string | null;
    boothId?: string;
    excludeIds?: string[];
    limit?: number;
  }) {
    const {
      userId,
      role,
      tenantDbName,
      assignedAcId,
      assignedPcId,
      boothId,
      excludeIds = [],
    } = options;
    const limit = Math.max(1, Math.min(50, Number(options.limit) || 10));

    const [pointsConfig, resolvedBoothIds] = await Promise.all([
      settingsQueries.getSurveyFieldPoints(null),
      this.resolveQueueBoothIds({
        userId,
        tenantDbName,
        assignedBoothIds: options.assignedBoothIds,
      }),
    ]);

    const activeQueueFields = this.resolveActiveQueueFields(pointsConfig);
    if (activeQueueFields.length === 0) {
      return { voters: [] };
    }

    const scope = this.buildActiveVoterScopeClause({
      role,
      assignedBoothIds: resolvedBoothIds,
      assignedAcId,
      assignedPcId,
      boothId,
    });
    if (!scope) {
      return { voters: [] };
    }

    const missingClause = activeQueueFields
      .map((key) => NEXT_QUEUE_FIELD_MAP[key].sqlEmpty)
      .join(' OR ');

    const conditions = [...scope.conditions, `(${missingClause})`];
    const params = [...scope.params];
    let pIdx = scope.nextParamIdx;

    const validExcludeIds = excludeIds
      .filter((id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))
      .slice(0, 200);
    if (validExcludeIds.length > 0) {
      conditions.push(`NOT (v.id = ANY($${pIdx}::uuid[]))`);
      params.push(validExcludeIds);
      pIdx++;
    }

    const orderBy = boothId
      ? `v.serial_no ASC NULLS LAST, v.id ASC`
      : `v.booth_number ASC NULLS LAST, v.serial_no ASC NULLS LAST, v.id ASC`;

    const sql = `
      WITH next_voters AS (
        SELECT v.id
        FROM voters v
        WHERE ${conditions.join(' AND ')}
        ORDER BY ${orderBy}
        LIMIT $${pIdx}
      )
      SELECT
        v.id,
        v.epic_no AS "epicNo",
        v.state_id AS "stateId",
        st.name AS "stateName",
        v.district_id AS "districtId",
        dt.name AS "districtName",
        v.pc_id AS "pcId",
        pc.name AS "pcName",
        v.ac_id AS "acId",
        ac.name AS "acName",
        v.booth_id AS "boothId",
        b.name AS "boothName",
        COALESCE(v.booth_number, b.booth_number) AS "boothNumber",
        v.serial_no AS "serialNo",
        v.section_no AS "sectionNo",
        v.house_no AS "houseNo",
        v.first_name AS "firstName",
        v.eng_first_name AS "engFirstName",
        v.middle_name AS "middleName",
        v.eng_middle_name AS "engMiddleName",
        v.surname AS "surname",
        v.eng_surname AS "engSurname",
        v.relation AS "relation",
        v.guardian_name AS "guardianName",
        v.gender,
        v.dob,
        v.age,
        v.mobile_no AS "mobileNo",
        v.email,
        v.aadhaar_no AS "aadhaarNo",
        v.pan_no AS "panNo",
        v.profession_type AS "professionType",
        v.profession,
        v.religion_id AS "religionId",
        rel.name AS "religionName",
        v.caste_id AS "casteId",
        cst.name AS "casteName",
        v.subcaste_name AS "subcasteName",
        v.status,
        v.is_dead AS "isDead",
        v.blood_group AS "bloodGroup",
        v.avatar,
        v.taluka,
        v.village,
        v.full_address AS "fullAddress",
        v.voter_address AS "voterAddress",
        v.party_id AS "partyId",
        p.name AS "partyName",
        p.abbreviation AS "partyAbbreviation",
        p.symbol_logo AS "partySymbol",
        p.color AS "partyColor",
        v.family_id AS "familyId",
        v.is_family_influencer AS "isFamilyInfluencer",
        v.family_influencer_id AS "familyInfluencerId",
        v.social_influencer_scope AS "socialInfluencerScope",
        COALESCE(v.social_influencer_id, v.external_social_influencer_id) AS "socialInfluencerId",
        COALESCE(v.tags, '{}') AS "tags",
        v.migrated_to AS "migratedTo"
      FROM next_voters nv
      JOIN voters v ON nv.id = v.id
      LEFT JOIN states st ON v.state_id = st.id
      LEFT JOIN districts dt ON v.district_id = dt.id
      LEFT JOIN parliamentary_constituencies pc ON v.pc_id = pc.id
      LEFT JOIN assembly_constituencies ac ON v.ac_id = ac.id
      LEFT JOIN booths b ON v.booth_id = b.id
      LEFT JOIN religions rel ON v.religion_id = rel.id
      LEFT JOIN castes cst ON v.caste_id = cst.id
      LEFT JOIN parties p ON v.party_id = p.id
      ORDER BY ${orderBy}
    `;

    const votersRes = await this.executeQuery(sql, [...params, limit], tenantDbName);

    const voters = votersRes.rows.map((row: any) => {
      const missingFields: string[] = [];
      let potentialPoints = 0;

      for (const key of activeQueueFields) {
        const def = NEXT_QUEUE_FIELD_MAP[key];
        const rawVal = row[def.prop];
        const isMissing = def.isText ? !rawVal || !String(rawVal).trim() : !rawVal;
        if (isMissing) {
          missingFields.push(key);
          const rule = pointsConfig[key] || DEFAULT_SURVEY_FIELD_POINTS[key];
          potentialPoints += rule?.enabled ? Number(rule.points) || 0 : 0;
        }
      }

      return {
        ...row,
        missingFields,
        potentialPoints,
      };
    });

    return { voters };
  }

  /**
   * Mobile App: Get single subordinate volunteer's survey scorecard (with hierarchy check)
   */
  static async getSubordinateSurveyStats(
    leaderId: string,
    leaderRole: string,
    memberId: string,
    tenantDbName?: string | null
  ) {
    if (leaderId !== memberId) {
      const checkRes = await this.executeQuery(
        `SELECT id FROM tenant_users
         WHERE id = $1
           AND (parent_leader_id = $2 OR ($3 = 'pc_leader' AND role = 'ac_leader'))`,
        [memberId, leaderId, leaderRole],
        tenantDbName
      );
      if (checkRes.rows.length === 0) {
        const { ApiError } = await import('../../utils/apiError');
        throw ApiError.forbidden('Access denied: Volunteer is not in your reporting hierarchy');
      }
    }

    return await this.getVolunteerStats(memberId, tenantDbName);
  }

  /**
   * Get paginated audit feed of voter field updates
   */
  static async getAuditFeed(
    filters: SurveyScoringFilters = {},
    tenantDbName?: string | null
  ): Promise<{ items: SurveyAuditFeedItem[]; totalCount: number; page: number; limit: number }> {
    const page = Math.max(1, filters.page || 1);
    const limit = Math.min(100, Math.max(1, filters.limit || 20));
    const offset = (page - 1) * limit;

    const whereConditions: string[] = ['1=1'];
    const params: any[] = [];
    let pIdx = 1;

    if (filters.boothId && filters.boothId !== 'all') {
      whereConditions.push(`vfu.booth_id = $${pIdx}::uuid`);
      params.push(filters.boothId);
      pIdx++;
    }

    if (filters.search && filters.search.trim()) {
      whereConditions.push(`(u.name ILIKE $${pIdx} OR v.first_name ILIKE $${pIdx} OR v.epic_no ILIKE $${pIdx})`);
      params.push(`%${filters.search.trim()}%`);
      pIdx++;
    }

    const whereClause = whereConditions.join(' AND ');

    const countSql = `
      SELECT COUNT(vfu.id) as total
      FROM volunteer_field_updates vfu
      JOIN tenant_users u ON u.id = vfu.volunteer_id
      JOIN voters v ON v.id = vfu.voter_id
      WHERE ${whereClause}
    `;

    const countRes = await this.executeQuery(countSql, params, tenantDbName);
    const totalCount = parseInt(countRes.rows[0]?.total || '0', 10);

    const dataSql = `
      SELECT
        vfu.id,
        vfu.volunteer_id AS "volunteerId",
        u.name AS "volunteerName",
        u.mobile AS "volunteerMobile",
        u.avatar AS "volunteerAvatar",
        vfu.voter_id AS "voterId",
        v.epic_no AS "voterEpicNo",
        CONCAT(v.first_name, ' ', COALESCE(v.surname, '')) AS "voterName",
        vfu.booth_id AS "boothId",
        b.booth_name AS "boothName",
        vfu.field_name AS "fieldName",
        vfu.old_value AS "oldValue",
        vfu.new_value AS "newValue",
        vfu.points_awarded AS "pointsAwarded",
        vfu.created_at AS "createdAt"
      FROM volunteer_field_updates vfu
      JOIN tenant_users u ON u.id = vfu.volunteer_id
      JOIN voters v ON v.id = vfu.voter_id
      LEFT JOIN booths b ON b.id = vfu.booth_id
      WHERE ${whereClause}
      ORDER BY vfu.created_at DESC
      LIMIT $${pIdx} OFFSET $${pIdx + 1}
    `;

    const dataRes = await this.executeQuery(dataSql, [...params, limit, offset], tenantDbName);
    const pointsConfig = await settingsQueries.getSurveyFieldPoints(null);

    const items: SurveyAuditFeedItem[] = dataRes.rows.map((row: any) => ({
      id: row.id,
      volunteerId: row.volunteerId,
      volunteerName: row.volunteerName,
      volunteerMobile: row.volunteerMobile,
      volunteerAvatar: row.volunteerAvatar,
      voterId: row.voterId,
      voterEpicNo: row.voterEpicNo,
      voterName: (row.voterName || '').trim(),
      boothId: row.boothId,
      boothName: row.boothName,
      fieldName: row.fieldName,
      fieldLabel: pointsConfig[row.fieldName]?.label || row.fieldName,
      oldValue: row.oldValue,
      newValue: row.newValue,
      pointsAwarded: row.pointsAwarded,
      createdAt: row.createdAt,
    }));

    return {
      items,
      totalCount,
      page,
      limit,
    };
  }

  /**
   * Export Volunteer Survey Leaderboard to .xlsx per Rule 22
   */
  static async exportSurveyLeaderboardToXlsx(
    filters: SurveyScoringFilters = {},
    tenantDbName?: string | null
  ): Promise<string> {
    const { leaderboard } = await this.getLeaderboard(filters, tenantDbName);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Ranniti Platform';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('Volunteer Survey Leaderboard', {
      views: [{ state: 'frozen', ySplit: 1 }],
    });

    sheet.columns = [
      { header: 'Rank', key: 'rank', width: 10 },
      { header: 'Volunteer Name', key: 'name', width: 25 },
      { header: 'Mobile Number', key: 'mobile', width: 18 },
      { header: 'Role', key: 'role', width: 18 },
      { header: 'Total Score (Points)', key: 'totalScore', width: 20 },
      { header: 'Voters Surveyed', key: 'votersSurveyed', width: 18 },
      { header: 'Fields Updated', key: 'fieldsUpdated', width: 16 },
      { header: 'Contact Points', key: 'contactPoints', width: 16 },
      { header: 'Political Points', key: 'politicalPoints', width: 16 },
      { header: 'Demographic Points', key: 'demographicPoints', width: 20 },
      { header: 'Status Points', key: 'statusPoints', width: 16 },
      { header: 'Last Active At', key: 'lastActiveAt', width: 22 },
    ];

    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1E293B' },
    };

    leaderboard.forEach((item) => {
      sheet.addRow({
        rank: item.rank,
        name: item.name,
        mobile: item.mobile,
        role: item.role,
        totalScore: item.totalScore,
        votersSurveyed: item.votersSurveyed,
        fieldsUpdated: item.fieldsUpdated,
        contactPoints: item.contactPoints,
        politicalPoints: item.politicalPoints,
        demographicPoints: item.demographicPoints,
        statusPoints: item.statusPoints,
        lastActiveAt: item.lastActiveAt ? new Date(item.lastActiveAt).toLocaleString() : 'N/A',
      });
    });

    const exportFileName = `volunteer_survey_leaderboard_${Date.now()}.xlsx`;
    const exportPath = path.join(process.cwd(), 'xlsx', exportFileName);
    await workbook.xlsx.writeFile(exportPath);
    return exportPath;
  }
}
