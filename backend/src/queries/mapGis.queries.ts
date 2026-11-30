import { query } from './dbPool';
import { TenantPoolManager } from '../services/pool/tenantPoolManager';

async function executeMapQuery(sqlStr: string, values: any[] = [], tenantDbName?: string | null) {
  if (tenantDbName && tenantDbName.trim()) {
    return await TenantPoolManager.query(tenantDbName.trim(), sqlStr, values);
  }
  return await query(sqlStr, values);
}

export interface MapAnalyticsParams {
  electionId?: string;
  level: 'india' | 'state' | 'pc' | 'ac' | 'booth';
  stateName?: string;
  pcName?: string;
  acName?: string;
  boothId?: string;
  metric?: string;
}

export interface MapElectionItem {
  id: string;
  name: string;
  electionCode: string | null;
  electionType: string;
  electionDate: string;
  countingDate: string | null;
  stateId: string | null;
  pcId: string | null;
  acId: string | null;
  isActive: boolean;
  isDefault: boolean;
  status: string;
}

export class MapGisQueries {
  static async getMapElections(tenantDbName?: string | null): Promise<MapElectionItem[]> {
    const sql = `
      SELECT
        id,
        name,
        election_code AS "electionCode",
        election_type AS "electionType",
        election_date AS "electionDate",
        counting_date AS "countingDate",
        state_id AS "stateId",
        pc_id AS "pcId",
        ac_id AS "acId",
        is_active AS "isActive",
        is_default AS "isDefault",
        status
      FROM elections
      ORDER BY is_default DESC, is_active DESC, election_date DESC NULLS LAST, created_at DESC
    `;
    const res = await executeMapQuery(sql, [], tenantDbName);
    return res.rows;
  }

  static async getMapAnalytics(params: MapAnalyticsParams, tenantDbName?: string | null) {
    const electionId = params.electionId && params.electionId.trim() ? params.electionId.trim() : null;
    const level = params.level || 'india';

    // 1. Resolve Election Metadata (if electionId provided)
    let election: MapElectionItem | null = null;
    if (electionId) {
      const elRes = await executeMapQuery(
        `SELECT
          id,
          name,
          election_code AS "electionCode",
          election_type AS "electionType",
          election_date AS "electionDate",
          counting_date AS "countingDate",
          state_id AS "stateId",
          pc_id AS "pcId",
          ac_id AS "acId",
          is_active AS "isActive",
          is_default AS "isDefault",
          status
        FROM elections
        WHERE id = $1`,
        [electionId],
        tenantDbName
      );
      election = elRes.rows[0] || null;
    }

    const hasResults = Boolean(election);

    // 2. Build Geography Scope Filters
    const voterConditions: string[] = ['(v.is_dead IS NOT TRUE)'];
    const scopeValues: any[] = [];
    let paramIdx = 1;

    if (params.stateName && params.stateName.trim()) {
      voterConditions.push(`LOWER(TRIM(st.name)) = LOWER(TRIM($${paramIdx}))`);
      scopeValues.push(params.stateName.trim());
      paramIdx++;
    }
    if (params.pcName && params.pcName.trim()) {
      voterConditions.push(`LOWER(TRIM(pc.name)) = LOWER(TRIM($${paramIdx}))`);
      scopeValues.push(params.pcName.trim());
      paramIdx++;
    }
    if (params.acName && params.acName.trim()) {
      voterConditions.push(`LOWER(TRIM(ac.name)) = LOWER(TRIM($${paramIdx}))`);
      scopeValues.push(params.acName.trim());
      paramIdx++;
    }
    if (params.boothId && params.boothId.trim()) {
      voterConditions.push(`v.booth_id = $${paramIdx}`);
      scopeValues.push(params.boothId.trim());
      paramIdx++;
    }

    const voterWhere = `WHERE ${voterConditions.join(' AND ')}`;

    // 3. Aggregate Electorate & Geography Counts
    const electorateSql = `
      SELECT
        COUNT(*)::int AS "totalVoters",
        COUNT(DISTINCT v.state_id)::int AS "totalStates",
        COUNT(DISTINCT v.pc_id)::int AS "totalPcs",
        COUNT(DISTINCT v.ac_id)::int AS "totalAcs",
        COUNT(DISTINCT v.booth_id)::int AS "totalBooths"
      FROM voters v
      LEFT JOIN states st ON v.state_id = st.id
      LEFT JOIN parliamentary_constituencies pc ON v.pc_id = pc.id
      LEFT JOIN assembly_constituencies ac ON v.ac_id = ac.id
      ${voterWhere}
    `;
    const electorateRes = await executeMapQuery(electorateSql, scopeValues, tenantDbName);
    const elecRow = electorateRes.rows[0] || {};
    const totalVoters = Number(elecRow.totalVoters || 0);

    // 4. Aggregate Turnout from election_booth_turnout (when election is selected)
    let totalVoted = 0;
    let maleVoted = 0;
    let femaleVoted = 0;
    let otherVoted = 0;
    let turnoutDenom = 0;
    let hasEbtTable = false;

    if (election) {
      const ebtCheck = await executeMapQuery(
        `SELECT to_regclass('public.election_booth_turnout') IS NOT NULL AS exists`,
        [],
        tenantDbName
      );
      hasEbtTable = Boolean(ebtCheck.rows[0]?.exists);
    }

    if (election && hasEbtTable) {
      const turnoutConditions: string[] = ['ebt.election_id = $1'];
      const turnoutValues: any[] = [election.id];
      let tIdx = 2;

      if (params.stateName && params.stateName.trim()) {
        turnoutConditions.push(`LOWER(TRIM(st.name)) = LOWER(TRIM($${tIdx}))`);
        turnoutValues.push(params.stateName.trim());
        tIdx++;
      }
      if (params.pcName && params.pcName.trim()) {
        turnoutConditions.push(`LOWER(TRIM(pc.name)) = LOWER(TRIM($${tIdx}))`);
        turnoutValues.push(params.pcName.trim());
        tIdx++;
      }
      if (params.acName && params.acName.trim()) {
        turnoutConditions.push(`LOWER(TRIM(ac.name)) = LOWER(TRIM($${tIdx}))`);
        turnoutValues.push(params.acName.trim());
        tIdx++;
      }
      if (params.boothId && params.boothId.trim()) {
        turnoutConditions.push(`b.id = $${tIdx}`);
        turnoutValues.push(params.boothId.trim());
        tIdx++;
      }

      const turnoutSql = `
        SELECT
          COALESCE(SUM(ebt.voted_count), 0)::int AS "totalVoted",
          COALESCE(SUM(ebt.male_voted_count), 0)::int AS "maleVoted",
          COALESCE(SUM(ebt.female_voted_count), 0)::int AS "femaleVoted",
          COALESCE(SUM(ebt.other_voted_count), 0)::int AS "otherVoted",
          COALESCE(SUM(ebt.total_voters), 0)::int AS "turnoutVoters"
        FROM election_booth_turnout ebt
        JOIN booths b ON ebt.booth_id = b.id
        LEFT JOIN assembly_constituencies ac ON b.ac_id = ac.id
        LEFT JOIN parliamentary_constituencies pc ON ac.pc_id = pc.id
        LEFT JOIN states st ON pc.state_id = st.id
        WHERE ${turnoutConditions.join(' AND ')}
      `;
      const tRes = await executeMapQuery(turnoutSql, turnoutValues, tenantDbName);
      const tRow = tRes.rows[0] || {};
      totalVoted = Number(tRow.totalVoted || 0);
      maleVoted = Number(tRow.maleVoted || 0);
      femaleVoted = Number(tRow.femaleVoted || 0);
      otherVoted = Number(tRow.otherVoted || 0);
      turnoutDenom = Number(tRow.turnoutVoters || 0);
    }

    const effectiveDenom = turnoutDenom > 0 ? turnoutDenom : totalVoters;
    const turnoutPercentage = effectiveDenom > 0 ? Number(((totalVoted / effectiveDenom) * 100).toFixed(1)) : 0;

    // 5. Aggregate Party Leaning Breakdown from voters + parties
    const partySql = `
      SELECT
        p.id AS "partyId",
        p.name,
        COALESCE(NULLIF(p.abbreviation, ''), p.name) AS "abbreviation",
        COALESCE(NULLIF(p.color, ''), '#64748B') AS "color",
        COUNT(*)::int AS "voterCount"
      FROM voters v
      JOIN parties p ON v.party_id = p.id
      LEFT JOIN states st ON v.state_id = st.id
      LEFT JOIN parliamentary_constituencies pc ON v.pc_id = pc.id
      LEFT JOIN assembly_constituencies ac ON v.ac_id = ac.id
      ${voterWhere}
      GROUP BY p.id, p.name, p.abbreviation, p.color
      ORDER BY "voterCount" DESC
    `;
    const partyRes = await executeMapQuery(partySql, scopeValues, tenantDbName);
    const totalPartyTagged = partyRes.rows.reduce((sum: number, r: any) => sum + Number(r.voterCount || 0), 0);

    const partyBreakdown = partyRes.rows.map((r: any) => ({
      partyId: r.partyId,
      name: r.name,
      abbreviation: r.abbreviation,
      color: r.color,
      voterCount: Number(r.voterCount || 0),
      sharePercentage:
        totalPartyTagged > 0 ? Number(((Number(r.voterCount || 0) / totalPartyTagged) * 100).toFixed(1)) : 0,
    }));

    const leadingParty = partyBreakdown[0] || null;
    const secondParty = partyBreakdown[1] || null;
    const marginPercentage =
      leadingParty && totalPartyTagged > 0
        ? Number((leadingParty.sharePercentage - (secondParty ? secondParty.sharePercentage : 0)).toFixed(1))
        : 0;

    // 6. Child Geo-Unit Features for Map Colouring
    let groupSelect = '';
    let groupBy = '';
    let joinBooths = 'LEFT JOIN booths b ON v.booth_id = b.id';

    if (level === 'india') {
      groupSelect = `
        st.id AS id,
        st.name AS name,
        NULL::text AS "codeOrNumber",
        NULL::text AS "locationBuilding"
      `;
      groupBy = 'st.id, st.name';
    } else if (level === 'state') {
      groupSelect = `
        pc.id AS id,
        pc.name AS name,
        pc.pc_number::text AS "codeOrNumber",
        NULL::text AS "locationBuilding"
      `;
      groupBy = 'pc.id, pc.name, pc.pc_number';
    } else if (level === 'pc') {
      groupSelect = `
        ac.id AS id,
        ac.name AS name,
        ac.ac_number::text AS "codeOrNumber",
        NULL::text AS "locationBuilding"
      `;
      groupBy = 'ac.id, ac.name, ac.ac_number';
    } else {
      groupSelect = `
        b.id AS id,
        b.name AS name,
        b.booth_number::text AS "codeOrNumber",
        b.location_building AS "locationBuilding"
      `;
      groupBy = 'b.id, b.name, b.booth_number, b.location_building';
    }

    const featureTurnoutJoin = election
      ? `LEFT JOIN election_booth_turnout ebt ON ebt.booth_id = v.booth_id AND ebt.election_id = $${paramIdx}`
      : '';
    const featureValues = election ? [...scopeValues, election.id] : [...scopeValues];

    const featureVotedSelect = election
      ? `COALESCE(SUM(DISTINCT CASE WHEN ebt.booth_id IS NOT NULL THEN ebt.voted_count ELSE 0 END), 0)::int`
      : '0';

    const featuresSql = `
      WITH scoped_voters AS (
        SELECT
          ${groupSelect},
          COUNT(v.id)::int AS "totalVoters",
          COUNT(v.party_id)::int AS "taggedVoters"
        FROM voters v
        LEFT JOIN states st ON v.state_id = st.id
        LEFT JOIN parliamentary_constituencies pc ON v.pc_id = pc.id
        LEFT JOIN assembly_constituencies ac ON v.ac_id = ac.id
        ${joinBooths}
        ${voterWhere}
        GROUP BY ${groupBy}
      )
      SELECT * FROM scoped_voters
      WHERE name IS NOT NULL
      ORDER BY "totalVoters" DESC
      LIMIT 600
    `;

    // For booth/election turnout per feature when election is set, compute cleanly per level
    let features: any[] = [];
    if (election && (level === 'ac' || level === 'booth')) {
      const ebtSelectCols = hasEbtTable
        ? `GREATEST(COALESCE(ebt.total_voters, b.total_voters, 0), 0)::int AS "totalVoters",
           COALESCE(ebt.voted_count, 0)::int AS "votedCount",`
        : `GREATEST(COALESCE(b.total_voters, 0), 0)::int AS "totalVoters",
           0::int AS "votedCount",`;
      const ebtJoinClause = hasEbtTable
        ? `LEFT JOIN election_booth_turnout ebt ON ebt.booth_id = b.id AND ebt.election_id = $1`
        : '';
      const boothValues: any[] = [];
      let bIdx = 1;
      const boothWhereParts: string[] = ['1=1'];
      if (hasEbtTable) {
        boothValues.push(election.id);
        bIdx++;
      }
      if (params.stateName) {
        boothWhereParts.push(`LOWER(TRIM(st.name)) = LOWER(TRIM($${bIdx}))`);
        boothValues.push(params.stateName.trim());
        bIdx++;
      }
      if (params.pcName) {
        boothWhereParts.push(`LOWER(TRIM(pc.name)) = LOWER(TRIM($${bIdx}))`);
        boothValues.push(params.pcName.trim());
        bIdx++;
      }
      if (params.acName) {
        boothWhereParts.push(`LOWER(TRIM(ac.name)) = LOWER(TRIM($${bIdx}))`);
        boothValues.push(params.acName.trim());
        bIdx++;
      }

      const boothSql = `
        SELECT
          b.id,
          b.name,
          b.booth_number::text AS "codeOrNumber",
          b.location_building AS "locationBuilding",
          ${ebtSelectCols}
          COALESCE(lp.abbreviation, '') AS "leadingParty",
          COALESCE(lp.color, '#64748B') AS "leadingPartyColor"
        FROM booths b
        LEFT JOIN assembly_constituencies ac ON b.ac_id = ac.id
        LEFT JOIN parliamentary_constituencies pc ON ac.pc_id = pc.id
        LEFT JOIN states st ON pc.state_id = st.id
        ${ebtJoinClause}
        LEFT JOIN LATERAL (
          SELECT COALESCE(NULLIF(p.abbreviation, ''), p.name) AS abbreviation, COALESCE(NULLIF(p.color, ''), '#64748B') AS color
          FROM voters lv
          JOIN parties p ON lv.party_id = p.id
          WHERE lv.booth_id = b.id AND (lv.is_dead IS NOT TRUE)
          GROUP BY p.id, p.abbreviation, p.name, p.color
          ORDER BY COUNT(*) DESC
          LIMIT 1
        ) lp ON TRUE
        WHERE ${boothWhereParts.join(' AND ')}
        ORDER BY b.booth_number ASC NULLS LAST
        LIMIT 500
      `;
      const bRes = await executeMapQuery(boothSql, boothValues, tenantDbName);
      features = bRes.rows.map((r: any) => {
        const tv = Number(r.totalVoters || 0);
        const vc = Number(r.votedCount || 0);
        return {
          ...r,
          turnoutPercentage: tv > 0 ? Number(((vc / tv) * 100).toFixed(1)) : 0,
        };
      });
    } else {
      const fRes = await executeMapQuery(featuresSql, scopeValues, tenantDbName);
      features = fRes.rows.map((r: any) => ({
        ...r,
        votedCount: 0,
        turnoutPercentage: 0,
        leadingParty: leadingParty?.abbreviation || '',
        leadingPartyColor: leadingParty?.color || '#64748B',
      }));
    }

    // Keep unused helper expressions out of runtime
    void featureTurnoutJoin;
    void featureValues;
    void featureVotedSelect;

    const areaBadge =
      level === 'booth'
        ? 'Polling Booth'
        : level === 'ac'
        ? 'Assembly Constituency'
        : level === 'pc'
        ? 'Parliamentary Constituency'
        : level === 'state'
        ? 'State Summary'
        : 'All India';

    const areaTitle = params.acName || params.pcName || params.stateName || 'Republic of India';

    const [savedPcRes, savedAcRes] = await Promise.all([
      executeMapQuery(
        `SELECT DISTINCT LOWER(TRIM(name)) AS name FROM parliamentary_constituencies WHERE name IS NOT NULL AND TRIM(name) <> ''`,
        [],
        tenantDbName
      ),
      executeMapQuery(
        `SELECT DISTINCT LOWER(TRIM(name)) AS name FROM assembly_constituencies WHERE name IS NOT NULL AND TRIM(name) <> ''`,
        [],
        tenantDbName
      ),
    ]);

    return {
      hasResults,
      election,
      summary: {
        areaBadge,
        areaTitle,
        totalVoters,
        totalVoted,
        turnoutPercentage,
        marginPercentage,
        maleVoted,
        femaleVoted,
        otherVoted,
        totalStates: Number(elecRow.totalStates || 0),
        totalPcs: Number(elecRow.totalPcs || 0),
        totalAcs: Number(elecRow.totalAcs || 0),
        totalBooths: Number(elecRow.totalBooths || 0),
        totalPartyTagged,
        leadingParty,
      },
      partyBreakdown,
      features,
      savedConstituencies: {
        pcNames: savedPcRes.rows.map((r: any) => String(r.name)),
        acNames: savedAcRes.rows.map((r: any) => String(r.name)),
      },
    };
  }

  static async searchMapEntities(q: string, tenantDbName?: string | null) {
    const pattern = `%${q.trim()}%`;
    const sql = `
      (
        SELECT
          pc.id,
          'pc'::text AS type,
          pc.name,
          pc.pc_number::text AS number,
          st.name AS "stateName",
          pc.name AS "pcName"
        FROM parliamentary_constituencies pc
        LEFT JOIN states st ON pc.state_id = st.id
        WHERE pc.name ILIKE $1
        ORDER BY pc.name ASC
        LIMIT 6
      )
      UNION ALL
      (
        SELECT
          ac.id,
          'ac'::text AS type,
          ac.name,
          ac.ac_number::text AS number,
          st.name AS "stateName",
          pc.name AS "pcName"
        FROM assembly_constituencies ac
        LEFT JOIN parliamentary_constituencies pc ON ac.pc_id = pc.id
        LEFT JOIN states st ON pc.state_id = st.id
        WHERE ac.name ILIKE $1
        ORDER BY ac.name ASC
        LIMIT 6
      )
      UNION ALL
      (
        SELECT
          b.id,
          'booth'::text AS type,
          b.name,
          b.booth_number::text AS number,
          st.name AS "stateName",
          pc.name AS "pcName"
        FROM booths b
        LEFT JOIN assembly_constituencies ac ON b.ac_id = ac.id
        LEFT JOIN parliamentary_constituencies pc ON ac.pc_id = pc.id
        LEFT JOIN states st ON pc.state_id = st.id
        WHERE b.name ILIKE $1 OR b.booth_number::text ILIKE $1
        ORDER BY b.booth_number ASC
        LIMIT 6
      )
    `;
    const res = await executeMapQuery(sql, [pattern], tenantDbName);
    return res.rows;
  }
}
