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

// Lightweight in-memory TTL cache (30s) to avoid redundant heavy aggregations without external Redis
const ANALYTICS_CACHE = new Map<string, { expiresAt: number; data: any }>();
const ANALYTICS_CACHE_TTL_MS = 30_000;
const ANALYTICS_CACHE_MAX_KEYS = 100;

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

    const cacheKey = [
      tenantDbName || 'master',
      electionId || 'none',
      level,
      (params.stateName || '').trim().toLowerCase(),
      (params.pcName || '').trim().toLowerCase(),
      (params.acName || '').trim().toLowerCase(),
      (params.boothId || '').trim().toLowerCase(),
    ].join('|');

    const cached = ANALYTICS_CACHE.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    const result = await this.computeMapAnalytics(params, tenantDbName);
    if (ANALYTICS_CACHE.size >= ANALYTICS_CACHE_MAX_KEYS) {
      const oldestKey = ANALYTICS_CACHE.keys().next().value;
      if (oldestKey) ANALYTICS_CACHE.delete(oldestKey);
    }
    ANALYTICS_CACHE.set(cacheKey, { expiresAt: Date.now() + ANALYTICS_CACHE_TTL_MS, data: result });
    return result;
  }

  private static async computeMapAnalytics(params: MapAnalyticsParams, tenantDbName?: string | null) {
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

    // 2. Build Geography Scope Filters (used for booth count, turnout, and booth-level queries)
    const scopeValues: any[] = [];
    const geoConditions: string[] = ['1=1'];
    let paramIdx = 1;

    if (params.stateName && params.stateName.trim()) {
      geoConditions.push(`LOWER(TRIM(st.name)) = LOWER(TRIM($${paramIdx}))`);
      scopeValues.push(params.stateName.trim());
      paramIdx++;
    }
    if (params.pcName && params.pcName.trim()) {
      geoConditions.push(`LOWER(TRIM(pc.name)) = LOWER(TRIM($${paramIdx}))`);
      scopeValues.push(params.pcName.trim());
      paramIdx++;
    }
    if (params.acName && params.acName.trim()) {
      geoConditions.push(`LOWER(TRIM(ac.name)) = LOWER(TRIM($${paramIdx}))`);
      scopeValues.push(params.acName.trim());
      paramIdx++;
    }
    if (params.boothId && params.boothId.trim()) {
      geoConditions.push(`b.id = $${paramIdx}`);
      scopeValues.push(params.boothId.trim());
      paramIdx++;
    }

    // 3. Single-Pass Rollup Query over voters (replaces 5 separate full-table scans)
    const rollupSql = `
      SELECT
        st.id AS "stateId",
        st.name AS "stateName",
        pc.id AS "pcId",
        pc.name AS "pcName",
        pc.pc_number::text AS "pcNumber",
        ac.id AS "acId",
        ac.name AS "acName",
        ac.ac_number::text AS "acNumber",
        p.id AS "partyId",
        p.name AS "partyName",
        COALESCE(NULLIF(p.abbreviation, ''), p.name, '') AS "partyAbbr",
        COALESCE(NULLIF(p.color, ''), '#64748B') AS "partyColor",
        COUNT(v.id)::int AS "voterCount"
      FROM voters v
      LEFT JOIN states st ON v.state_id = st.id
      LEFT JOIN parliamentary_constituencies pc ON v.pc_id = pc.id
      LEFT JOIN assembly_constituencies ac ON v.ac_id = ac.id
      LEFT JOIN parties p ON v.party_id = p.id
      WHERE (v.is_dead IS NOT TRUE)
      GROUP BY
        st.id, st.name,
        pc.id, pc.name, pc.pc_number,
        ac.id, ac.name, ac.ac_number,
        p.id, p.name, p.abbreviation, p.color
    `;

    const boothsCountSql = `
      SELECT COUNT(*)::int AS "totalBooths"
      FROM booths b
      LEFT JOIN assembly_constituencies ac ON b.ac_id = ac.id
      LEFT JOIN parliamentary_constituencies pc ON ac.pc_id = pc.id
      LEFT JOIN states st ON pc.state_id = st.id
      WHERE ${geoConditions.join(' AND ')}
    `;

    const [rollupRes, boothsCountRes] = await Promise.all([
      executeMapQuery(rollupSql, [], tenantDbName),
      executeMapQuery(boothsCountSql, scopeValues, tenantDbName),
    ]);
    const masterRollupRows: any[] = rollupRes.rows || [];
    const totalBoothsCount = Number(boothsCountRes.rows[0]?.totalBooths || 0);

    // 4. Aggregate Turnout & Assigned Tenant DBs (when election is selected)
    let totalVoted = 0;
    let maleVoted = 0;
    let femaleVoted = 0;
    let otherVoted = 0;
    let turnoutDenom = 0;
    let hasEbtTable = false;
    let assignedTenantDbs: string[] = [];

    if (election) {
      const ebtCheck = await executeMapQuery(
        `SELECT to_regclass('public.election_booth_turnout') IS NOT NULL AS exists`,
        [],
        tenantDbName
      );
      hasEbtTable = Boolean(ebtCheck.rows[0]?.exists);

      if (!tenantDbName) {
        const tdRes = await executeMapQuery(
          `SELECT DISTINCT t.tenant_db_name AS "dbName"
           FROM tenant_elections te
           JOIN tenants t ON t.id = te.tenant_id
           WHERE te.election_id = $1::uuid
             AND t.status IN ('active', 'ready')
             AND t.tenant_db_name IS NOT NULL`,
          [election.id],
          null
        );
        assignedTenantDbs = (tdRes.rows || []).map((r: any) => String(r.dbName)).filter(Boolean);
      }
    } else if (!tenantDbName) {
      // Without a specific election selected, still aggregate party leanings from active tenants
      const tdRes = await executeMapQuery(
        `SELECT DISTINCT tenant_db_name AS "dbName"
         FROM tenants
         WHERE status IN ('active', 'ready')
           AND tenant_db_name IS NOT NULL`,
        [],
        null
      );
      assignedTenantDbs = (tdRes.rows || []).map((r: any) => String(r.dbName)).filter(Boolean);
    }

    const norm = (val?: string | null) => String(val || '').trim().toLowerCase();

    // If Super Admin has no party-tagged voters in Master DB, merge party-tagged rows from assigned Tenant DBs
    // while preserving Master DB electorate rows for constituencies outside those tenants
    let partyRollupRows: any[] = masterRollupRows;
    if (!tenantDbName && assignedTenantDbs.length > 0 && !masterRollupRows.some((r) => Boolean(r.partyId))) {
      const tenantRollupResults = await Promise.all(
        assignedTenantDbs.map((db) => executeMapQuery(rollupSql, [], db).catch(() => ({ rows: [] })))
      );
      const tRows = tenantRollupResults.flatMap((res) => res.rows || []);
      if (tRows.length > 0) {
        const tenantAcKeys = new Set(tRows.map((r) => norm(r.acName)).filter(Boolean));
        const extraMasterRows = masterRollupRows.filter((r) => !tenantAcKeys.has(norm(r.acName)));
        partyRollupRows = [...tRows, ...extraMasterRows];
      }
    }

    // Filter rollup rows by geography scope in memory
    const sFilter = norm(params.stateName);
    const pFilter = norm(params.pcName);
    const aFilter = norm(params.acName);
    const matchesScope = (r: any) =>
      (!sFilter || norm(r.stateName) === sFilter) &&
      (!pFilter || norm(r.pcName) === pFilter) &&
      (!aFilter || norm(r.acName) === aFilter);

    // Derive electorate & geography counts from single-pass rollup (or booth-level query if boothId is set)
    let totalVoters = 0;
    const stateSet = new Set<string>();
    const pcSet = new Set<string>();
    const acSet = new Set<string>();
    const partyAggMap = new Map<string, { partyId: string; name: string; abbreviation: string; color: string; voterCount: number }>();

    if (params.boothId && params.boothId.trim()) {
      const boothIdVal = params.boothId.trim();
      const singleBoothSql = `
        SELECT
          v.state_id AS "stateId",
          v.pc_id AS "pcId",
          v.ac_id AS "acId",
          p.id AS "partyId",
          p.name AS "partyName",
          COALESCE(NULLIF(p.abbreviation, ''), p.name, '') AS "partyAbbr",
          COALESCE(NULLIF(p.color, ''), '#64748B') AS "partyColor",
          COUNT(v.id)::int AS "voterCount"
        FROM voters v
        LEFT JOIN parties p ON v.party_id = p.id
        WHERE (v.is_dead IS NOT TRUE) AND v.booth_id = $1
        GROUP BY v.state_id, v.pc_id, v.ac_id, p.id, p.name, p.abbreviation, p.color
      `;
      const sbRes = await executeMapQuery(singleBoothSql, [boothIdVal], tenantDbName);
      for (const r of sbRes.rows) {
        const cnt = Number(r.voterCount || 0);
        totalVoters += cnt;
        if (r.stateId) stateSet.add(r.stateId);
        if (r.pcId) pcSet.add(r.pcId);
        if (r.acId) acSet.add(r.acId);
        if (r.partyId) {
          const prev = partyAggMap.get(r.partyId);
          if (prev) prev.voterCount += cnt;
          else partyAggMap.set(r.partyId, { partyId: r.partyId, name: r.partyName, abbreviation: r.partyAbbr, color: r.partyColor, voterCount: cnt });
        }
      }
    } else {
      for (const r of masterRollupRows) {
        if (!matchesScope(r)) continue;
        const cnt = Number(r.voterCount || 0);
        totalVoters += cnt;
        if (r.stateId) stateSet.add(r.stateId);
        if (r.pcId) pcSet.add(r.pcId);
        if (r.acId) acSet.add(r.acId);
      }
      for (const r of partyRollupRows) {
        if (!matchesScope(r) || !r.partyId) continue;
        const cnt = Number(r.voterCount || 0);
        const prev = partyAggMap.get(r.partyId);
        if (prev) prev.voterCount += cnt;
        else partyAggMap.set(r.partyId, { partyId: r.partyId, name: r.partyName, abbreviation: r.partyAbbr, color: r.partyColor, voterCount: cnt });
      }
    }

    if (election && (hasEbtTable || (!tenantDbName && assignedTenantDbs.length > 0))) {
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

      const targetDbs: Array<string | null | undefined> = hasEbtTable ? [tenantDbName] : assignedTenantDbs;
      const tResults = await Promise.all(
        targetDbs.map((db) => executeMapQuery(turnoutSql, turnoutValues, db).catch(() => ({ rows: [] })))
      );
      for (const tRes of tResults) {
        const tRow = tRes.rows[0] || {};
        totalVoted += Number(tRow.totalVoted || 0);
        maleVoted += Number(tRow.maleVoted || 0);
        femaleVoted += Number(tRow.femaleVoted || 0);
        otherVoted += Number(tRow.otherVoted || 0);
        turnoutDenom += Number(tRow.turnoutVoters || 0);
      }
    }

    const effectiveDenom = turnoutDenom > 0 ? turnoutDenom : totalVoters;
    const turnoutPercentage = effectiveDenom > 0 ? Number(((totalVoted / effectiveDenom) * 100).toFixed(1)) : 0;

    // 5. Party Leaning Breakdown (already aggregated from single-pass rollup)
    const partyRows = Array.from(partyAggMap.values()).sort((a, b) => b.voterCount - a.voterCount);
    const totalPartyTagged = partyRows.reduce((sum, r) => sum + r.voterCount, 0);

    const partyBreakdown = partyRows.map((r) => ({
      partyId: r.partyId,
      name: r.name,
      abbreviation: r.abbreviation,
      color: r.color,
      voterCount: r.voterCount,
      sharePercentage:
        totalPartyTagged > 0 ? Number(((r.voterCount / totalPartyTagged) * 100).toFixed(1)) : 0,
    }));

    const leadingParty = partyBreakdown[0] || null;
    const secondParty = partyBreakdown[1] || null;
    const marginPercentage =
      leadingParty && totalPartyTagged > 0
        ? Number((leadingParty.sharePercentage - (secondParty ? secondParty.sharePercentage : 0)).toFixed(1))
        : 0;

    // 6. Child Geo-Unit Features for Map Colouring (derived from rollup for india/state/pc; boothSql for ac/booth)
    let features: any[] = [];
    if (level === 'ac' || level === 'booth') {
      const hasEbtForBooth = Boolean(election && hasEbtTable);
      const ebtSelectCols = hasEbtForBooth
        ? `GREATEST(COALESCE(ebt.total_voters, b.total_voters, 0), 0)::int AS "totalVoters",
           COALESCE(ebt.voted_count, 0)::int AS "votedCount",`
        : `GREATEST(COALESCE(b.total_voters, 0), 0)::int AS "totalVoters",
           0::int AS "votedCount",`;
      const ebtJoinClause = hasEbtForBooth
        ? `LEFT JOIN election_booth_turnout ebt ON ebt.booth_id = b.id AND ebt.election_id = $1`
        : '';
      const boothValues: any[] = [];
      let bIdx = 1;
      const boothWhereParts: string[] = ['1=1'];
      if (hasEbtForBooth && election) {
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
        LIMIT 1000
      `;
      const bRes = await executeMapQuery(boothSql, boothValues, tenantDbName);
      const boothTurnoutLookup = new Map<string, { voted: number; voters: number }>();
      const boothLeaningLookup = new Map<string, { party: string; color: string }>();

      if (!tenantDbName && assignedTenantDbs.length > 0) {
        const tenantQueries: Promise<void>[] = [];

        if (election && !hasEbtTable) {
          tenantQueries.push(
            Promise.all(
              assignedTenantDbs.map((db) =>
                executeMapQuery(
                  `SELECT booth_id AS "boothId", COALESCE(voted_count, 0)::int AS voted, COALESCE(total_voters, 0)::int AS voters
                   FROM election_booth_turnout
                   WHERE election_id = $1`,
                  [election.id],
                  db
                ).catch(() => ({ rows: [] }))
              )
            ).then((results) => {
              for (const res of results) {
                for (const row of res.rows) {
                  if (!row.boothId) continue;
                  const prev = boothTurnoutLookup.get(row.boothId) || { voted: 0, voters: 0 };
                  boothTurnoutLookup.set(row.boothId, {
                    voted: prev.voted + Number(row.voted || 0),
                    voters: Math.max(prev.voters, Number(row.voters || 0)),
                  });
                }
              }
            })
          );
        }

        // Fetch per-booth leading party from assigned Tenant DBs if Master DB has no party tags on these booths
        const masterHasBoothParty = bRes.rows.some((r: any) => Boolean(r.leadingParty));
        if (!masterHasBoothParty) {
          tenantQueries.push(
            Promise.all(
              assignedTenantDbs.map((db) =>
                executeMapQuery(
                  `SELECT DISTINCT ON (lv.booth_id)
                     lv.booth_id AS "boothId",
                     COALESCE(NULLIF(p.abbreviation, ''), p.name) AS "leadingParty",
                     COALESCE(NULLIF(p.color, ''), '#64748B') AS "leadingPartyColor"
                   FROM voters lv
                   JOIN parties p ON lv.party_id = p.id
                   WHERE lv.booth_id IS NOT NULL AND (lv.is_dead IS NOT TRUE)
                   GROUP BY lv.booth_id, p.id, p.abbreviation, p.name, p.color
                   ORDER BY lv.booth_id, COUNT(*) DESC`,
                  [],
                  db
                ).catch(() => ({ rows: [] }))
              )
            ).then((results) => {
              for (const res of results) {
                for (const row of res.rows) {
                  if (row.boothId && row.leadingParty && !boothLeaningLookup.has(row.boothId)) {
                    boothLeaningLookup.set(row.boothId, {
                      party: String(row.leadingParty),
                      color: String(row.leadingPartyColor || '#64748B'),
                    });
                  }
                }
              }
            })
          );
        }

        if (tenantQueries.length > 0) {
          await Promise.all(tenantQueries);
        }
      }

      features = bRes.rows.map((r: any) => {
        const tOverride = boothTurnoutLookup.get(r.id);
        const lOverride = boothLeaningLookup.get(r.id);
        const tv = tOverride && tOverride.voters > 0 ? tOverride.voters : Number(r.totalVoters || 0);
        const vc = tOverride ? tOverride.voted : Number(r.votedCount || 0);
        return {
          ...r,
          totalVoters: tv,
          votedCount: vc,
          turnoutPercentage: tv > 0 ? Number(((vc / tv) * 100).toFixed(1)) : 0,
          leadingParty: r.leadingParty || lOverride?.party || '',
          leadingPartyColor: r.leadingParty ? r.leadingPartyColor : (lOverride?.color || '#64748B'),
        };
      });
    } else {
      // Derive child features directly from single-pass rollup (zero extra SQL)
      const childMap = new Map<string, { id: string; name: string; codeOrNumber: string | null; locationBuilding: string | null; totalVoters: number; taggedVoters: number }>();
      for (const r of masterRollupRows) {
        if (!matchesScope(r)) continue;
        let fId: string | null = null;
        let fName: string | null = null;
        let fCode: string | null = null;
        if (level === 'india') {
          fId = r.stateId;
          fName = r.stateName;
        } else if (level === 'state') {
          fId = r.pcId;
          fName = r.pcName;
          fCode = r.pcNumber || null;
        } else {
          fId = r.acId;
          fName = r.acName;
          fCode = r.acNumber || null;
        }
        if (!fName) continue;
        const mapKey = fId || fName;
        const cnt = Number(r.voterCount || 0);
        const existing = childMap.get(mapKey);
        if (existing) {
          existing.totalVoters += cnt;
          if (r.partyId) existing.taggedVoters += cnt;
        } else {
          childMap.set(mapKey, {
            id: mapKey,
            name: fName,
            codeOrNumber: fCode,
            locationBuilding: null,
            totalVoters: cnt,
            taggedVoters: r.partyId ? cnt : 0,
          });
        }
      }
      features = Array.from(childMap.values())
        .sort((a, b) => b.totalVoters - a.totalVoters)
        .slice(0, 600)
        .map((r) => ({
          ...r,
          votedCount: 0,
          turnoutPercentage: 0,
          leadingParty: leadingParty?.abbreviation || '',
          leadingPartyColor: leadingParty?.color || '#64748B',
        }));
    }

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

    const [savedPcRes, savedAcRes, partiesRes] = await Promise.all([
      executeMapQuery(
        `SELECT DISTINCT LOWER(TRIM(name)) AS name FROM parliamentary_constituencies WHERE name IS NOT NULL AND TRIM(name) <> ''`,
        [],
        tenantDbName
      ),
      executeMapQuery(
        `SELECT DISTINCT
          LOWER(TRIM(ac.name)) AS name,
          CASE
            WHEN st.name IS NOT NULL AND ac.ac_number IS NOT NULL
            THEN LOWER(TRIM(st.name)) || '|' || ac.ac_number::text
            ELSE NULL
          END AS "stateAcKey"
        FROM assembly_constituencies ac
        LEFT JOIN parliamentary_constituencies pc ON ac.pc_id = pc.id
        LEFT JOIN states st ON pc.state_id = st.id
        WHERE ac.name IS NOT NULL AND TRIM(ac.name) <> ''`,
        [],
        tenantDbName
      ),
      executeMapQuery(
        `SELECT name, COALESCE(NULLIF(abbreviation, ''), name) AS abbreviation, COALESCE(color, '#64748b') AS color FROM parties WHERE color IS NOT NULL ORDER BY name ASC`,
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
        totalStates: stateSet.size,
        totalPcs: pcSet.size,
        totalAcs: acSet.size,
        totalBooths: totalBoothsCount,
        totalPartyTagged,
        leadingParty,
      },
      partyBreakdown,
      features,
      savedConstituencies: {
        pcNames: savedPcRes.rows.map((r: any) => String(r.name)),
        acNames: Array.from(new Set(savedAcRes.rows.map((r: any) => String(r.name)))),
        acKeys: Array.from(new Set(savedAcRes.rows.map((r: any) => r.stateAcKey).filter(Boolean))) as string[],
      },
      parties: partiesRes.rows.map((r: any) => ({
        name: String(r.name),
        abbreviation: String(r.abbreviation),
        color: String(r.color),
      })),
      ...(await (async () => {
        const needPc = level === 'india' || level === 'state' || level === 'pc';
        const needAc = true;

        // Build pcRows and acRows directly from single-pass partyRollupRows (zero extra voter scans!)
        const pcRows: any[] = needPc
          ? partyRollupRows
              .filter((r) => r.pcName)
              .map((r) => ({
                key: String(r.pcName).trim().toLowerCase(),
                totalVoters: Number(r.voterCount || 0),
                party: r.partyId ? String(r.partyAbbr || r.partyName || '') : '',
                partyVoters: r.partyId ? Number(r.voterCount || 0) : 0,
              }))
          : [];

        const acRows: any[] = needAc
          ? partyRollupRows
              .filter((r) => r.acName)
              .map((r) => ({
                key: String(r.acName).trim().toLowerCase(),
                stateAcKey:
                  r.stateName && r.acNumber
                    ? `${String(r.stateName).trim().toLowerCase()}|${r.acNumber}`
                    : null,
                totalVoters: Number(r.voterCount || 0),
                party: r.partyId ? String(r.partyAbbr || r.partyName || '') : '',
                partyVoters: r.partyId ? Number(r.voterCount || 0) : 0,
              }))
          : [];

        // Compute real per-PC and per-AC turnout from election_booth_turnout when available
        const pcTurnoutMap = new Map<string, { voted: number; voters: number }>();
        const acTurnoutMap = new Map<string, { voted: number; voters: number }>();
        const turnoutDbs: Array<string | null | undefined> = hasEbtTable
          ? [tenantDbName]
          : (!tenantDbName && assignedTenantDbs.length > 0 ? assignedTenantDbs : []);

        if (election && turnoutDbs.length > 0 && (needPc || needAc)) {
          const perConstTurnoutSql = `
            SELECT
              LOWER(TRIM(pc.name)) AS "pcKey",
              LOWER(TRIM(ac.name)) AS "acKey",
              CASE WHEN st.name IS NOT NULL AND ac.ac_number IS NOT NULL THEN LOWER(TRIM(st.name)) || '|' || ac.ac_number::text ELSE NULL END AS "stateAcKey",
              COALESCE(SUM(ebt.voted_count), 0)::int AS voted,
              COALESCE(SUM(ebt.total_voters), 0)::int AS voters
            FROM election_booth_turnout ebt
            JOIN booths b ON ebt.booth_id = b.id
            LEFT JOIN assembly_constituencies ac ON b.ac_id = ac.id
            LEFT JOIN parliamentary_constituencies pc ON ac.pc_id = pc.id
            LEFT JOIN states st ON pc.state_id = st.id
            WHERE ebt.election_id = $1
            GROUP BY LOWER(TRIM(pc.name)), LOWER(TRIM(ac.name)), st.name, ac.ac_number
          `;
          const perConstResults = await Promise.all(
            turnoutDbs.map((db) => executeMapQuery(perConstTurnoutSql, [election.id], db).catch(() => ({ rows: [] })))
          );
          for (const res of perConstResults) {
            for (const r of res.rows) {
              const voted = Number(r.voted || 0);
              const voters = Number(r.voters || 0);
              if (r.pcKey) {
                const prev = pcTurnoutMap.get(r.pcKey) || { voted: 0, voters: 0 };
                pcTurnoutMap.set(r.pcKey, { voted: prev.voted + voted, voters: prev.voters + voters });
              }
              if (r.acKey) {
                const prev = acTurnoutMap.get(r.acKey) || { voted: 0, voters: 0 };
                acTurnoutMap.set(r.acKey, { voted: prev.voted + voted, voters: prev.voters + voters });
              }
              if (r.stateAcKey) {
                const prev = acTurnoutMap.get(r.stateAcKey) || { voted: 0, voters: 0 };
                acTurnoutMap.set(r.stateAcKey, { voted: prev.voted + voted, voters: prev.voters + voters });
              }
            }
          }
        }

        const buildMetricMap = (rows: any[], includeStateKey = false) => {
          const grouped = new Map<string, { totalVoters: number; tagged: number; parties: Array<{ party: string; count: number }>; altKey?: string }>();
          for (const r of rows) {
            const k = String(r.key || '').trim();
            if (!k) continue;
            if (!grouped.has(k)) {
              grouped.set(k, { totalVoters: 0, tagged: 0, parties: [], altKey: r.stateAcKey || undefined });
            }
            const g = grouped.get(k)!;
            g.totalVoters += Number(r.totalVoters || 0);
            const pv = Number(r.partyVoters || 0);
            if (r.party && pv > 0) {
              g.tagged += pv;
              g.parties.push({ party: String(r.party), count: pv });
            }
          }
          const out: Record<string, { totalVoters: number; votedCount: number; turnoutPct: number; winningParty: string; voteSharePct: number; marginPct: number }> = {};
          for (const [k, g] of grouped.entries()) {
            g.parties.sort((a, b) => b.count - a.count);
            const top = g.parties[0];
            const second = g.parties[1];
            const topShare = top && g.tagged > 0 ? Number(((top.count / g.tagged) * 100).toFixed(1)) : 0;
            const secondShare = second && g.tagged > 0 ? Number(((second.count / g.tagged) * 100).toFixed(1)) : 0;
            const tInfo = includeStateKey
              ? (acTurnoutMap.get(k) || (g.altKey ? acTurnoutMap.get(g.altKey) : undefined))
              : pcTurnoutMap.get(k);
            const constVoted = tInfo ? tInfo.voted : 0;
            const constDenom = tInfo && tInfo.voters > 0 ? tInfo.voters : g.totalVoters;
            const constTurnoutPct = constDenom > 0 && constVoted > 0
              ? Number(((constVoted / constDenom) * 100).toFixed(1))
              : 0;
            const item = {
              totalVoters: g.totalVoters,
              votedCount: constVoted,
              turnoutPct: constTurnoutPct,
              winningParty: top ? top.party : '',
              voteSharePct: topShare,
              marginPct: top ? Number((topShare - secondShare).toFixed(1)) : 0,
            };
            out[k] = item;
            if (includeStateKey && g.altKey) out[g.altKey] = item;
          }
          return out;
        };

        return {
          pcMetrics: buildMetricMap(pcRows, false),
          acMetrics: buildMetricMap(acRows, true),
        };
      })()),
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
