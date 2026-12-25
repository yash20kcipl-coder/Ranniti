import { query, dbPool } from './dbPool';
import { logger } from '../utils/logger';
import { getTenantDbPool } from '../utils/tenantDbProvisioner';
import { normalizeRelation } from '../utils/relationNormalizer';
import { TenantPoolManager } from '../services/pool/tenantPoolManager';
import { autoLinkVolunteersByEpic } from '../utils/volunteerVoterLink';
import { MasterAutoSyncService } from '../services/sync/masterAutoSync.service';
import { formatTitleCase, formatPersonName, formatAddressCase, normalizeVoterStatus } from '../utils/textUtils';
import { syncBoothTotalVoters, syncTenantTotalVoters, invalidateTenantDashboardCache } from '../utils/boothCountSync';
import { Voter, VoterFilterParams, VoterStats, InfluencerOption, FamilyCandidateParams, SocialCandidateParams, SocietyGroupItem, VoterTag } from '../models/voter.model';

const VALID_VOTER_TAGS: ReadonlySet<VoterTag> = new Set(['booth_team', 'village_leader']);

function toVoterTags(val: any): VoterTag[] {
  if (!val) return [];
  const rawList = Array.isArray(val)
    ? val
    : typeof val === 'string'
      ? val.split(',').map((s) => s.trim())
      : [];
  const unique = new Set<VoterTag>();
  for (const item of rawList) {
    if (typeof item === 'string' && VALID_VOTER_TAGS.has(item as VoterTag)) {
      unique.add(item as VoterTag);
    }
  }
  return Array.from(unique);
}

async function executeVoterQuery(sqlStr: string, queryValues: any[] = [], tenantDbName?: string | null) {
  if (tenantDbName && tenantDbName.trim()) {
    return await TenantPoolManager.query(tenantDbName.trim(), sqlStr, queryValues);
  }
  return await query(sqlStr, queryValues);
}

function toNullableUuid(val: any): string | null {
  if (val === undefined || val === null) return null;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed || trimmed === '' || trimmed === 'null' || trimmed === 'undefined') return null;
    return trimmed;
  }
  return null;
}

function toNullableInt(val: any): number | null {
  if (val === undefined || val === null || val === '') return null;
  const num = parseInt(String(val), 10);
  return isNaN(num) ? null : num;
}

function toNullableUpper(val: any): string | null {
  if (val === undefined || val === null) return null;
  const s = String(val).trim().toUpperCase();
  return s === '' ? null : s;
}

function toNullableLower(val: any): string | null {
  if (val === undefined || val === null) return null;
  const s = String(val).trim().toLowerCase();
  return s === '' ? null : s;
}

function toNullableFormatted(val: any, formatter: (s?: string | null) => string): string | null {
  if (val === undefined || val === null) return null;
  const formatted = formatter(String(val));
  return formatted === '' ? null : formatted;
}

function toNullableDate(val: any): string | null {
  if (val === undefined || val === null || val === '') return null;
  return String(val);
}

function toNullableString(val: any): string | null {
  if (val === undefined || val === null) return null;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed === '' ? null : trimmed;
  }
  return String(val);
}

function toSocialScope(val: any): 'booth' | 'ac' | null {
  if (val === 'ac') return 'ac';
  if (val === 'booth' || val === true) return 'booth';
  return null;
}

function toNullableBool(val: any): boolean | null {
  if (val === undefined || val === null || val === '') return null;
  if (typeof val === 'boolean') return val;
  if (val === 'true' || val === 1 || val === '1') return true;
  if (val === 'false' || val === 0 || val === '0') return false;
  return Boolean(val);
}

const STANDALONE_HONORIFICS = new Set([
  'bhai', 'ben', 'kumar', 'kumari', 'lal', 'ji', 'shri', 'sri', 'smt', 'mr', 'mrs', 'ms', 'dr',
  'ભાઈ', 'ભાઇ', 'બેન', 'કુમાર', 'કુમારી', 'લાલ', 'જી', 'શ્રી',
]);

const GUJARATI_SCRIPT_RE = /[\u0A80-\u0AFF]/;
const ENG_NAME_SUFFIX_RE = /(?:bhai|ben|kumar|kumari|lal|sinh|ji)$/i;
const GUJ_NAME_SUFFIX_RE = /(?:ભાઈ|ભાઇ|બેન|કુમાર|કુમારી|લાલ|જી)$/;

function normalizeSearchToken(token: string): string {
  if (GUJARATI_SCRIPT_RE.test(token)) {
    const stripped = token.replace(GUJ_NAME_SUFFIX_RE, '');
    return stripped.length >= 3 ? stripped : token;
  }
  const stripped = token.replace(ENG_NAME_SUFFIX_RE, '');
  return stripped.length >= 3 ? stripped : token;
}

export interface VoterSearchOptions {
  includeMiddleNames?: boolean;
  includeGuardianName?: boolean;
  includeSerialNo?: boolean;
  extraColumns?: string[];
}

export interface VoterSearchResult {
  clause: string;
  values: any[];
  nextParamIndex: number;
  tokens: string[];
  isTextNameSearch: boolean;
  isFuzzyEligible: boolean;
}

/**
 * Builds a relevance-ranking SQL CASE expression for name searches.
 * Call this AFTER all WHERE conditions are appended so parameter indices never collide.
 */
export function buildVoterSearchRank(
  tokens: string[],
  tableAlias: string = '',
  startParamIndex: number
): { rankExpr: string; rankParams: any[] } | null {
  if (!tokens || tokens.length === 0) return null;
  const prefix = tableAlias ? `${tableAlias}.` : '';
  let pIdx = startParamIndex;

  if (tokens.length >= 2) {
    const firstRaw = tokens[0];
    const lastRaw = tokens[tokens.length - 1];
    const pFirstExact = pIdx++;
    const pLastExact = pIdx++;
    const pFirstPref = pIdx++;
    const pLastPref = pIdx++;
    const isGujQuery = GUJARATI_SCRIPT_RE.test(firstRaw) || GUJARATI_SCRIPT_RE.test(lastRaw);
    const fnCol = isGujQuery ? `${prefix}first_name` : `${prefix}eng_first_name`;
    const snCol = isGujQuery ? `${prefix}surname` : `${prefix}eng_surname`;

    return {
      rankExpr: `CASE
        WHEN (LOWER(COALESCE(${fnCol}, '')) = $${pFirstExact} AND LOWER(COALESCE(${snCol}, '')) = $${pLastExact})
          OR (LOWER(COALESCE(${fnCol}, '')) = $${pLastExact} AND LOWER(COALESCE(${snCol}, '')) = $${pFirstExact}) THEN 0
        WHEN (${fnCol} ILIKE $${pFirstPref} AND ${snCol} ILIKE $${pLastPref})
          OR (${fnCol} ILIKE $${pLastPref} AND ${snCol} ILIKE $${pFirstPref}) THEN 1
        WHEN (${fnCol} ILIKE $${pFirstPref} OR ${snCol} ILIKE $${pLastPref}) THEN 2
        ELSE 3
      END`,
      rankParams: [firstRaw.toLowerCase(), lastRaw.toLowerCase(), `${firstRaw}%`, `${lastRaw}%`],
    };
  }

  const only = tokens[0];
  const pExact = pIdx++;
  const pPref = pIdx++;
  const isGujQuery = GUJARATI_SCRIPT_RE.test(only);
  const fnCol = isGujQuery ? `${prefix}first_name` : `${prefix}eng_first_name`;
  const snCol = isGujQuery ? `${prefix}surname` : `${prefix}eng_surname`;

  return {
    rankExpr: `CASE
      WHEN LOWER(COALESCE(${fnCol}, '')) = $${pExact}
        OR LOWER(COALESCE(${snCol}, '')) = $${pExact}
        OR LOWER(COALESCE(${prefix}epic_no, '')) = $${pExact} THEN 0
      WHEN ${fnCol} ILIKE $${pPref}
        OR ${snCol} ILIKE $${pPref}
        OR ${prefix}epic_no ILIKE $${pPref} THEN 1
      ELSE 2
    END`,
    rankParams: [only.toLowerCase(), `${only}%`],
  };
}

function tokenizeNameSearch(raw: string): string[] {
  const parts = raw
    .trim()
    .replace(/[,;()]+/g, ' ')
    .split(/\s+/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length === 0) return [];

  // Drop standalone honorific filler words (e.g. "Dinesh bhai Jodhani" -> ["Dinesh", "Jodhani"])
  // only when at least one substantive token remains.
  const withoutHonorifics = parts.filter((p) => !STANDALONE_HONORIFICS.has(p.toLowerCase()));
  const chosen = withoutHonorifics.length > 0 ? withoutHonorifics : parts;

  // Deduplicate after normalization and cap at 5 tokens to keep SQL plans tight and fast.
  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const part of chosen) {
    const norm = normalizeSearchToken(part);
    const key = norm.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      normalized.push(norm);
    }
    if (normalized.length >= 5) break;
  }
  return normalized;
}

export function buildVoterSearchCondition(
  rawSearch: string,
  tableAlias: string = '',
  paramIndex: number,
  options: VoterSearchOptions = {}
): VoterSearchResult {
  const trimmed = rawSearch.trim();
  const prefix = tableAlias ? `${tableAlias}.` : '';
  const includeMiddle = options.includeMiddleNames !== false;
  const includeGuardian = options.includeGuardianName !== false;
  const extraCols = (options.extraColumns || []).map((c) => (c.includes('.') ? c : `${prefix}${c}`));

  // 1. Check for 10-digit mobile number (e.g. "9876543210", "+919876543210", "919876543210")
  const cleanDigits = trimmed.replace(/\D/g, '');
  const tenDigitMatch = cleanDigits.length >= 10 ? cleanDigits.slice(-10) : null;
  if (tenDigitMatch && /^[6-9]\d{9}$/.test(tenDigitMatch) && cleanDigits.length <= 12) {
    return {
      clause: `(${prefix}mobile_no IS NOT NULL AND LENGTH(REGEXP_REPLACE(${prefix}mobile_no, '\\D', '', 'g')) >= 10 AND RIGHT(REGEXP_REPLACE(${prefix}mobile_no, '\\D', '', 'g'), 10) = $${paramIndex})`,
      values: [tenDigitMatch],
      nextParamIndex: paramIndex + 1,
      tokens: [],
      isTextNameSearch: false,
      isFuzzyEligible: false,
    };
  }

  // 2. Check for EPIC identifier pattern (e.g. ABC1234567, GJ/24/172/204418, TEST_XYZ99)
  const isEpicPattern = /^(TEST_[A-Za-z0-9_]+|[A-Za-z]{2,5}\d{3,10}|[A-Za-z]{2}\/\d{2}\/\d{2,3}\/\d{4,8})$/i.test(trimmed);
  if (isEpicPattern) {
    return {
      clause: `(${prefix}epic_no ILIKE $${paramIndex})`,
      values: [`%${trimmed}%`],
      nextParamIndex: paramIndex + 1,
      tokens: [],
      isTextNameSearch: false,
      isFuzzyEligible: false,
    };
  }

  // 3. Check for purely numeric input (house number, serial number, partial phone)
  if (/^\d+$/.test(trimmed)) {
    const serialClause = options.includeSerialNo ? ` OR ${prefix}serial_no::text ILIKE $${paramIndex}` : '';
    const extraNumericClause = extraCols.length > 0 ? ` OR ${extraCols.map((c) => `${c} ILIKE $${paramIndex}`).join(' OR ')}` : '';
    return {
      clause: `(${prefix}house_no ILIKE $${paramIndex} OR ${prefix}mobile_no ILIKE $${paramIndex} OR ${prefix}epic_no ILIKE $${paramIndex}${serialClause}${extraNumericClause})`,
      values: [`%${trimmed}%`],
      nextParamIndex: paramIndex + 1,
      tokens: [],
      isTextNameSearch: false,
      isFuzzyEligible: false,
    };
  }

  // 4. Smart multi-token textual search (trigram-backed, script-routed, suffix-normalized)
  const tokens = tokenizeNameSearch(trimmed);
  if (tokens.length === 0) {
    return {
      clause: '1=1',
      values: [],
      nextParamIndex: paramIndex,
      tokens: [],
      isTextNameSearch: false,
      isFuzzyEligible: false,
    };
  }

  const isSingleToken = tokens.length === 1;
  const values: any[] = [];
  const tokenClauses: string[] = [];
  let pIdx = paramIndex;

  for (const tok of tokens) {
    const isGuj = GUJARATI_SCRIPT_RE.test(tok);
    const pattern = tok.length < 3 ? `${tok}%` : `%${tok}%`;
    const colChecks: string[] = [];

    if (isGuj) {
      colChecks.push(`${prefix}first_name ILIKE $${pIdx}`, `${prefix}surname ILIKE $${pIdx}`);
      if (includeMiddle) colChecks.push(`${prefix}middle_name ILIKE $${pIdx}`);
      if (includeGuardian) colChecks.push(`${prefix}guardian_name ILIKE $${pIdx}`);
      if (isSingleToken) colChecks.push(`${prefix}house_no ILIKE $${pIdx}`);
    } else {
      colChecks.push(`${prefix}eng_first_name ILIKE $${pIdx}`, `${prefix}eng_surname ILIKE $${pIdx}`);
      if (includeMiddle) colChecks.push(`${prefix}eng_middle_name ILIKE $${pIdx}`);
      if (includeGuardian) colChecks.push(`${prefix}guardian_name ILIKE $${pIdx}`);
      if (isSingleToken) {
        colChecks.push(`${prefix}epic_no ILIKE $${pIdx}`, `${prefix}house_no ILIKE $${pIdx}`);
        if (/\d/.test(tok)) colChecks.push(`${prefix}mobile_no ILIKE $${pIdx}`);
      }
    }

    for (const extraCol of extraCols) {
      colChecks.push(`${extraCol} ILIKE $${pIdx}`);
    }

    tokenClauses.push(`(${colChecks.join(' OR ')})`);
    values.push(pattern);
    pIdx++;
  }

  const isFuzzyEligible = tokens.some((t) => t.length >= 3);

  return {
    clause: tokenClauses.length === 1 ? tokenClauses[0] : `(${tokenClauses.join(' AND ')})`,
    values,
    nextParamIndex: pIdx,
    tokens,
    isTextNameSearch: true,
    isFuzzyEligible,
  };
}

/**
 * Builds a GIN-trigram-indexed fuzzy fallback query using PostgreSQL pg_trgm `%` operator.
 * Intended to run only when exact multi-token ILIKE matching returns 0 rows.
 */
export function buildFuzzyVoterSearchCondition(
  tokens: string[],
  tableAlias: string = '',
  paramIndex: number
): { clause: string; values: any[]; nextParamIndex: number; scoreExpr: string; scoreParams: any[] } | null {
  const usable = tokens.filter((t) => t.length >= 3).slice(0, 4);
  if (usable.length === 0) return null;

  const prefix = tableAlias ? `${tableAlias}.` : '';
  const values: any[] = [];
  const clauses: string[] = [];
  const scoreTerms: string[] = [];
  let pIdx = paramIndex;

  for (const tok of usable) {
    const isGuj = GUJARATI_SCRIPT_RE.test(tok);
    if (isGuj) {
      clauses.push(
        `(${prefix}first_name % $${pIdx} OR ${prefix}surname % $${pIdx} OR ${prefix}middle_name % $${pIdx} OR ${prefix}guardian_name % $${pIdx})`
      );
      scoreTerms.push(
        `GREATEST(COALESCE(similarity(${prefix}first_name, $${pIdx}), 0), COALESCE(similarity(${prefix}surname, $${pIdx}), 0), COALESCE(similarity(${prefix}middle_name, $${pIdx}), 0), COALESCE(similarity(${prefix}guardian_name, $${pIdx}), 0))`
      );
    } else {
      clauses.push(
        `(${prefix}eng_first_name % $${pIdx} OR ${prefix}eng_surname % $${pIdx} OR ${prefix}eng_middle_name % $${pIdx} OR ${prefix}guardian_name % $${pIdx})`
      );
      scoreTerms.push(
        `GREATEST(COALESCE(similarity(${prefix}eng_first_name, $${pIdx}), 0), COALESCE(similarity(${prefix}eng_surname, $${pIdx}), 0), COALESCE(similarity(${prefix}eng_middle_name, $${pIdx}), 0), COALESCE(similarity(${prefix}guardian_name, $${pIdx}), 0))`
      );
    }
    values.push(tok);
    pIdx++;
  }

  return {
    clause: clauses.length === 1 ? clauses[0] : `(${clauses.join(' AND ')})`,
    values,
    nextParamIndex: pIdx,
    scoreExpr: `(${scoreTerms.join(' + ')})`,
    scoreParams: [], // Reuses the same $pIdx values already bound in WHERE
  };
}

export class VoterQueries {
  static async getVoters(params: VoterFilterParams): Promise<{
    data: Voter[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const page = Math.max(1, params.page || 1);
    const limit = Math.max(1, Math.min(500, params.limit || 25));
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    let searchResult: VoterSearchResult | null = null;
    let searchConditionIdx = -1;
    if (params.search && params.search.trim()) {
      searchResult = buildVoterSearchCondition(params.search, 'v', paramIndex);
      searchConditionIdx = conditions.length;
      conditions.push(searchResult.clause);
      values.push(...searchResult.values);
      paramIndex = searchResult.nextParamIndex;
    }

    if (params.boothId && params.boothId !== 'All' && params.boothId !== 'all') {
      conditions.push(`v.booth_id = $${paramIndex}`);
      values.push(params.boothId);
      paramIndex++;
    } else if (params.boothIds && params.boothIds.length > 0) {
      conditions.push(`v.booth_id = ANY($${paramIndex}::uuid[])`);
      values.push(params.boothIds);
      paramIndex++;
    }

    if (params.acId && params.acId !== 'All' && params.acId !== 'all') {
      conditions.push(`v.ac_id = $${paramIndex}`);
      values.push(params.acId);
      paramIndex++;
    } else if (params.acIds && params.acIds.length > 0) {
      conditions.push(`v.ac_id = ANY($${paramIndex}::uuid[])`);
      values.push(params.acIds);
      paramIndex++;
    }

    if (params.pcId && params.pcId !== 'All' && params.pcId !== 'all') {
      conditions.push(`v.pc_id = $${paramIndex}`);
      values.push(params.pcId);
      paramIndex++;
    }


    if (params.gender && params.gender.toLowerCase() !== 'all') {
      conditions.push(`LOWER(v.gender) = LOWER($${paramIndex})`);
      values.push(params.gender);
      paramIndex++;
    }


    const rawStatus = (params.status || (params as any).isVoted || '').toString().trim().toLowerCase();
    if (rawStatus && rawStatus !== 'all') {
      if (rawStatus === 'voted') {
        conditions.push(`LOWER(v.status) = 'voted'`);
      } else if (rawStatus === 'not_voted') {
        conditions.push(`(v.status IS NULL OR LOWER(v.status) != 'voted')`);
      } else {
        conditions.push(`LOWER(v.status) = LOWER($${paramIndex})`);
        values.push(params.status);
        paramIndex++;
      }
    }

    if (params.isDead !== undefined && params.isDead !== '' && params.isDead !== 'all') {
      const isDeadBool = params.isDead === true || params.isDead === 'true' || params.isDead === 'dead';
      conditions.push(`v.is_dead = $${paramIndex}`);
      values.push(isDeadBool);
      paramIndex++;
    }

    if (params.religionId && params.religionId !== 'All') {
      conditions.push(`v.religion_id = $${paramIndex}`);
      values.push(params.religionId);
      paramIndex++;
    }

    if (params.casteId && params.casteId !== 'All') {
      conditions.push(`v.caste_id = $${paramIndex}`);
      values.push(params.casteId);
      paramIndex++;
    }

    if (params.stateId) {
      conditions.push(`v.state_id = $${paramIndex}`);
      values.push(params.stateId);
      paramIndex++;
    }

    if (params.districtId) {
      conditions.push(`v.district_id = $${paramIndex}`);
      values.push(params.districtId);
      paramIndex++;
    }

    if (params.partyId && params.partyId !== 'All' && params.partyId !== 'all') {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(params.partyId);
      if (isUuid) {
        conditions.push(`v.party_id = $${paramIndex}`);
        values.push(params.partyId);
        paramIndex++;
      } else {
        conditions.push(`EXISTS (SELECT 1 FROM parties p WHERE p.id = v.party_id AND (p.name ILIKE $${paramIndex} OR p.abbreviation ILIKE $${paramIndex}))`);
        values.push(params.partyId);
        paramIndex++;
      }
    }

    if (params.ageGroup && params.ageGroup.includes('-')) {
      const [minAgeStr, maxAgeStr] = params.ageGroup.split('-');
      const minAge = parseInt(minAgeStr, 10);
      const maxAge = parseInt(maxAgeStr, 10);
      if (!isNaN(minAge) && !isNaN(maxAge)) {
        conditions.push(`v.age >= $${paramIndex} AND v.age <= $${paramIndex + 1}`);
        values.push(minAge, maxAge);
        paramIndex += 2;
      }
    }

    if (params.familyInfluencerId) {
      conditions.push(`v.family_influencer_id = $${paramIndex}`);
      values.push(params.familyInfluencerId);
      paramIndex++;
    }

    if (params.socialInfluencerId) {
      conditions.push(`(v.social_influencer_id = $${paramIndex} OR v.external_social_influencer_id = $${paramIndex})`);
      values.push(params.socialInfluencerId);
      paramIndex++;
    }

    if (params.influencerRole === 'family') {
      conditions.push(`v.is_family_influencer = TRUE`);
    } else if (params.influencerRole === 'social') {
      conditions.push(`v.social_influencer_scope IS NOT NULL`);
    } else if (params.influencerRole === 'both') {
      conditions.push(`(v.is_family_influencer = TRUE AND v.social_influencer_scope IS NOT NULL)`);
    } else if (params.influencerRole === 'any') {
      conditions.push(`(v.is_family_influencer = TRUE OR v.social_influencer_scope IS NOT NULL)`);
    } else {
      const isFam = params.isFamilyInfluencer === true || params.isFamilyInfluencer === 'true';
      const socScope = params.socialInfluencerScope;

      if (isFam && socScope) {
        if (socScope === 'ac' || socScope === 'booth') {
          conditions.push(`(v.is_family_influencer = TRUE OR v.social_influencer_scope = '${socScope}')`);
        } else {
          conditions.push(`(v.is_family_influencer = TRUE OR v.social_influencer_scope IS NOT NULL)`);
        }
      } else if (isFam) {
        conditions.push(`v.is_family_influencer = TRUE`);
      } else if (socScope === 'ac' || socScope === 'booth') {
        conditions.push(`v.social_influencer_scope = '${socScope}'`);
      } else if (socScope === 'any' || socScope === 'true') {
        conditions.push(`v.social_influencer_scope IS NOT NULL`);
      }
    }

    if (params.influencerStatus === 'assigned') {
      conditions.push(`(v.family_influencer_id IS NOT NULL OR v.social_influencer_id IS NOT NULL OR v.external_social_influencer_id IS NOT NULL)`);
    } else if (params.influencerStatus === 'unassigned') {
      conditions.push(`(v.family_influencer_id IS NULL AND v.social_influencer_id IS NULL AND v.external_social_influencer_id IS NULL)`);
    }

    if (params.tags && String(params.tags).trim() !== '' && String(params.tags).trim() !== 'all') {
      const parsedTags = toVoterTags(params.tags);
      if (parsedTags.length > 0) {
        conditions.push(`v.tags && $${paramIndex}::text[]`);
        values.push(parsedTags);
        paramIndex++;
      }
    }

    if (params.society && params.society.trim()) {
      conditions.push(`v.voter_address ILIKE $${paramIndex}`);
      values.push(`%${params.society.trim()}%`);
      paramIndex++;
    }

    const isTenantContext = Boolean(params.tenantDbName && params.tenantDbName.trim());
    if (isTenantContext && params.isVolunteer !== undefined && params.isVolunteer !== '' && params.isVolunteer !== 'all') {
      const wantVol = params.isVolunteer === true || String(params.isVolunteer).toLowerCase() === 'true';
      conditions.push(
        wantVol
          ? `EXISTS (SELECT 1 FROM tenant_users tu_f WHERE tu_f.voter_id = v.id OR (tu_f.voter_id IS NULL AND tu_f.epic_no IS NOT NULL AND UPPER(tu_f.epic_no) = UPPER(v.epic_no)))`
          : `NOT EXISTS (SELECT 1 FROM tenant_users tu_f WHERE tu_f.voter_id = v.id OR (tu_f.voter_id IS NULL AND tu_f.epic_no IS NOT NULL AND UPPER(tu_f.epic_no) = UPPER(v.epic_no)))`
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const volunteerJoin = isTenantContext
      ? `LEFT JOIN tenant_users tu ON (tu.voter_id = v.id OR (tu.voter_id IS NULL AND tu.epic_no IS NOT NULL AND UPPER(tu.epic_no) = UPPER(v.epic_no)))`
      : '';
    const volunteerSelect = isTenantContext
      ? `(tu.id IS NOT NULL) AS "isVolunteer",
        tu.id AS "volunteerId",
        tu.role AS "volunteerRole",
        COALESCE(tu.role_name, tu.role) AS "volunteerRoleName",`
      : `FALSE AS "isVolunteer",
        NULL::uuid AS "volunteerId",
        NULL::text AS "volunteerRole",
        NULL::text AS "volunteerRoleName",`;

    let uscJoin = '';
    let uscSelect = 'NULL::text AS "phoneContactName",';
    // Build relevance rank AFTER all WHERE conditions so parameter indices never collide with uuid/filter params
    const rankInfo = searchResult?.isTextNameSearch
      ? buildVoterSearchRank(searchResult.tokens, 'v', paramIndex)
      : null;
    const rankParams = rankInfo?.rankParams || [];
    const limitParamIndex = paramIndex + rankParams.length;
    const offsetParamIndex = limitParamIndex + 1;

    const extraDataParams: any[] = [];
    if (params.userId && params.userId.trim()) {
      const userParamIndex = offsetParamIndex + 1;
      uscJoin = `LEFT JOIN user_synced_contacts usc ON usc.voter_id = v.id AND usc.user_id = $${userParamIndex}::uuid`;
      uscSelect = `usc.contact_name AS "phoneContactName",`;
      extraDataParams.push(params.userId.trim());
    }

    // Fetch Data using Late Row Fetching (Deferred Joins)
    // The CTE filters and sorts IDs using single-table indexes on voters (no booths join),
    // ensuring 11 joins and lateral counts run only on the paged 25 rows.
    const hasBoothFilter = Boolean(params.boothId && params.boothId !== 'All' && params.boothId !== 'all');
    const baseSortClause = hasBoothFilter
      ? 'v.serial_no ASC NULLS LAST, v.id ASC'
      : 'v.booth_number ASC NULLS LAST, v.serial_no ASC NULLS LAST, v.id ASC';
    const cteSortClause = rankInfo?.rankExpr
      ? `${rankInfo.rankExpr} ASC, ${baseSortClause}`
      : baseSortClause;
    const cteRankSelect = rankInfo?.rankExpr ? `, ${rankInfo.rankExpr} AS sort_rank` : '';
    const outerSortClause = rankInfo?.rankExpr
      ? 'pv.sort_rank ASC, b.booth_number ASC NULLS LAST, v.serial_no ASC NULLS LAST, b.name ASC NULLS LAST, v.id ASC'
      : 'b.booth_number ASC NULLS LAST, v.serial_no ASC NULLS LAST, b.name ASC NULLS LAST, v.id ASC';

    const countSql = `SELECT COUNT(*)::int AS total FROM voters v ${whereClause}`;

    const buildDataSql = (cteWhere: string, cteSelectExtra: string, cteOrder: string, outerOrder: string, limIdx: number, offIdx: number) => `
      WITH paged_voters AS (
        SELECT v.id${cteSelectExtra}
        FROM voters v
        ${cteWhere}
        ORDER BY ${cteOrder}
        LIMIT $${limIdx} OFFSET $${offIdx}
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
        b.booth_number AS "boothNumber",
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
        NULL::text AS "voterType",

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
        v.family_influencer_id AS "familyInfluencerId",
        CONCAT_WS(' ', NULLIF(fi.eng_first_name, ''), NULLIF(fi.eng_middle_name, ''), NULLIF(fi.eng_surname, '')) AS "familyInfluencerName",
        fi.epic_no AS "familyInfluencerEpic",
        COALESCE(fic.cnt, 0) AS "familyInfluencedCount",
        (COALESCE(v.is_family_influencer, FALSE) OR COALESCE(fic.cnt, 0) > 0) AS "isFamilyInfluencer",
        COALESCE(v.social_influencer_id, v.external_social_influencer_id) AS "socialInfluencerId",
        COALESCE(NULLIF(CONCAT_WS(' ', NULLIF(si.eng_first_name, ''), NULLIF(si.eng_middle_name, ''), NULLIF(si.eng_surname, '')), ''), esi.name) AS "socialInfluencerName",
        COALESCE(si.epic_no, CASE WHEN esi.id IS NOT NULL THEN 'EXTERNAL' ELSE NULL END) AS "socialInfluencerEpic",
        (v.external_social_influencer_id IS NOT NULL) AS "isExternalSocialInfluencer",
        esi.mobile_no AS "externalSocialInfluencerMobile",
        COALESCE(sic.cnt, 0) AS "socialInfluencedCount",
        COALESCE(v.social_influencer_scope, CASE WHEN COALESCE(sic.cnt, 0) > 0 THEN 'booth' ELSE NULL END) AS "socialInfluencerScope",

        ${volunteerSelect}
        ${uscSelect}
        v.family_id AS "familyId",
        COALESCE(v.tags, '{}') AS "tags",
        v.migrated_to AS "migratedTo",

        v.created_at AS "createdAt",
        v.updated_at AS "updatedAt"
      FROM paged_voters pv
      JOIN voters v ON pv.id = v.id
      ${volunteerJoin}
      ${uscJoin}
      LEFT JOIN states st ON v.state_id = st.id
      LEFT JOIN districts dt ON v.district_id = dt.id
      LEFT JOIN parliamentary_constituencies pc ON v.pc_id = pc.id
      LEFT JOIN assembly_constituencies ac ON v.ac_id = ac.id
      LEFT JOIN booths b ON v.booth_id = b.id
      LEFT JOIN religions rel ON v.religion_id = rel.id
      LEFT JOIN castes cst ON v.caste_id = cst.id
      LEFT JOIN parties p ON v.party_id = p.id
      LEFT JOIN voters fi ON v.family_influencer_id = fi.id
      LEFT JOIN voters si ON v.social_influencer_id = si.id
      LEFT JOIN external_influencers esi ON v.external_social_influencer_id = esi.id

      LEFT JOIN LATERAL (
        SELECT COUNT(*)::int AS cnt FROM voters fv WHERE fv.family_influencer_id = v.id
      ) fic ON true
      LEFT JOIN LATERAL (
        SELECT COUNT(*)::int AS cnt FROM voters sv WHERE sv.social_influencer_id = v.id
      ) sic ON true
      ORDER BY ${outerOrder}
    `;

    const dataSql = buildDataSql(whereClause, cteRankSelect, cteSortClause, outerSortClause, limitParamIndex, offsetParamIndex);
    const dataParams = [...values, ...rankParams, limit, offset, ...extraDataParams];
    let total: number;
    let dataRes: any;

    if (typeof params.cachedTotal === 'number' && !isNaN(params.cachedTotal)) {
      total = params.cachedTotal;
      dataRes = await executeVoterQuery(dataSql, dataParams, params.tenantDbName);
    } else {
      const [countRes, queryRes] = await Promise.all([
        executeVoterQuery(countSql, values, params.tenantDbName),
        executeVoterQuery(dataSql, dataParams, params.tenantDbName),
      ]);
      total = countRes.rows[0]?.total || 0;
      dataRes = queryRes;
    }

    // Level 3 typo-tolerant fallback using GIN-trigram `%` operator only when exact search yields 0 rows
    if (
      total === 0 &&
      searchResult &&
      searchResult.isTextNameSearch &&
      searchResult.isFuzzyEligible &&
      searchConditionIdx >= 0
    ) {
      const fuzzy = buildFuzzyVoterSearchCondition(searchResult.tokens, 'v', 1);
      if (fuzzy) {
        // Rebind non-search conditions cleanly after fuzzy parameters so indexes align 1..N
        const nonSearchValues = values.slice(searchResult.values.length);
        const shiftOffset = fuzzy.nextParamIndex - searchResult.nextParamIndex;
        const shiftedNonSearchConds = conditions
          .filter((_, i) => i !== searchConditionIdx)
          .map((cond) =>
            shiftOffset === 0
              ? cond
              : cond.replace(/\$(\d+)/g, (_, numStr) => {
                const n = parseInt(numStr, 10);
                return n >= searchResult!.nextParamIndex ? `$${n + shiftOffset}` : `$${n}`;
              })
          );
        const fuzzyAllConds = [fuzzy.clause, ...shiftedNonSearchConds];
        const fuzzyWhere = `WHERE ${fuzzyAllConds.join(' AND ')}`;
        const fuzzyValues = [...fuzzy.values, ...nonSearchValues];
        const fuzzyLimitIdx = fuzzyValues.length + 1;
        const fuzzyOffsetIdx = fuzzyLimitIdx + 1;
        const fuzzyExtraParams: any[] = [];
        let fuzzyUscJoin = uscJoin;
        if (params.userId && params.userId.trim()) {
          const fuzzyUserIdx = fuzzyOffsetIdx + 1;
          fuzzyUscJoin = `LEFT JOIN user_synced_contacts usc ON usc.voter_id = v.id AND usc.user_id = $${fuzzyUserIdx}::uuid`;
          fuzzyExtraParams.push(params.userId.trim());
        }
        const fuzzyCountSql = `SELECT COUNT(*)::int AS total FROM voters v ${fuzzyWhere}`;
        const fuzzyDataSql = buildDataSql(
          fuzzyWhere,
          `, ${fuzzy.scoreExpr} AS sort_rank`,
          `${fuzzy.scoreExpr} DESC, ${baseSortClause}`,
          'pv.sort_rank DESC, b.booth_number ASC NULLS LAST, v.serial_no ASC NULLS LAST, b.name ASC NULLS LAST, v.id ASC',
          fuzzyLimitIdx,
          fuzzyOffsetIdx
        ).replace(uscJoin, fuzzyUscJoin);
        const fuzzyDataParams = [...fuzzyValues, limit, offset, ...fuzzyExtraParams];

        const [fCountRes, fDataRes] = await Promise.all([
          executeVoterQuery(fuzzyCountSql, fuzzyValues, params.tenantDbName),
          executeVoterQuery(fuzzyDataSql, fuzzyDataParams, params.tenantDbName),
        ]);
        const fuzzyTotal = fCountRes.rows[0]?.total || 0;
        if (fuzzyTotal > 0) {
          total = fuzzyTotal;
          dataRes = fDataRes;
        }
      }
    }

    return {
      data: dataRes.rows,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  static async getVoterById(id: string, tenantDbName?: string | null): Promise<Voter | null> {
    const res = await executeVoterQuery(
      `SELECT 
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
        b.booth_number AS "boothNumber",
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
        NULL::text AS "voterType",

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
        v.family_influencer_id AS "familyInfluencerId",
        COALESCE(NULLIF(CONCAT_WS(' ', NULLIF(fi.eng_first_name, ''), NULLIF(fi.eng_middle_name, ''), NULLIF(fi.eng_surname, '')), ''), CONCAT_WS(' ', NULLIF(fi.first_name, ''), NULLIF(fi.middle_name, ''), NULLIF(fi.surname, ''))) AS "familyInfluencerName",
        fi.epic_no AS "familyInfluencerEpic",
        COALESCE(fic.cnt, 0) AS "familyInfluencedCount",
        (COALESCE(v.is_family_influencer, FALSE) OR COALESCE(fic.cnt, 0) > 0) AS "isFamilyInfluencer",
        COALESCE(v.social_influencer_id, v.external_social_influencer_id) AS "socialInfluencerId",
        COALESCE(NULLIF(CONCAT_WS(' ', NULLIF(si.eng_first_name, ''), NULLIF(si.eng_middle_name, ''), NULLIF(si.eng_surname, '')), ''), NULLIF(CONCAT_WS(' ', NULLIF(si.first_name, ''), NULLIF(si.middle_name, ''), NULLIF(si.surname, '')), ''), esi.name) AS "socialInfluencerName",
        COALESCE(si.epic_no, CASE WHEN esi.id IS NOT NULL THEN 'EXTERNAL' ELSE NULL END) AS "socialInfluencerEpic",
        (v.external_social_influencer_id IS NOT NULL) AS "isExternalSocialInfluencer",
        esi.mobile_no AS "externalSocialInfluencerMobile",
        COALESCE(sic.cnt, 0) AS "socialInfluencedCount",
        COALESCE(v.social_influencer_scope, CASE WHEN COALESCE(sic.cnt, 0) > 0 THEN 'booth' ELSE NULL END) AS "socialInfluencerScope",

        v.family_id AS "familyId",
        COALESCE(v.tags, '{}') AS "tags",
        v.migrated_to AS "migratedTo",

        v.created_at AS "createdAt",
        v.updated_at AS "updatedAt"
      FROM voters v
      LEFT JOIN states st ON v.state_id = st.id
      LEFT JOIN districts dt ON v.district_id = dt.id
      LEFT JOIN parliamentary_constituencies pc ON v.pc_id = pc.id
      LEFT JOIN assembly_constituencies ac ON v.ac_id = ac.id
      LEFT JOIN booths b ON v.booth_id = b.id
      LEFT JOIN religions rel ON v.religion_id = rel.id
      LEFT JOIN castes cst ON v.caste_id = cst.id
      LEFT JOIN parties p ON v.party_id = p.id
      LEFT JOIN voters fi ON v.family_influencer_id = fi.id
      LEFT JOIN voters si ON v.social_influencer_id = si.id
      LEFT JOIN external_influencers esi ON v.external_social_influencer_id = esi.id

      LEFT JOIN LATERAL (
        SELECT COUNT(*)::int AS cnt FROM voters fv WHERE fv.family_influencer_id = v.id
      ) fic ON true
      LEFT JOIN LATERAL (
        SELECT COUNT(*)::int AS cnt FROM voters sv WHERE sv.social_influencer_id = v.id
      ) sic ON true
      WHERE v.id = $1`,
      [id],
      tenantDbName
    );
    return res.rows[0] || null;
  }

  static async createVoter(data: Partial<Voter>, tenantDbName?: string | null): Promise<Voter> {
    const res = await executeVoterQuery(
      `INSERT INTO voters (
        epic_no, state_id, district_id, pc_id, ac_id, booth_id, serial_no, section_no, house_no,
        first_name, eng_first_name, middle_name, eng_middle_name, surname, eng_surname, relation, guardian_name,
        gender, dob, age, mobile_no, email, aadhaar_no, pan_no,
        profession_type, profession, religion_id, caste_id, subcaste_name,
        status, is_dead, blood_group, avatar, taluka, village, full_address, voter_address,
        party_id, family_influencer_id, social_influencer_id,
        is_family_influencer, social_influencer_scope, family_id, tags, migrated_to
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9,
        $10, $11, $12, $13, $14, $15, $16, $17,
        $18, $19, $20, $21, $22, $23, $24,
        $25, $26, $27, $28, $29,
        $30, $31, $32, $33, $34, $35, $36, $37,
        $38, $39, $40, $41, $42, $43, $44, $45
      )
      RETURNING 
        id, epic_no AS "epicNo", serial_no AS "serialNo", section_no AS "sectionNo", house_no AS "houseNo",
        first_name AS "firstName", eng_first_name AS "engFirstName", middle_name AS "middleName", eng_middle_name AS "engMiddleName",
        surname, eng_surname AS "engSurname", relation, guardian_name AS "guardianName", gender, dob, age, mobile_no AS "mobileNo", email,
        aadhaar_no AS "aadhaarNo", pan_no AS "panNo", profession_type AS "professionType", profession,
        NULL::text AS "voterType", status, is_dead AS "isDead", blood_group AS "bloodGroup", avatar,
        is_family_influencer AS "isFamilyInfluencer", social_influencer_scope AS "socialInfluencerScope",
        family_id AS "familyId", COALESCE(tags, '{}') AS "tags", migrated_to AS "migratedTo",
        created_at AS "createdAt", updated_at AS "updatedAt"`,
      [
        toNullableUpper(data.epicNo),
        toNullableUuid(data.stateId),
        toNullableUuid(data.districtId),
        toNullableUuid(data.pcId),
        toNullableUuid(data.acId),
        toNullableUuid(data.boothId),
        toNullableInt(data.serialNo ?? (data as any).serialNumber),
        toNullableInt(data.sectionNo ?? (data as any).sectionNumber),
        toNullableFormatted(data.houseNo || (data as any).houseNumber, formatAddressCase),
        toNullableString(data.firstName || (data as any).fullName),
        toNullableFormatted(data.engFirstName || (data as any).nameEn, formatPersonName),
        toNullableString(data.middleName),
        toNullableFormatted(data.engMiddleName, formatPersonName),
        toNullableString(data.surname),
        toNullableFormatted(data.engSurname, formatPersonName),
        toNullableString(data.relation ? normalizeRelation(data.relation) : ((data as any).relativeType ? normalizeRelation((data as any).relativeType) : null)),
        toNullableFormatted(data.guardianName || (data as any).relativeName, formatPersonName),
        toNullableString(data.gender),
        toNullableDate(data.dob),
        toNullableInt(data.age),
        toNullableString(data.mobileNo || (data as any).mobileNumber),
        toNullableLower(data.email),
        toNullableString(data.aadhaarNo),
        toNullableUpper(data.panNo),
        toNullableFormatted(data.professionType, formatTitleCase),
        toNullableFormatted(data.profession, formatTitleCase),
        toNullableUuid(data.religionId),
        toNullableUuid(data.casteId),
        toNullableFormatted(data.subcasteName, formatTitleCase),
        normalizeVoterStatus(data.status),
        toNullableBool(data.isDead) || false,
        toNullableUpper(data.bloodGroup),
        toNullableString(data.avatar),
        toNullableFormatted(data.taluka, formatTitleCase),
        toNullableFormatted(data.village, formatTitleCase),
        toNullableFormatted(data.fullAddress, formatAddressCase),
        toNullableFormatted(data.voterAddress, formatAddressCase),
        toNullableUuid(data.partyId),
        toNullableUuid(data.familyInfluencerId),
        toNullableUuid(data.socialInfluencerId),
        toNullableBool(data.isFamilyInfluencer) || false,
        toSocialScope(data.socialInfluencerScope),
        toNullableString(data.familyId),
        toVoterTags(data.tags),
        toNullableFormatted(data.migratedTo, formatAddressCase),
      ],
      tenantDbName
    );

    const created = res.rows[0];
    if (created && data.boothId) {
      await syncBoothTotalVoters([data.boothId], tenantDbName);
    } else if (created && tenantDbName) {
      await invalidateTenantDashboardCache(tenantDbName);
    }
    if (created && tenantDbName && tenantDbName.trim()) {
      syncTenantTotalVoters(tenantDbName).catch(() => { });
      const tenantPool = getTenantDbPool(tenantDbName.trim());
      MasterAutoSyncService.syncEntityToMaster(tenantPool, 'voter', created.id, 'CREATE', {
        ...created,
        stateId: data.stateId,
        districtId: data.districtId,
        pcId: data.pcId,
        acId: data.acId,
        boothId: data.boothId,
        partyId: data.partyId,
        religionId: data.religionId,
        casteId: data.casteId,
        subcasteName: data.subcasteName,
        taluka: data.taluka,
        village: data.village,
        fullAddress: data.fullAddress,
        voterAddress: data.voterAddress,
      }).catch((err) => {
        logger.error(`[VoterQueries] AutoSync error for voter create '${created.id}':`, err);
      });
    } else if (created && (!tenantDbName || !tenantDbName.trim()) && data.acId) {
      import('../services/sync/masterVoterSyncQueue.service').then(({ MasterVoterSyncQueueService }) => {
        MasterVoterSyncQueueService.enqueueVoterSyncForAcs({
          acIds: [data.acId!],
          source: 'single_create',
        }).catch((err) => {
          logger.error(`[VoterQueries] Master auto-sync queue error for voter create '${created.id}':`, err);
        });
      });
    }

    if (created && tenantDbName && tenantDbName.trim()) {
      autoLinkVolunteersByEpic(tenantDbName.trim(), [created.epicNo]).catch((err) => {
        logger.error(`[VoterQueries] Auto-link volunteer error for voter '${created.id}':`, err);
      });
    }

    return created;
  }

  /**
   * Upsert a single voter with ON CONFLICT (epic_no) DO UPDATE
   */
  static async upsertVoter(data: Partial<Voter>, tenantDbName?: string | null): Promise<Voter> {
    const res = await executeVoterQuery(
      `INSERT INTO voters (
        epic_no, state_id, district_id, pc_id, ac_id, booth_id, serial_no, section_no, house_no,
        first_name, eng_first_name, middle_name, eng_middle_name, surname, eng_surname, relation, guardian_name,
        gender, dob, age, mobile_no, email, aadhaar_no, pan_no,
        profession_type, profession, religion_id, caste_id, subcaste_name,
        status, is_dead, blood_group, avatar, taluka, village, full_address, voter_address,
        party_id, family_influencer_id, social_influencer_id,
        is_family_influencer, social_influencer_scope, family_id, tags, migrated_to
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9,
        $10, $11, $12, $13, $14, $15, $16, $17,
        $18, $19, $20, $21, $22, $23, $24,
        $25, $26, $27, $28, $29,
        $30, $31, $32, $33, $34, $35, $36, $37,
        $38, $39, $40, $41, $42, $43, $44, $45
      )
      ON CONFLICT (epic_no) DO UPDATE SET
        state_id = EXCLUDED.state_id,
        district_id = EXCLUDED.district_id,
        pc_id = EXCLUDED.pc_id,
        ac_id = EXCLUDED.ac_id,
        booth_id = EXCLUDED.booth_id,
        serial_no = EXCLUDED.serial_no,
        section_no = EXCLUDED.section_no,
        house_no = EXCLUDED.house_no,
        first_name = EXCLUDED.first_name,
        eng_first_name = EXCLUDED.eng_first_name,
        middle_name = EXCLUDED.middle_name,
        eng_middle_name = EXCLUDED.eng_middle_name,
        surname = EXCLUDED.surname,
        eng_surname = EXCLUDED.eng_surname,
        relation = EXCLUDED.relation,
        guardian_name = EXCLUDED.guardian_name,
        gender = EXCLUDED.gender,
        dob = EXCLUDED.dob,
        age = EXCLUDED.age,
        mobile_no = EXCLUDED.mobile_no,
        email = EXCLUDED.email,
        aadhaar_no = EXCLUDED.aadhaar_no,
        pan_no = EXCLUDED.pan_no,
        profession_type = EXCLUDED.profession_type,
        profession = EXCLUDED.profession,
        religion_id = EXCLUDED.religion_id,
        caste_id = EXCLUDED.caste_id,
        subcaste_name = EXCLUDED.subcaste_name,
        status = EXCLUDED.status,
        is_dead = EXCLUDED.is_dead,
        blood_group = EXCLUDED.blood_group,
        taluka = EXCLUDED.taluka,
        village = EXCLUDED.village,
        full_address = EXCLUDED.full_address,
        voter_address = EXCLUDED.voter_address,
        party_id = EXCLUDED.party_id,
        is_family_influencer = EXCLUDED.is_family_influencer,
        social_influencer_scope = EXCLUDED.social_influencer_scope,
        family_id = COALESCE(EXCLUDED.family_id, voters.family_id),
        tags = COALESCE(EXCLUDED.tags, voters.tags),
        migrated_to = COALESCE(EXCLUDED.migrated_to, voters.migrated_to),
        updated_at = NOW()
      RETURNING 
        id, epic_no AS "epicNo", serial_no AS "serialNo", section_no AS "sectionNo", house_no AS "houseNo",
        first_name AS "firstName", eng_first_name AS "engFirstName", middle_name AS "middleName", eng_middle_name AS "engMiddleName",
        surname, eng_surname AS "engSurname", relation, guardian_name AS "guardianName", gender, dob, age, mobile_no AS "mobileNo", email,
        aadhaar_no AS "aadhaarNo", pan_no AS "panNo", profession_type AS "professionType", profession,
        NULL::text AS "voterType", status, is_dead AS "isDead", blood_group AS "bloodGroup", avatar,
        is_family_influencer AS "isFamilyInfluencer", social_influencer_scope AS "socialInfluencerScope",
        family_id AS "familyId", COALESCE(tags, '{}') AS "tags", migrated_to AS "migratedTo",
        created_at AS "createdAt", updated_at AS "updatedAt"`,
      [
        toNullableUpper(data.epicNo),
        toNullableUuid(data.stateId),
        toNullableUuid(data.districtId),
        toNullableUuid(data.pcId),
        toNullableUuid(data.acId),
        toNullableUuid(data.boothId),
        toNullableInt(data.serialNo ?? (data as any).serialNumber),
        toNullableInt(data.sectionNo ?? (data as any).sectionNumber),
        toNullableFormatted(data.houseNo || (data as any).houseNumber, formatAddressCase),
        toNullableString(data.firstName || (data as any).fullName),
        toNullableFormatted(data.engFirstName || (data as any).nameEn, formatPersonName),
        toNullableString(data.middleName),
        toNullableFormatted(data.engMiddleName, formatPersonName),
        toNullableString(data.surname),
        toNullableFormatted(data.engSurname, formatPersonName),
        toNullableString(data.relation ? normalizeRelation(data.relation) : ((data as any).relativeType ? normalizeRelation((data as any).relativeType) : null)),
        toNullableFormatted(data.guardianName || (data as any).relativeName, formatPersonName),
        toNullableString(data.gender),
        toNullableDate(data.dob),
        toNullableInt(data.age),
        toNullableString(data.mobileNo || (data as any).mobileNumber),
        toNullableLower(data.email),
        toNullableString(data.aadhaarNo),
        toNullableUpper(data.panNo),
        toNullableFormatted(data.professionType, formatTitleCase),
        toNullableFormatted(data.profession, formatTitleCase),
        toNullableUuid(data.religionId),
        toNullableUuid(data.casteId),
        toNullableFormatted(data.subcasteName, formatTitleCase),
        normalizeVoterStatus(data.status),
        toNullableBool(data.isDead) || false,
        toNullableUpper(data.bloodGroup),
        toNullableString(data.avatar),
        toNullableFormatted(data.taluka, formatTitleCase),
        toNullableFormatted(data.village, formatTitleCase),
        toNullableFormatted(data.fullAddress, formatAddressCase),
        toNullableFormatted(data.voterAddress, formatAddressCase),
        toNullableUuid(data.partyId),
        toNullableUuid(data.familyInfluencerId),
        toNullableUuid(data.socialInfluencerId),
        toNullableBool(data.isFamilyInfluencer) || false,
        toSocialScope(data.socialInfluencerScope),
        toNullableString(data.familyId),
        toVoterTags(data.tags),
        toNullableFormatted(data.migratedTo, formatAddressCase),
      ],
      tenantDbName
    );

    const upserted = res.rows[0];
    if (upserted && data.boothId) {
      await syncBoothTotalVoters([data.boothId], tenantDbName);
    } else if (upserted && tenantDbName) {
      await invalidateTenantDashboardCache(tenantDbName);
    }
    if (upserted && tenantDbName && tenantDbName.trim()) {
      syncTenantTotalVoters(tenantDbName).catch(() => { });
      const tenantPool = getTenantDbPool(tenantDbName.trim());
      MasterAutoSyncService.syncEntityToMaster(tenantPool, 'voter', upserted.id, 'CREATE', {
        ...upserted,
        stateId: data.stateId,
        districtId: data.districtId,
        pcId: data.pcId,
        acId: data.acId,
        boothId: data.boothId,
        partyId: data.partyId,
        religionId: data.religionId,
        casteId: data.casteId,
        subcasteName: data.subcasteName,
        taluka: data.taluka,
        village: data.village,
        fullAddress: data.fullAddress,
        voterAddress: data.voterAddress,
      }).catch((err) => {
        logger.error(`[VoterQueries] AutoSync error for voter upsert '${upserted.id}':`, err);
      });
    }

    return upserted;
  }

  /**
   * Helper to build and execute a single multi-row INSERT ... ON CONFLICT statement for a slice of voters.
   */
  private static async executeVoterMultiRowInsert(
    slice: Partial<Voter>[],
    tenantDbName?: string | null
  ): Promise<number> {
    if (slice.length === 0) return 0;

    const valueTuples: string[] = [];
    const valuesParams: any[] = [];
    let pIndex = 1;

    for (const data of slice) {
      const tuplePlaceholders = Array.from({ length: 45 }, (_, idx) => `$${pIndex + idx}`).join(', ');
      valueTuples.push(`(${tuplePlaceholders})`);

      valuesParams.push(
        toNullableUpper(data.epicNo),
        toNullableUuid(data.stateId),
        toNullableUuid(data.districtId),
        toNullableUuid(data.pcId),
        toNullableUuid(data.acId),
        toNullableUuid(data.boothId),
        toNullableInt(data.serialNo ?? (data as any).serialNumber),
        toNullableInt(data.sectionNo ?? (data as any).sectionNumber),
        toNullableFormatted(data.houseNo || (data as any).houseNumber, formatAddressCase),
        toNullableString(data.firstName || (data as any).fullName),
        toNullableFormatted(data.engFirstName || (data as any).nameEn, formatPersonName),
        toNullableString(data.middleName),
        toNullableFormatted(data.engMiddleName, formatPersonName),
        toNullableString(data.surname),
        toNullableFormatted(data.engSurname, formatPersonName),
        toNullableString(data.relation ? normalizeRelation(data.relation) : ((data as any).relativeType ? normalizeRelation((data as any).relativeType) : null)),
        toNullableFormatted(data.guardianName || (data as any).relativeName, formatPersonName),
        toNullableString(data.gender),
        toNullableDate(data.dob),
        toNullableInt(data.age),
        toNullableString(data.mobileNo || (data as any).mobileNumber),
        toNullableLower(data.email),
        toNullableString(data.aadhaarNo),
        toNullableUpper(data.panNo),
        toNullableFormatted(data.professionType, formatTitleCase),
        toNullableFormatted(data.profession, formatTitleCase),
        toNullableUuid(data.religionId),
        toNullableUuid(data.casteId),
        toNullableFormatted(data.subcasteName, formatTitleCase),
        normalizeVoterStatus(data.status),
        toNullableBool(data.isDead) || false,
        toNullableUpper(data.bloodGroup),
        toNullableString(data.avatar),
        toNullableFormatted(data.taluka, formatTitleCase),
        toNullableFormatted(data.village, formatTitleCase),
        toNullableFormatted(data.fullAddress, formatAddressCase),
        toNullableFormatted(data.voterAddress, formatAddressCase),
        toNullableUuid(data.partyId),
        toNullableUuid(data.familyInfluencerId),
        toNullableUuid(data.socialInfluencerId),
        toNullableBool(data.isFamilyInfluencer) || false,
        toSocialScope(data.socialInfluencerScope),
        toNullableString(data.familyId),
        toVoterTags(data.tags),
        toNullableFormatted(data.migratedTo, formatAddressCase)
      );

      pIndex += 45;
    }

    const sql = `
      INSERT INTO voters (
        epic_no, state_id, district_id, pc_id, ac_id, booth_id, serial_no, section_no, house_no,
        first_name, eng_first_name, middle_name, eng_middle_name, surname, eng_surname, relation, guardian_name,
        gender, dob, age, mobile_no, email, aadhaar_no, pan_no,
        profession_type, profession, religion_id, caste_id, subcaste_name,
        status, is_dead, blood_group, avatar, taluka, village, full_address, voter_address,
        party_id, family_influencer_id, social_influencer_id,
        is_family_influencer, social_influencer_scope, family_id, tags, migrated_to
      ) VALUES 
      ${valueTuples.join(',\n')}
      ON CONFLICT (epic_no) DO UPDATE SET
        state_id = EXCLUDED.state_id,
        district_id = EXCLUDED.district_id,
        pc_id = EXCLUDED.pc_id,
        ac_id = EXCLUDED.ac_id,
        booth_id = EXCLUDED.booth_id,
        serial_no = EXCLUDED.serial_no,
        section_no = EXCLUDED.section_no,
        house_no = EXCLUDED.house_no,
        first_name = EXCLUDED.first_name,
        eng_first_name = EXCLUDED.eng_first_name,
        middle_name = EXCLUDED.middle_name,
        eng_middle_name = EXCLUDED.eng_middle_name,
        surname = EXCLUDED.surname,
        eng_surname = EXCLUDED.eng_surname,
        relation = EXCLUDED.relation,
        guardian_name = EXCLUDED.guardian_name,
        gender = EXCLUDED.gender,
        dob = EXCLUDED.dob,
        age = EXCLUDED.age,
        mobile_no = EXCLUDED.mobile_no,
        email = EXCLUDED.email,
        aadhaar_no = EXCLUDED.aadhaar_no,
        pan_no = EXCLUDED.pan_no,
        profession_type = EXCLUDED.profession_type,
        profession = EXCLUDED.profession,
        religion_id = EXCLUDED.religion_id,
        caste_id = EXCLUDED.caste_id,
        subcaste_name = EXCLUDED.subcaste_name,
        status = EXCLUDED.status,
        is_dead = EXCLUDED.is_dead,
        blood_group = EXCLUDED.blood_group,
        taluka = EXCLUDED.taluka,
        village = EXCLUDED.village,
        full_address = EXCLUDED.full_address,
        voter_address = EXCLUDED.voter_address,
        party_id = EXCLUDED.party_id,
        is_family_influencer = EXCLUDED.is_family_influencer,
        social_influencer_scope = EXCLUDED.social_influencer_scope,
        family_id = COALESCE(EXCLUDED.family_id, voters.family_id),
        tags = COALESCE(EXCLUDED.tags, voters.tags),
        migrated_to = COALESCE(EXCLUDED.migrated_to, voters.migrated_to),
        updated_at = NOW()
      RETURNING id
    `;

    const res = await executeVoterQuery(sql, valuesParams, tenantDbName);
    const count = res.rowCount || res.rows.length;

    // Auto-sync successfully inserted batch chunk from Tenant to Master DB in background
    if (tenantDbName && slice.length > 0) {
      autoLinkVolunteersByEpic(
        tenantDbName,
        slice.map((v) => v.epicNo).filter(Boolean)
      ).catch((linkErr) => {
        logger.error(`[VoterQueries.createVotersBatch] Auto-link volunteer error:`, linkErr);
      });

      const tenantPool = TenantPoolManager.getPool(tenantDbName);
      MasterAutoSyncService.syncVotersBatchToMaster(tenantPool, slice)
        .catch((syncErr) => {
          logger.error(`[VoterQueries.createVotersBatch] Master batch sync error:`, syncErr);
        });
    }

    return count;
  }

  /**
   * Recursive binary splitting fallback: isolates bad row(s) while executing all valid
   * records in high-throughput multi-row chunks instead of stalling across hundreds of round-trips.
   */
  private static async insertVotersWithBinarySplit(
    subChunk: Partial<Voter>[],
    tenantDbName: string | null | undefined,
    failedRecords: { index: number; row: any; error: string }[]
  ): Promise<{ inserted: number; errors: number }> {
    if (subChunk.length === 0) return { inserted: 0, errors: 0 };

    try {
      const count = await this.executeVoterMultiRowInsert(subChunk, tenantDbName);
      return { inserted: count, errors: 0 };
    } catch (err: any) {
      if (subChunk.length === 1) {
        const singleVoter = subChunk[0];
        failedRecords.push({
          index: (singleVoter as any).__rowIndex ?? 0,
          row: singleVoter,
          error: err.message || 'Database insert error',
        });
        logger.warn(`[VoterQueries.createVotersBatch] Voter insert failed for EPIC '${singleVoter.epicNo}': ${err.message}`);
        return { inserted: 0, errors: 1 };
      }

      const mid = Math.floor(subChunk.length / 2);
      const left = subChunk.slice(0, mid);
      const right = subChunk.slice(mid);

      const leftRes = await this.insertVotersWithBinarySplit(left, tenantDbName, failedRecords);
      const rightRes = await this.insertVotersWithBinarySplit(right, tenantDbName, failedRecords);

      return {
        inserted: leftRes.inserted + rightRes.inserted,
        errors: leftRes.errors + rightRes.errors,
      };
    }
  }

  /**
   * High-performance multi-row batch insert with ON CONFLICT (epic_no) DO UPDATE
   * Chunks queries in batches of 500 (safely below PostgreSQL's 65,535 parameter limit).
   * Deduplicates by epicNo per chunk to prevent PostgreSQL "cannot affect row a second time" errors.
   * Utilizes recursive binary splitting for failure isolation so valid records are never dropped
   * and single-record errors don't stall the system with 500 individual round trips.
   */
  static async createVotersBatch(
    votersList: Partial<Voter>[],
    tenantDbName?: string | null
  ): Promise<{ inserted: number; errors: number; failedRecords: { index: number; row: any; error: string }[] }> {
    if (!votersList || votersList.length === 0) {
      return { inserted: 0, errors: 0, failedRecords: [] };
    }

    const CHUNK_SIZE = 500;
    let totalInserted = 0;
    let totalErrors = 0;
    const failedRecords: { index: number; row: any; error: string }[] = [];

    for (let i = 0; i < votersList.length; i += CHUNK_SIZE) {
      const rawChunk = votersList.slice(i, i + CHUNK_SIZE);

      // In PostgreSQL: ON CONFLICT DO UPDATE cannot affect row a second time in the same statement.
      // Deduplicate by epicNo inside chunk, keeping the latest occurrence and logging duplicates to failedRecords.
      const chunkMap = new Map<string, Partial<Voter>>();
      for (const item of rawChunk) {
        if (!item.epicNo) continue;
        const key = String(item.epicNo).trim();
        if (chunkMap.has(key)) {
          const prevItem = chunkMap.get(key)!;
          totalErrors++;
          failedRecords.push({
            index: (prevItem as any).__rowIndex ?? 0,
            row: prevItem,
            error: `Duplicate EPIC '${key}' in file (overwritten by row ${(item as any).__rowIndex ?? ''})`,
          });
        }
        chunkMap.set(key, item);
      }
      const chunk = Array.from(chunkMap.values());

      if (chunk.length === 0) continue;

      try {
        const count = await VoterQueries.executeVoterMultiRowInsert(chunk, tenantDbName);
        totalInserted += count;
      } catch (chunkErr: any) {
        logger.warn(`[VoterQueries.createVotersBatch] Chunk of ${chunk.length} insert failed (${chunkErr.message}), isolating with binary split...`);
        const splitRes = await VoterQueries.insertVotersWithBinarySplit(chunk, tenantDbName, failedRecords);
        totalInserted += splitRes.inserted;
        totalErrors += splitRes.errors;
      }
    }

    return { inserted: totalInserted, errors: totalErrors, failedRecords };
  }

  static async updateVoter(id: string, data: Partial<Voter>, tenantDbName?: string | null): Promise<Voter | null> {
    let previousBoothId: string | null = null;
    if (data.boothId !== undefined) {
      const prevRes = await executeVoterQuery(`SELECT booth_id FROM voters WHERE id = $1`, [id], tenantDbName);
      previousBoothId = prevRes.rows[0]?.booth_id || null;
    }

    const fields: string[] = [];
    const values: any[] = [id];

    const addField = (colName: string, val: any) => {
      values.push(val);
      fields.push(`${colName} = $${values.length}`);
    };

    if (data.epicNo !== undefined) addField('epic_no', toNullableUpper(data.epicNo));
    if (data.stateId !== undefined) addField('state_id', toNullableUuid(data.stateId));
    if (data.districtId !== undefined) addField('district_id', toNullableUuid(data.districtId));
    if (data.pcId !== undefined) addField('pc_id', toNullableUuid(data.pcId));
    if (data.acId !== undefined) addField('ac_id', toNullableUuid(data.acId));
    if (data.boothId !== undefined) addField('booth_id', toNullableUuid(data.boothId));
    if (data.serialNo !== undefined) addField('serial_no', toNullableInt(data.serialNo));
    if (data.sectionNo !== undefined) addField('section_no', toNullableInt(data.sectionNo));
    if (data.houseNo !== undefined) addField('house_no', toNullableFormatted(data.houseNo, formatAddressCase));
    if (data.firstName !== undefined) addField('first_name', toNullableString(data.firstName));
    if (data.engFirstName !== undefined) addField('eng_first_name', toNullableFormatted(data.engFirstName, formatPersonName));
    if (data.middleName !== undefined) addField('middle_name', toNullableString(data.middleName));
    if (data.engMiddleName !== undefined) addField('eng_middle_name', toNullableFormatted(data.engMiddleName, formatPersonName));
    if (data.surname !== undefined) addField('surname', toNullableString(data.surname));
    if (data.engSurname !== undefined) addField('eng_surname', toNullableFormatted(data.engSurname, formatPersonName));
    if (data.gender !== undefined) addField('gender', toNullableString(data.gender));
    if (data.dob !== undefined) addField('dob', toNullableDate(data.dob));
    if (data.age !== undefined) addField('age', toNullableInt(data.age));
    if (data.mobileNo !== undefined) addField('mobile_no', toNullableString(data.mobileNo));
    if (data.email !== undefined) addField('email', toNullableLower(data.email));
    if (data.aadhaarNo !== undefined) addField('aadhaar_no', toNullableString(data.aadhaarNo));
    if (data.panNo !== undefined) addField('pan_no', toNullableUpper(data.panNo));
    if (data.professionType !== undefined) addField('profession_type', toNullableFormatted(data.professionType, formatTitleCase));
    if (data.profession !== undefined) addField('profession', toNullableFormatted(data.profession, formatTitleCase));
    if (data.religionId !== undefined) addField('religion_id', toNullableUuid(data.religionId));
    if (data.casteId !== undefined) addField('caste_id', toNullableUuid(data.casteId));
    if (data.subcasteName !== undefined) addField('subcaste_name', toNullableFormatted(data.subcasteName, formatTitleCase));
    if (data.status !== undefined) addField('status', normalizeVoterStatus(data.status));
    if (data.migratedTo !== undefined) {
      addField('migrated_to', toNullableFormatted(data.migratedTo, formatAddressCase));
    } else if (data.status !== undefined && normalizeVoterStatus(data.status) !== 'Shifted') {
      addField('migrated_to', null);
    }
    if (data.isDead !== undefined) addField('is_dead', toNullableBool(data.isDead));
    if (data.bloodGroup !== undefined) addField('blood_group', toNullableUpper(data.bloodGroup));
    if (data.avatar !== undefined) addField('avatar', toNullableString(data.avatar));
    if (data.taluka !== undefined) addField('taluka', toNullableFormatted(data.taluka, formatTitleCase));
    if (data.village !== undefined) addField('village', toNullableFormatted(data.village, formatTitleCase));
    if (data.fullAddress !== undefined) addField('full_address', toNullableFormatted(data.fullAddress, formatAddressCase));
    if (data.voterAddress !== undefined) addField('voter_address', toNullableFormatted(data.voterAddress, formatAddressCase));
    if (data.relation !== undefined) addField('relation', toNullableString(data.relation ? normalizeRelation(data.relation) : null));
    if (data.guardianName !== undefined) addField('guardian_name', toNullableFormatted(data.guardianName, formatPersonName));
    if (data.partyId !== undefined) addField('party_id', toNullableUuid(data.partyId));

    if (data.isFamilyInfluencer === true) {
      addField('family_influencer_id', null);
      addField('is_family_influencer', true);
    } else {
      if (data.familyInfluencerId !== undefined) {
        addField('family_influencer_id', toNullableUuid(data.familyInfluencerId));
        if (data.familyInfluencerId) {
          addField('is_family_influencer', false);
        } else if (data.isFamilyInfluencer !== undefined) {
          addField('is_family_influencer', toNullableBool(data.isFamilyInfluencer));
        }
      } else if (data.isFamilyInfluencer !== undefined) {
        addField('is_family_influencer', toNullableBool(data.isFamilyInfluencer));
      }
    }

    if (data.socialInfluencerId !== undefined) addField('social_influencer_id', toNullableUuid(data.socialInfluencerId));
    if (data.socialInfluencerScope !== undefined) {
      addField('social_influencer_scope', toSocialScope(data.socialInfluencerScope));
    }
    if (data.tags !== undefined) {
      addField('tags', toVoterTags(data.tags));
    }

    if (fields.length > 0) {
      fields.push('updated_at = NOW()');
      const res = await executeVoterQuery(
        `UPDATE voters SET ${fields.join(', ')} WHERE id = $1 RETURNING id, epic_no AS "epicNo", updated_at AS "updatedAt"`,
        values,
        tenantDbName
      );
      if (!res.rows[0]) return null;
    }

    if (data.isFamilyInfluencer === false) {
      await executeVoterQuery(`UPDATE voters SET family_influencer_id = NULL WHERE family_influencer_id = $1`, [id], tenantDbName);
    }
    if (data.socialInfluencerScope === null) {
      await executeVoterQuery(`UPDATE voters SET social_influencer_id = NULL WHERE social_influencer_id = $1`, [id], tenantDbName);
    }

    const updatedVoter = await this.getVoterById(id, tenantDbName);

    if (updatedVoter && (data.boothId !== undefined || data.gender !== undefined)) {
      await syncBoothTotalVoters([previousBoothId, updatedVoter.boothId], tenantDbName);
    } else if (updatedVoter && tenantDbName) {
      await invalidateTenantDashboardCache(tenantDbName);
    }

    if (updatedVoter && tenantDbName && tenantDbName.trim()) {
      const tenantPool = getTenantDbPool(tenantDbName.trim());
      MasterAutoSyncService.syncEntityToMaster(tenantPool, 'voter', id, 'UPDATE', updatedVoter).catch((err) => {
        logger.error(`[VoterQueries] AutoSync error for voter update '${id}':`, err);
      });
    } else if (updatedVoter && (!tenantDbName || !tenantDbName.trim()) && updatedVoter.acId) {
      import('../services/sync/masterVoterSyncQueue.service').then(({ MasterVoterSyncQueueService }) => {
        MasterVoterSyncQueueService.enqueueVoterSyncForAcs({
          acIds: [updatedVoter.acId as string],
          source: 'single_update',
        }).catch((err) => {
          logger.error(`[VoterQueries] Master auto-sync queue error for voter update '${id}':`, err);
        });
      });
    }

    return updatedVoter;
  }

  static async getInfluencerOptions(
    search?: string,
    boothId?: string,
    excludeId?: string,
    type?: string,
    tenantDbName?: string | null
  ): Promise<InfluencerOption[]> {
    const conditions: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (excludeId) {
      conditions.push(`v.id != $${paramIndex}`);
      values.push(excludeId);
      paramIndex++;
    }

    if (boothId) {
      conditions.push(`v.booth_id = $${paramIndex}`);
      values.push(boothId);
      paramIndex++;
    }

    if (type === 'family') {
      conditions.push(`v.is_family_influencer = TRUE`);
    } else if (type === 'social') {
      conditions.push(`v.social_influencer_scope IS NOT NULL`);
    }

    if (search && search.trim()) {
      const sr = buildVoterSearchCondition(search, 'v', paramIndex);
      conditions.push(sr.clause);
      values.push(...sr.values);
      paramIndex = sr.nextParamIndex;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const sql = `
      SELECT 
        v.id,
        v.epic_no AS "epicNo",
        CONCAT_WS(' ', NULLIF(v.first_name, ''), NULLIF(v.middle_name, ''), NULLIF(v.surname, '')) AS name,
        CONCAT_WS(' ', NULLIF(v.eng_first_name, ''), NULLIF(v.eng_middle_name, ''), NULLIF(v.eng_surname, '')) AS "engName",
        v.first_name AS "firstName",
        v.eng_first_name AS "engFirstName",
        v.middle_name AS "middleName",
        v.eng_middle_name AS "engMiddleName",
        v.surname AS "surname",
        v.eng_surname AS "engSurname",
        v.house_no AS "houseNo",
        v.booth_id AS "boothId",
        b.name AS "boothName",
        b.booth_number AS "boothNumber",
        v.mobile_no AS "mobileNo",
        v.avatar,
        v.social_influencer_scope AS "socialInfluencerScope",
        v.profession,
        FALSE AS "isExternal"
      FROM voters v
      LEFT JOIN booths b ON v.booth_id = b.id
      ${whereClause}
      ORDER BY b.booth_number ASC NULLS LAST, v.serial_no ASC NULLS LAST, v.eng_first_name ASC, v.id ASC
      LIMIT 50
    `;

    // Also include matching external (out-of-AC) social influencers when type is not strictly 'family'
    if (type !== 'family') {
      const extConditions: string[] = [];
      const extValues: any[] = [];
      let extParamIdx = 1;

      if (excludeId) {
        extConditions.push(`ei.id != $${extParamIdx}`);
        extValues.push(excludeId);
        extParamIdx++;
      }

      if (boothId) {
        extConditions.push(`(ei.booth_id = $${extParamIdx} OR ei.social_influencer_scope = 'ac')`);
        extValues.push(boothId);
        extParamIdx++;
      }

      if (search && search.trim()) {
        const searchPattern = `%${search.trim()}%`;
        extConditions.push(`(ei.name ILIKE $${extParamIdx} OR ei.mobile_no ILIKE $${extParamIdx} OR ei.profession ILIKE $${extParamIdx})`);
        extValues.push(searchPattern);
        extParamIdx++;
      }

      const extWhere = extConditions.length > 0 ? `WHERE ${extConditions.join(' AND ')}` : '';
      const extSql = `
        SELECT
          ei.id,
          'EXTERNAL' AS "epicNo",
          ei.name,
          ei.name AS "engName",
          ei.name AS "firstName",
          ei.name AS "engFirstName",
          NULL::text AS "middleName",
          NULL::text AS "engMiddleName",
          NULL::text AS "surname",
          NULL::text AS "engSurname",
          NULL::text AS "houseNo",
          ei.booth_id AS "boothId",
          b.name AS "boothName",
          b.booth_number AS "boothNumber",
          ei.mobile_no AS "mobileNo",
          NULL::text AS avatar,
          ei.social_influencer_scope AS "socialInfluencerScope",
          ei.profession,
          TRUE AS "isExternal"
        FROM external_influencers ei
        LEFT JOIN booths b ON ei.booth_id = b.id
        ${extWhere}
        ORDER BY ei.created_at DESC, ei.name ASC, ei.id ASC
        LIMIT 50
      `;

      const [res, extRes] = await Promise.all([
        executeVoterQuery(sql, values, tenantDbName),
        executeVoterQuery(extSql, extValues, tenantDbName),
      ]);
      return [...extRes.rows, ...res.rows].slice(0, 50);
    }

    const res = await executeVoterQuery(sql, values, tenantDbName);
    return res.rows;
  }

  private static enqueueMasterSyncForVoterIds(voterIds: string[], influencerId?: string | null): void {
    const ids = [...voterIds, ...(influencerId ? [influencerId] : [])].filter(Boolean);
    if (ids.length === 0) return;

    executeVoterQuery(
      `SELECT DISTINCT ac_id FROM voters WHERE id = ANY($1::uuid[]) AND ac_id IS NOT NULL`,
      [ids],
      null
    )
      .then((res) => {
        const acIds = (res.rows || []).map((r: any) => r.ac_id).filter(Boolean);
        if (acIds.length === 0) return;
        return import('../services/sync/masterVoterSyncQueue.service').then(({ MasterVoterSyncQueueService }) =>
          MasterVoterSyncQueueService.enqueueVoterSyncForAcs({
            acIds,
            source: 'bulk_assign_influencer',
          })
        );
      })
      .catch((err) => {
        logger.error('[VoterQueries] Master auto-sync queue error for bulkAssignInfluencer:', err);
      });
  }

  static async bulkAssignInfluencer(
    influencerId: string | null,
    influencerType: 'family' | 'social',
    voterIds: string[],
    tenantDbName?: string | null,
    socialInfluencerScope?: 'booth' | 'ac' | null
  ): Promise<number> {
    const safeVoterIds = voterIds || [];

    if (influencerType === 'social') {
      let updatedCount = 0;
      let isExternalInfluencer = false;

      if (influencerId) {
        const extCheck = await executeVoterQuery(
          `SELECT id FROM external_influencers WHERE id = $1 LIMIT 1`,
          [influencerId],
          tenantDbName
        );
        isExternalInfluencer = extCheck.rows.length > 0;
      }

      if (safeVoterIds.length > 0) {
        if (!influencerId) {
          // Capture affected social influencers before unlinking
          const affectedRes = await executeVoterQuery(
            `SELECT DISTINCT social_influencer_id AS id
             FROM voters
             WHERE id = ANY($1::uuid[]) AND social_influencer_id IS NOT NULL`,
            [safeVoterIds],
            tenantDbName
          );
          const affectedInfluencerIds = affectedRes.rows.map((r: any) => r.id).filter(Boolean);

          const res = await executeVoterQuery(
            `UPDATE voters 
             SET social_influencer_id = NULL, external_social_influencer_id = NULL, updated_at = NOW() 
             WHERE id = ANY($1::uuid[])`,
            [safeVoterIds],
            tenantDbName
          );
          updatedCount = res.rowCount || 0;

          // Auto-remove social_influencer_scope for any affected voter influencer whose assigned voters dropped to 0
          if (affectedInfluencerIds.length > 0) {
            await executeVoterQuery(
              `UPDATE voters v
               SET social_influencer_scope = NULL, updated_at = NOW()
               WHERE v.id = ANY($1::uuid[])
                 AND NOT EXISTS (
                   SELECT 1 FROM voters sv WHERE sv.social_influencer_id = v.id
                 )`,
              [affectedInfluencerIds],
              tenantDbName
            );
          }
        } else if (isExternalInfluencer) {
          const res = await executeVoterQuery(
            `UPDATE voters 
             SET external_social_influencer_id = $1, social_influencer_id = NULL, updated_at = NOW() 
             WHERE id = ANY($2::uuid[])`,
            [influencerId, safeVoterIds],
            tenantDbName
          );
          updatedCount = res.rowCount || 0;
        } else {
          const res = await executeVoterQuery(
            `UPDATE voters 
             SET social_influencer_id = $1, external_social_influencer_id = NULL, updated_at = NOW() 
             WHERE id = ANY($2::uuid[])`,
            [influencerId, safeVoterIds],
            tenantDbName
          );
          updatedCount = res.rowCount || 0;
        }
      }

      if (influencerId) {
        if (isExternalInfluencer) {
          if (socialInfluencerScope !== undefined) {
            const scopeVal = toSocialScope(socialInfluencerScope) || 'booth';
            await executeVoterQuery(
              `UPDATE external_influencers SET social_influencer_scope = $2, updated_at = NOW() WHERE id = $1`,
              [influencerId, scopeVal],
              tenantDbName
            );
          }
        } else if (socialInfluencerScope !== undefined) {
          const scopeVal = toSocialScope(socialInfluencerScope);
          await executeVoterQuery(
            `UPDATE voters SET social_influencer_scope = $2, updated_at = NOW() WHERE id = $1`,
            [influencerId, scopeVal],
            tenantDbName
          );
        } else {
          await executeVoterQuery(
            `UPDATE voters SET social_influencer_scope = COALESCE(social_influencer_scope, 'booth'), updated_at = NOW() WHERE id = $1`,
            [influencerId],
            tenantDbName
          );
        }
      }
      if (!tenantDbName || !tenantDbName.trim()) {
        this.enqueueMasterSyncForVoterIds(safeVoterIds, isExternalInfluencer ? null : influencerId);
      }
      return updatedCount;
    }

    if (safeVoterIds.length === 0) return 0;

    // --- Family Influencer Assignment ---
    const pool = tenantDbName && tenantDbName.trim() ? getTenantDbPool(tenantDbName.trim()) : dbPool;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      if (!influencerId) {
        // Capture affected family influencers before unlinking
        const affectedRes = await client.query(
          `SELECT DISTINCT family_influencer_id AS id
           FROM voters
           WHERE id = ANY($1::uuid[]) AND family_influencer_id IS NOT NULL`,
          [safeVoterIds]
        );
        const affectedInfluencerIds = affectedRes.rows.map((r: any) => r.id).filter(Boolean);

        // Unlinking family influencer
        const res = await client.query(
          `UPDATE voters 
           SET family_influencer_id = NULL, updated_at = NOW() 
           WHERE id = ANY($1::uuid[])`,
          [safeVoterIds]
        );

        // Auto-remove is_family_influencer for any affected influencer whose assigned members dropped to 0
        if (affectedInfluencerIds.length > 0) {
          await client.query(
            `UPDATE voters v
             SET is_family_influencer = FALSE, updated_at = NOW()
             WHERE v.id = ANY($1::uuid[])
               AND NOT EXISTS (
                 SELECT 1 FROM voters fv WHERE fv.family_influencer_id = v.id
               )`,
            [affectedInfluencerIds]
          );
        }

        await client.query('COMMIT');
        if (!tenantDbName || !tenantDbName.trim()) {
          this.enqueueMasterSyncForVoterIds(safeVoterIds, influencerId);
        }
        return res.rowCount || 0;
      }

      // 1. Fetch Influencer Details
      const infRes = await client.query(
        `SELECT v.id, v.family_id AS "familyId", v.booth_id AS "boothId", v.house_no AS "houseNo",
                v.age, v.gender, v.first_name AS "firstName", v.eng_first_name AS "engFirstName",
                v.middle_name AS "middleName", v.eng_middle_name AS "engMiddleName",
                v.surname, v.eng_surname AS "engSurname", b.booth_number AS "boothNumber"
         FROM voters v
         LEFT JOIN booths b ON v.booth_id = b.id
         WHERE v.id = $1`,
        [influencerId]
      );
      const influencer = infRes.rows[0];
      if (!influencer) {
        await client.query('ROLLBACK');
        return 0;
      }

      let familyId = influencer.familyId;
      if (!familyId) {
        const boothNo = influencer.boothNumber ? String(influencer.boothNumber).padStart(3, '0') : '000';
        const cleanHouse = (influencer.houseNo || 'NA').toUpperCase().replace(/[^A-Z0-9]/g, '');
        const randomSeq = Math.floor(100 + Math.random() * 900);
        familyId = `FAM-B${boothNo}-H${cleanHouse || 'NA'}-${randomSeq}`;

        await client.query(
          `UPDATE voters 
           SET family_id = $1, is_family_influencer = TRUE, family_influencer_id = NULL, updated_at = NOW()
           WHERE id = $2`,
          [familyId, influencerId]
        );
      } else {
        await client.query(
          `UPDATE voters 
           SET is_family_influencer = TRUE, family_influencer_id = NULL, updated_at = NOW()
           WHERE id = $1`,
          [influencerId]
        );
      }

      // 2. Fetch target voters details
      const targetRes = await client.query(
        `SELECT id
         FROM voters
         WHERE id = ANY($1::uuid[]) AND (is_family_influencer IS NOT TRUE)`,
        [voterIds]
      );
      const targetVoters = targetRes.rows;

      let updatedCount = 0;
      for (const member of targetVoters) {
        await client.query(
          `UPDATE voters
           SET family_influencer_id = $1, family_id = $2, updated_at = NOW()
           WHERE id = $3`,
          [influencerId, familyId, member.id]
        );
        updatedCount++;
      }

      await client.query('COMMIT');
      if (!tenantDbName || !tenantDbName.trim()) {
        this.enqueueMasterSyncForVoterIds(safeVoterIds, influencerId);
      }
      return updatedCount;
    } catch (err: any) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
      if (tenantDbName && tenantDbName.trim()) {
        await pool.end();
      }
    }
  }

  static async bulkAssignTags(options: {
    voterIds: string[];
    tags: VoterTag[];
    mode?: 'add' | 'remove' | 'replace';
    tenantDbName?: string | null;
  }): Promise<number> {
    const safeVoterIds = Array.from(new Set(options.voterIds.filter(Boolean)));
    if (safeVoterIds.length === 0) return 0;

    const cleanTags = toVoterTags(options.tags);
    const mode = options.mode || 'add';
    const tenantDbName = options.tenantDbName;

    let setClause = `tags = $2::text[]`;
    if (mode === 'add') {
      setClause = `tags = ARRAY(SELECT DISTINCT unnest(COALESCE(tags, '{}'::text[]) || $2::text[]))`;
    } else if (mode === 'remove') {
      setClause = `tags = ARRAY(SELECT t FROM unnest(COALESCE(tags, '{}'::text[])) AS t WHERE NOT (t = ANY($2::text[])))`;
    }

    const res = await executeVoterQuery(
      `UPDATE voters
       SET ${setClause}, updated_at = NOW()
       WHERE id = ANY($1::uuid[])
       RETURNING id, epic_no AS "epicNo", tags, updated_at AS "updatedAt"`,
      [safeVoterIds, cleanTags],
      tenantDbName
    );

    const updatedCount = res.rowCount || res.rows.length;

    if (updatedCount > 0) {
      if (tenantDbName && tenantDbName.trim()) {
        invalidateTenantDashboardCache(tenantDbName).catch(() => { });

        // Non-blocking single-query batch sync of updated tags to Master DB
        const syncPayload = res.rows
          .filter((r: any) => r.epicNo)
          .map((r: any) => ({
            epic_no: r.epicNo,
            tags: Array.isArray(r.tags) ? r.tags : [],
            updated_at: r.updatedAt || new Date().toISOString(),
          }));

        if (syncPayload.length > 0) {
          query(
            `UPDATE voters AS m
             SET tags = COALESCE((
                   SELECT ARRAY_AGG(elem)
                   FROM jsonb_array_elements_text(u.tags_json) AS elem
                 ), '{}'::text[]),
                 updated_at = u.updated_at::timestamptz
             FROM (
               SELECT
                 item->>'epic_no' AS epic_no,
                 item->'tags' AS tags_json,
                 item->>'updated_at' AS updated_at
               FROM jsonb_array_elements($1::jsonb) AS item
             ) AS u
             WHERE m.epic_no = u.epic_no
               AND (m.updated_at IS NULL OR u.updated_at::timestamptz >= m.updated_at)`,
            [JSON.stringify(syncPayload)]
          ).catch((err) => {
            logger.error('[VoterQueries] Background Master tag sync error:', err);
          });
        }
      } else {
        this.enqueueMasterSyncForVoterIds(safeVoterIds, null);
      }
    }

    return updatedCount;
  }

  static async deleteVoter(id: string, tenantDbName?: string | null): Promise<boolean> {
    const res = await executeVoterQuery(`DELETE FROM voters WHERE id = $1 RETURNING booth_id`, [id], tenantDbName);
    const deleted = (res.rowCount || 0) > 0;
    const deletedBoothId = res.rows[0]?.booth_id || null;
    if (deleted && deletedBoothId) {
      await syncBoothTotalVoters([deletedBoothId], tenantDbName);
    } else if (deleted && tenantDbName) {
      await invalidateTenantDashboardCache(tenantDbName);
    }
    if (deleted && tenantDbName && tenantDbName.trim()) {
      syncTenantTotalVoters(tenantDbName).catch(() => { });
      const tenantPool = getTenantDbPool(tenantDbName.trim());
      MasterAutoSyncService.syncEntityToMaster(tenantPool, 'voter', id, 'DELETE', { id }).catch((err) => {
        logger.error(`[VoterQueries] AutoSync error for voter delete '${id}':`, err);
      });
    }
    return deleted;
  }

  static async getVoterStats(params: Partial<VoterFilterParams>): Promise<VoterStats> {
    const conditions: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (params.search && params.search.trim()) {
      const sr = buildVoterSearchCondition(params.search, '', paramIndex);
      conditions.push(sr.clause);
      values.push(...sr.values);
      paramIndex = sr.nextParamIndex;
    }

    if (params.boothId && params.boothId !== 'All' && params.boothId !== 'all') {
      conditions.push(`booth_id = $${paramIndex}`);
      values.push(params.boothId);
      paramIndex++;
    }

    if (params.acId && params.acId !== 'All' && params.acId !== 'all') {
      conditions.push(`ac_id = $${paramIndex}`);
      values.push(params.acId);
      paramIndex++;
    } else if (params.acIds && params.acIds.length > 0) {
      conditions.push(`ac_id = ANY($${paramIndex}::uuid[])`);
      values.push(params.acIds);
      paramIndex++;
    }

    if (params.pcId && params.pcId !== 'All' && params.pcId !== 'all') {
      conditions.push(`pc_id = $${paramIndex}`);
      values.push(params.pcId);
      paramIndex++;
    }

    if (params.districtId) {
      conditions.push(`district_id = $${paramIndex}`);
      values.push(params.districtId);
      paramIndex++;
    }

    if (params.stateId) {
      conditions.push(`state_id = $${paramIndex}`);
      values.push(params.stateId);
      paramIndex++;
    }

    if (params.gender && params.gender.toLowerCase() !== 'all') {
      conditions.push(`LOWER(gender) = LOWER($${paramIndex})`);
      values.push(params.gender);
      paramIndex++;
    }


    const rawStatus = (params.status || (params as any).isVoted || '').toString().trim().toLowerCase();
    if (rawStatus && rawStatus !== 'all') {
      if (rawStatus === 'voted') {
        conditions.push(`LOWER(status) = 'voted'`);
      } else if (rawStatus === 'not_voted') {
        conditions.push(`(status IS NULL OR LOWER(status) != 'voted')`);
      } else {
        conditions.push(`LOWER(status) = LOWER($${paramIndex})`);
        values.push(params.status);
        paramIndex++;
      }
    }

    if (params.isDead !== undefined && params.isDead !== '' && params.isDead !== 'all') {
      const isDeadBool = params.isDead === true || params.isDead === 'true' || params.isDead === 'dead';
      conditions.push(`is_dead = $${paramIndex}`);
      values.push(isDeadBool);
      paramIndex++;
    }

    if (params.religionId && params.religionId !== 'All') {
      conditions.push(`religion_id = $${paramIndex}`);
      values.push(params.religionId);
      paramIndex++;
    }

    if (params.casteId && params.casteId !== 'All') {
      conditions.push(`caste_id = $${paramIndex}`);
      values.push(params.casteId);
      paramIndex++;
    }

    if (params.partyId && params.partyId !== 'All' && params.partyId !== 'all') {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(params.partyId);
      if (isUuid) {
        conditions.push(`party_id = $${paramIndex}`);
        values.push(params.partyId);
        paramIndex++;
      } else {
        conditions.push(`EXISTS (SELECT 1 FROM parties p WHERE p.id = voters.party_id AND (p.name ILIKE $${paramIndex} OR p.abbreviation ILIKE $${paramIndex}))`);
        values.push(params.partyId);
        paramIndex++;
      }
    }

    if (params.ageGroup && params.ageGroup.includes('-')) {
      const [minAgeStr, maxAgeStr] = params.ageGroup.split('-');
      const minAge = parseInt(minAgeStr, 10);
      const maxAge = parseInt(maxAgeStr, 10);
      if (!isNaN(minAge) && !isNaN(maxAge)) {
        conditions.push(`age >= $${paramIndex} AND age <= $${paramIndex + 1}`);
        values.push(minAge, maxAge);
        paramIndex += 2;
      }
    }

    if (params.familyInfluencerId) {
      conditions.push(`family_influencer_id = $${paramIndex}`);
      values.push(params.familyInfluencerId);
      paramIndex++;
    }

    if (params.socialInfluencerId) {
      conditions.push(`(social_influencer_id = $${paramIndex} OR external_social_influencer_id = $${paramIndex})`);
      values.push(params.socialInfluencerId);
      paramIndex++;
    }

    if (params.influencerRole === 'family') {
      conditions.push(`is_family_influencer = TRUE`);
    } else if (params.influencerRole === 'social') {
      conditions.push(`social_influencer_scope IS NOT NULL`);
    } else if (params.influencerRole === 'any') {
      conditions.push(`(is_family_influencer = TRUE OR social_influencer_scope IS NOT NULL)`);
    } else {
      const isFam = params.isFamilyInfluencer === true || params.isFamilyInfluencer === 'true';
      const socScope = params.socialInfluencerScope;

      if (isFam && socScope) {
        if (socScope === 'ac' || socScope === 'booth') {
          conditions.push(`(is_family_influencer = TRUE OR social_influencer_scope = '${socScope}')`);
        } else {
          conditions.push(`(is_family_influencer = TRUE OR social_influencer_scope IS NOT NULL)`);
        }
      } else if (isFam) {
        conditions.push(`is_family_influencer = TRUE`);
      } else if (socScope === 'ac' || socScope === 'booth') {
        conditions.push(`social_influencer_scope = '${socScope}'`);
      } else if (socScope === 'any' || socScope === 'true') {
        conditions.push(`social_influencer_scope IS NOT NULL`);
      }
    }

    if (params.influencerStatus === 'assigned') {
      conditions.push(`(family_influencer_id IS NOT NULL OR social_influencer_id IS NOT NULL OR external_social_influencer_id IS NOT NULL)`);
    } else if (params.influencerStatus === 'unassigned') {
      conditions.push(`(family_influencer_id IS NULL AND social_influencer_id IS NULL AND external_social_influencer_id IS NULL)`);
    }




    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const sql = `
      WITH filtered_voters AS (
        SELECT gender
        FROM voters
        ${whereClause}
      )
      SELECT 
        COUNT(*)::int AS "totalVoters",
        COUNT(*) FILTER (WHERE LOWER(gender) = 'male')::int AS "maleVoters",
        COUNT(*) FILTER (WHERE LOWER(gender) = 'female')::int AS "femaleVoters",
        COUNT(*) FILTER (WHERE LOWER(gender) NOT IN ('male', 'female'))::int AS "otherVoters",
        '{}'::json AS "voterTypeCounts"
      FROM filtered_voters;
    `;

    const res = await executeVoterQuery(sql, values, params.tenantDbName);
    const stats = res.rows[0] || {
      totalVoters: 0,
      maleVoters: 0,
      femaleVoters: 0,
      otherVoters: 0,
      voterTypeCounts: {},
    };

    return {
      totalVoters: stats.totalVoters || 0,
      maleVoters: stats.maleVoters || 0,
      femaleVoters: stats.femaleVoters || 0,
      otherVoters: stats.otherVoters || 0,
      voterTypeCounts: stats.voterTypeCounts || {},
    };
  }

  static async getVotersForExport(params: VoterFilterParams, page: number = 1, limit: number = 5000): Promise<any[]> {
    const offset = (page - 1) * limit;
    const conditions: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (params.search && params.search.trim()) {
      const sr = buildVoterSearchCondition(params.search, 'v', paramIndex);
      conditions.push(sr.clause);
      values.push(...sr.values);
      paramIndex = sr.nextParamIndex;
    }

    if (params.boothId) {
      conditions.push(`v.booth_id = $${paramIndex}`);
      values.push(params.boothId);
      paramIndex++;
    }

    if (params.acId) {
      conditions.push(`v.ac_id = $${paramIndex}`);
      values.push(params.acId);
      paramIndex++;
    } else if (params.acIds && params.acIds.length > 0) {
      conditions.push(`v.ac_id = ANY($${paramIndex}::uuid[])`);
      values.push(params.acIds);
      paramIndex++;
    }

    if (params.gender) {
      conditions.push(`v.gender ILIKE $${paramIndex}`);
      values.push(params.gender);
      paramIndex++;
    }


    if (params.religionId) {
      conditions.push(`v.religion_id = $${paramIndex}`);
      values.push(params.religionId);
      paramIndex++;
    }

    if (params.casteId) {
      conditions.push(`v.caste_id = $${paramIndex}`);
      values.push(params.casteId);
      paramIndex++;
    }



    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const sql = `
      SELECT 
        v.id,
        v.epic_no AS "epicNo",
        st.name AS "stateName",
        dt.name AS "districtName",
        pc.name AS "pcName",
        ac.name AS "acName",
        b.name AS "boothName",
        b.booth_number AS "boothNumber",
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
        rel.name AS "religionName",
        cst.name AS "casteName",
        v.subcaste_name AS "subcasteName",
        NULL::text AS "voterType",
        v.status,
        v.is_dead AS "isDead",
        v.blood_group AS "bloodGroup",
        v.taluka,
        v.village,
        v.full_address AS "fullAddress",
        v.voter_address AS "voterAddress",
        p.name AS "partyName",
        CONCAT_WS(' ', NULLIF(fi.eng_first_name, ''), NULLIF(fi.eng_middle_name, ''), NULLIF(fi.eng_surname, '')) AS "familyInfluencerName",
        CONCAT_WS(' ', NULLIF(si.eng_first_name, ''), NULLIF(si.eng_middle_name, ''), NULLIF(si.eng_surname, '')) AS "socialInfluencerName",
        COALESCE(fic.cnt, 0) AS "familyInfluencedCount",
        COALESCE(sic.cnt, 0) AS "socialInfluencedCount"
      FROM voters v
      LEFT JOIN states st ON v.state_id = st.id
      LEFT JOIN districts dt ON v.district_id = dt.id
      LEFT JOIN parliamentary_constituencies pc ON v.pc_id = pc.id
      LEFT JOIN assembly_constituencies ac ON v.ac_id = ac.id
      LEFT JOIN booths b ON v.booth_id = b.id
      LEFT JOIN religions rel ON v.religion_id = rel.id
      LEFT JOIN castes cst ON v.caste_id = cst.id
      LEFT JOIN parties p ON v.party_id = p.id
      LEFT JOIN voters fi ON v.family_influencer_id = fi.id
      LEFT JOIN voters si ON v.social_influencer_id = si.id
      LEFT JOIN LATERAL (
        SELECT COUNT(*)::int AS cnt FROM voters fv WHERE fv.family_influencer_id = v.id
      ) fic ON (v.is_family_influencer = TRUE)
      LEFT JOIN LATERAL (
        SELECT COUNT(*)::int AS cnt FROM voters sv WHERE sv.social_influencer_id = v.id
      ) sic ON (v.social_influencer_scope IS NOT NULL)
      ${whereClause}
      ORDER BY b.booth_number ASC NULLS LAST, v.serial_no ASC NULLS LAST
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    const res = await executeVoterQuery(sql, [...values, limit, offset], params.tenantDbName);
    return res.rows;
  }

  static async getFamilyCandidates(params: FamilyCandidateParams): Promise<{
    data: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    influencer: any;
  }> {
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(params.limit) || 10));
    const offset = (page - 1) * limit;

    // 1. Fetch influencer metadata
    const influencerSql = `
      SELECT 
        v.id,
        v.epic_no AS "epicNo",
        CONCAT_WS(' ', NULLIF(v.eng_first_name, ''), NULLIF(v.eng_middle_name, ''), NULLIF(v.eng_surname, '')) AS "engName",
        CONCAT_WS(' ', NULLIF(v.first_name, ''), NULLIF(v.middle_name, ''), NULLIF(v.surname, '')) AS "name",
        v.surname,
        v.eng_surname AS "engSurname",
        v.booth_id AS "boothId",
        b.name AS "boothName",
        b.booth_number AS "boothNumber",
        v.section_no AS "sectionNo",
        v.house_no AS "houseNo",
        v.avatar,
        (SELECT COUNT(*)::int FROM voters fv WHERE fv.family_influencer_id = v.id) AS "familyInfluencedCount"
      FROM voters v
      LEFT JOIN booths b ON v.booth_id = b.id
      WHERE v.id = $1
    `;
    const infRes = await executeVoterQuery(influencerSql, [params.influencerId], params.tenantDbName);
    let influencer = infRes.rows[0] || null;

    if (!influencer) {
      const extInfSql = `
        SELECT
          ei.id,
          'EXTERNAL' AS "epicNo",
          ei.name AS "engName",
          ei.name AS "name",
          b.ac_id AS "acId",
          ac.name AS "acName",
          ei.booth_id AS "boothId",
          b.name AS "boothName",
          b.booth_number AS "boothNumber",
          NULL::int AS "sectionNo",
          NULL::text AS "houseNo",
          NULL::text AS avatar,
          ei.mobile_no AS "mobileNo",
          ei.profession,
          ei.social_influencer_scope AS "socialInfluencerScope",
          TRUE AS "isExternal",
          (SELECT COUNT(*)::int FROM voters sv WHERE sv.external_social_influencer_id = ei.id) AS "socialInfluencedCount"
        FROM external_influencers ei
        LEFT JOIN booths b ON ei.booth_id = b.id
        LEFT JOIN assembly_constituencies ac ON b.ac_id = ac.id
        WHERE ei.id = $1
      `;
      const extInfRes = await executeVoterQuery(extInfSql, [params.influencerId], params.tenantDbName);
      influencer = extInfRes.rows[0] || null;
    }

    const influencerHouseNo = influencer?.houseNo ? String(influencer.houseNo).trim() : null;
    const influencerSurname = influencer?.surname ? String(influencer.surname).trim() : null;
    const influencerEngSurname = influencer?.engSurname ? String(influencer.engSurname).trim() : null;
    const activeBoothId = params.boothId || influencer?.boothId || null;

    // 2. Build candidate conditions (a family influencer cannot be under another family influencer)
    const conditions: string[] = ['v.id != $1', '(v.is_family_influencer IS NOT TRUE)'];
    const values: any[] = [params.influencerId];
    let paramIndex = 2;

    if (activeBoothId) {
      conditions.push(`v.booth_id = $${paramIndex}`);
      values.push(activeBoothId);
      paramIndex++;
    }

    if (params.search && params.search.trim()) {
      const sr = buildVoterSearchCondition(params.search, 'v', paramIndex, { includeMiddleNames: true, includeSerialNo: true });
      conditions.push(sr.clause);
      values.push(...sr.values);
      paramIndex = sr.nextParamIndex;
    }

    if (params.sameHouseOnly === true || params.sameHouseOnly === 'true') {
      if (influencerHouseNo) {
        conditions.push(`v.house_no IS NOT NULL AND LOWER(TRIM(v.house_no)) = LOWER(TRIM($${paramIndex}))`);
        values.push(influencerHouseNo);
        paramIndex++;
      }
    } else if (params.houseNo && params.houseNo.trim()) {
      conditions.push(`LOWER(TRIM(v.house_no)) = LOWER(TRIM($${paramIndex}))`);
      values.push(params.houseNo.trim());
      paramIndex++;
    }

    if (params.sameSurnameOnly === true || params.sameSurnameOnly === 'true') {
      const surnameConditions: string[] = [];
      if (influencerSurname) {
        surnameConditions.push(`LOWER(TRIM(v.surname)) = LOWER(TRIM($${paramIndex}))`);
        values.push(influencerSurname);
        paramIndex++;
      }
      if (influencerEngSurname) {
        surnameConditions.push(`LOWER(TRIM(v.eng_surname)) = LOWER(TRIM($${paramIndex}))`);
        values.push(influencerEngSurname);
        paramIndex++;
      }
      if (surnameConditions.length > 0) {
        conditions.push(`(${surnameConditions.join(' OR ')})`);
      }
    }

    if (params.unassignedOnly === true || params.unassignedOnly === 'true') {
      conditions.push(`v.family_influencer_id IS NULL`);
    }

    if (params.sectionNo !== undefined && params.sectionNo !== '') {
      conditions.push(`v.section_no = $${paramIndex}`);
      values.push(Number(params.sectionNo));
      paramIndex++;
    }

    if (params.gender && params.gender.trim()) {
      conditions.push(`v.gender ILIKE $${paramIndex}`);
      values.push(params.gender.trim());
      paramIndex++;
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    // 3. Count total
    const countSql = `SELECT COUNT(*)::int AS total FROM voters v ${whereClause}`;
    const countRes = await executeVoterQuery(countSql, values, params.tenantDbName);
    const total = countRes.rows[0]?.total || 0;
    const totalPages = Math.ceil(total / limit) || 1;

    // 4. Smart Order Priority:
    let sameHouseCase = '1';
    let sameSurnameCase = '1';

    if (influencerHouseNo) {
      sameHouseCase = `CASE WHEN v.house_no IS NOT NULL AND LOWER(TRIM(v.house_no)) = LOWER(TRIM('${influencerHouseNo.replace(/'/g, "''")}')) THEN 0 ELSE 1 END`;
    }
    if (influencerSurname || influencerEngSurname) {
      const surnameChecks: string[] = [];
      if (influencerSurname) surnameChecks.push(`LOWER(TRIM(v.surname)) = LOWER(TRIM('${influencerSurname.replace(/'/g, "''")}'))`);
      if (influencerEngSurname) surnameChecks.push(`LOWER(TRIM(v.eng_surname)) = LOWER(TRIM('${influencerEngSurname.replace(/'/g, "''")}'))`);
      sameSurnameCase = `CASE WHEN (${surnameChecks.join(' OR ')}) THEN 0 ELSE 1 END`;
    }

    const dataSql = `
      SELECT 
        v.id,
        v.epic_no AS "epicNo",
        v.serial_no AS "serialNo",
        v.section_no AS "sectionNo",
        v.house_no AS "houseNo",
        v.first_name AS "firstName",
        v.eng_first_name AS "engFirstName",
        v.middle_name AS "middleName",
        v.eng_middle_name AS "engMiddleName",
        v.surname AS "surname",
        v.eng_surname AS "engSurname",
        v.gender,
        v.age,
        v.mobile_no AS "mobileNo",
        v.avatar,
        v.booth_id AS "boothId",
        b.name AS "boothName",
        b.booth_number AS "boothNumber",
        v.family_influencer_id AS "familyInfluencerId",
        CONCAT_WS(' ', NULLIF(fi.eng_first_name, ''), NULLIF(fi.eng_middle_name, ''), NULLIF(fi.eng_surname, '')) AS "familyInfluencerName",
        (v.family_influencer_id IS NOT NULL) AS "isAlreadyLinked",
        ${influencerHouseNo ? `(v.house_no IS NOT NULL AND LOWER(TRIM(v.house_no)) = LOWER(TRIM('${influencerHouseNo.replace(/'/g, "''")}')))` : 'FALSE'} AS "isSameHouse",
        ${(influencerSurname || influencerEngSurname) ? `((v.surname IS NOT NULL AND LOWER(TRIM(v.surname)) = LOWER(TRIM('${(influencerSurname || '').replace(/'/g, "''")}'))) OR (v.eng_surname IS NOT NULL AND LOWER(TRIM(v.eng_surname)) = LOWER(TRIM('${(influencerEngSurname || '').replace(/'/g, "''")}'))))` : 'FALSE'} AS "isSameSurname"
      FROM voters v
      LEFT JOIN booths b ON v.booth_id = b.id
      LEFT JOIN voters fi ON v.family_influencer_id = fi.id
      ${whereClause}
      ORDER BY 
        ${sameHouseCase} ASC,
        ${sameSurnameCase} ASC,
        b.booth_number ASC NULLS LAST,
        v.serial_no ASC NULLS LAST,
        v.id ASC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    const dataRes = await executeVoterQuery(dataSql, [...values, limit, offset], params.tenantDbName);

    return {
      data: dataRes.rows,
      total,
      page,
      limit,
      totalPages,
      influencer,
    };
  }

  static async getSocialCandidates(params: SocialCandidateParams): Promise<{
    data: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    influencer: any;
  }> {
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(params.limit) || 10));
    const offset = (page - 1) * limit;

    // 1. Fetch influencer metadata
    const influencerSql = `
      SELECT 
        v.id,
        v.epic_no AS "epicNo",
        CONCAT_WS(' ', NULLIF(v.eng_first_name, ''), NULLIF(v.eng_middle_name, ''), NULLIF(v.eng_surname, '')) AS "engName",
        CONCAT_WS(' ', NULLIF(v.first_name, ''), NULLIF(v.middle_name, ''), NULLIF(v.surname, '')) AS "name",
        v.ac_id AS "acId",
        ac.name AS "acName",
        v.booth_id AS "boothId",
        b.name AS "boothName",
        b.booth_number AS "boothNumber",
        v.section_no AS "sectionNo",
        v.house_no AS "houseNo",
        v.avatar,
        v.social_influencer_scope AS "socialInfluencerScope",
        (SELECT COUNT(*)::int FROM voters sv WHERE sv.social_influencer_id = v.id) AS "socialInfluencedCount"
      FROM voters v
      LEFT JOIN booths b ON v.booth_id = b.id
      LEFT JOIN assembly_constituencies ac ON v.ac_id = ac.id
      WHERE v.id = $1
    `;
    const infRes = await executeVoterQuery(influencerSql, [params.influencerId], params.tenantDbName);
    let influencer = infRes.rows[0] || null;

    if (!influencer) {
      const extInfSql = `
        SELECT
          ei.id,
          'EXTERNAL' AS "epicNo",
          ei.name AS "engName",
          ei.name AS "name",
          b.ac_id AS "acId",
          ac.name AS "acName",
          ei.booth_id AS "boothId",
          b.name AS "boothName",
          b.booth_number AS "boothNumber",
          NULL::int AS "sectionNo",
          NULL::text AS "houseNo",
          NULL::text AS avatar,
          ei.mobile_no AS "mobileNo",
          ei.profession,
          ei.social_influencer_scope AS "socialInfluencerScope",
          TRUE AS "isExternal",
          (SELECT COUNT(*)::int FROM voters sv WHERE sv.external_social_influencer_id = ei.id) AS "socialInfluencedCount"
        FROM external_influencers ei
        LEFT JOIN booths b ON ei.booth_id = b.id
        LEFT JOIN assembly_constituencies ac ON b.ac_id = ac.id
        WHERE ei.id = $1
      `;
      const extInfRes = await executeVoterQuery(extInfSql, [params.influencerId], params.tenantDbName);
      influencer = extInfRes.rows[0] || null;
    }

    const activeBoothId = params.boothId || influencer?.boothId || null;
    const activeAcId = influencer?.acId || null;
    const isAcMode =
      params.acWise === true || params.acWise === 'true'
        ? true
        : params.acWise === false || params.acWise === 'false'
          ? false
          : influencer?.socialInfluencerScope === 'ac';
    const influencerSectionNo = influencer?.sectionNo;

    // 2. Build candidate conditions
    const conditions: string[] = ['v.id != $1'];
    const values: any[] = [params.influencerId];
    let paramIndex = 2;

    if (isAcMode && activeAcId) {
      conditions.push(`v.ac_id = $${paramIndex}`);
      values.push(activeAcId);
      paramIndex++;
    } else if (activeBoothId) {
      conditions.push(`v.booth_id = $${paramIndex}`);
      values.push(activeBoothId);
      paramIndex++;
    }

    if (params.search && params.search.trim()) {
      const sr = buildVoterSearchCondition(params.search, 'v', paramIndex, { includeMiddleNames: true, includeSerialNo: true });
      conditions.push(sr.clause);
      values.push(...sr.values);
      paramIndex = sr.nextParamIndex;
    }

    if (params.sectionNo !== undefined && params.sectionNo !== '') {
      conditions.push(`v.section_no = $${paramIndex}`);
      values.push(Number(params.sectionNo));
      paramIndex++;
    }

    if (params.unassignedOnly === true || params.unassignedOnly === 'true') {
      conditions.push(`(v.social_influencer_id IS NULL AND v.external_social_influencer_id IS NULL)`);
    }

    if (params.gender && params.gender.trim()) {
      conditions.push(`v.gender ILIKE $${paramIndex}`);
      values.push(params.gender.trim());
      paramIndex++;
    }


    if (params.casteId && params.casteId.trim()) {
      conditions.push(`v.caste_id = $${paramIndex}`);
      values.push(params.casteId.trim());
      paramIndex++;
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    // 3. Count total
    const countSql = `SELECT COUNT(*)::int AS total FROM voters v ${whereClause}`;
    const countRes = await executeVoterQuery(countSql, values, params.tenantDbName);
    const total = countRes.rows[0]?.total || 0;
    const totalPages = Math.ceil(total / limit) || 1;

    // 4. Smart Order Priority: matching booth (in AC mode), matching section first, then serial number
    const sameBoothOrder = (isAcMode && activeBoothId)
      ? `CASE WHEN v.booth_id = '${String(activeBoothId).replace(/'/g, "''")}' THEN 0 ELSE 1 END ASC,`
      : '';
    const sameSectionCase = (influencerSectionNo !== undefined && influencerSectionNo !== null && !isNaN(Number(influencerSectionNo)))
      ? `CASE WHEN v.section_no = ${Number(influencerSectionNo)} THEN 0 ELSE 1 END`
      : 'CASE WHEN TRUE THEN 1 ELSE 1 END';

    const dataSql = `
      SELECT 
        v.id,
        v.epic_no AS "epicNo",
        v.serial_no AS "serialNo",
        v.section_no AS "sectionNo",
        v.house_no AS "houseNo",
        v.first_name AS "firstName",
        v.eng_first_name AS "engFirstName",
        v.middle_name AS "middleName",
        v.eng_middle_name AS "engMiddleName",
        v.surname AS "surname",
        v.eng_surname AS "engSurname",
        v.gender,
        v.age,
        v.mobile_no AS "mobileNo",
        NULL::text AS "voterType",
        c.name AS "casteName",
        v.avatar,
        v.booth_id AS "boothId",
        b.name AS "boothName",
        b.booth_number AS "boothNumber",
        COALESCE(v.social_influencer_id, v.external_social_influencer_id) AS "socialInfluencerId",
        COALESCE(NULLIF(CONCAT_WS(' ', NULLIF(si.eng_first_name, ''), NULLIF(si.eng_middle_name, ''), NULLIF(si.eng_surname, '')), ''), esi.name) AS "socialInfluencerName",
        (v.social_influencer_id IS NOT NULL OR v.external_social_influencer_id IS NOT NULL) AS "isAlreadyLinked",
        ${(influencerSectionNo !== undefined && influencerSectionNo !== null && !isNaN(Number(influencerSectionNo))) ? `(v.section_no = ${Number(influencerSectionNo)})` : 'FALSE'} AS "isSameSection"
      FROM voters v
      LEFT JOIN booths b ON v.booth_id = b.id
      LEFT JOIN castes c ON v.caste_id = c.id
      LEFT JOIN voters si ON v.social_influencer_id = si.id
      LEFT JOIN external_influencers esi ON v.external_social_influencer_id = esi.id
      ${whereClause}
      ORDER BY 
        ${sameBoothOrder}
        ${sameSectionCase} ASC,
        b.booth_number ASC NULLS LAST,
        v.serial_no ASC NULLS LAST,
        v.id ASC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    const dataRes = await executeVoterQuery(dataSql, [...values, limit, offset], params.tenantDbName);

    return {
      data: dataRes.rows,
      total,
      page,
      limit,
      totalPages,
      influencer,
    };
  }

  /**
   * High-performance Society / Vistar / Area Grouping Query
   * Aggregates voter count, households, gender breakdown, and booth associations.
   */
  static async getSocietiesPaginated(
    params: {
      search?: string;
      boothId?: string;
      boothIds?: string[];
      acId?: string;
      wardId?: string;
      page?: number;
      limit?: number;
    },
    tenantDbName?: string | null
  ): Promise<{
    data: SocietyGroupItem[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(params.limit) || 20));
    const offset = (page - 1) * limit;

    const conditions: string[] = [
      "v.voter_address IS NOT NULL",
      "TRIM(v.voter_address) != ''",
      "v.voter_address NOT LIKE '(%'",
    ];
    const values: any[] = [];
    let paramIndex = 1;

    if (params.boothId && params.boothId !== 'All' && params.boothId !== 'all') {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(params.boothId);
      if (isUuid) {
        conditions.push(`v.booth_id = $${paramIndex}`);
        values.push(params.boothId);
        paramIndex++;
      } else {
        conditions.push(`EXISTS (SELECT 1 FROM booths b WHERE b.id = v.booth_id AND b.booth_number::text = $${paramIndex})`);
        values.push(params.boothId);
        paramIndex++;
      }
    } else if (params.boothIds && params.boothIds.length > 0) {
      conditions.push(`v.booth_id = ANY($${paramIndex}::uuid[])`);
      values.push(params.boothIds);
      paramIndex++;
    }

    if (params.acId && params.acId !== 'All' && params.acId !== 'all') {
      conditions.push(`v.ac_id = $${paramIndex}`);
      values.push(params.acId);
      paramIndex++;
    }

    if (params.wardId && params.wardId !== 'All' && params.wardId !== 'all') {
      conditions.push(`v.ward_id = $${paramIndex}`);
      values.push(params.wardId);
      paramIndex++;
    }

    if (params.search && params.search.trim()) {
      conditions.push(`v.voter_address ILIKE $${paramIndex}`);
      values.push(`%${params.search.trim()}%`);
      paramIndex++;
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    const countSql = `
      SELECT COUNT(DISTINCT TRIM(v.voter_address))::int AS total
      FROM voters v
      ${whereClause}
    `;

    const dataSql = `
      SELECT 
        TRIM(v.voter_address) AS "societyName",
        COUNT(v.id)::int AS "totalVoters",
        COUNT(CASE WHEN v.gender ILIKE 'male' THEN 1 END)::int AS "maleCount",
        COUNT(CASE WHEN v.gender ILIKE 'female' THEN 1 END)::int AS "femaleCount",
        COUNT(CASE WHEN v.gender NOT ILIKE 'male' AND v.gender NOT ILIKE 'female' THEN 1 END)::int AS "otherCount",
        COUNT(DISTINCT v.house_no)::int AS "totalHouseholds",
        COUNT(DISTINCT v.booth_id)::int AS "boothCount",
        STRING_AGG(DISTINCT b.booth_number::text, ', ' ORDER BY b.booth_number::text) AS "boothNumbers"
      FROM voters v
      LEFT JOIN booths b ON v.booth_id = b.id
      ${whereClause}
      GROUP BY TRIM(v.voter_address)
      ORDER BY "totalVoters" DESC, "societyName" ASC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    const dataParams = [...values, limit, offset];
    const [countRes, queryRes] = await Promise.all([
      executeVoterQuery(countSql, values, tenantDbName),
      executeVoterQuery(dataSql, dataParams, tenantDbName),
    ]);

    const total = countRes.rows[0]?.total || 0;

    return {
      data: queryRes.rows,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  static async getBoothDetailsForPdf(boothId: string, tenantDbName?: string | null): Promise<any> {
    const sql = `
      SELECT 
        b.id,
        b.name,
        b.booth_number AS "boothNumber",
        ac.name AS "acName",
        ac.ac_number AS "acNumber",
        pc.name AS "pcName"
      FROM booths b
      LEFT JOIN assembly_constituencies ac ON b.ac_id = ac.id
      LEFT JOIN parliamentary_constituencies pc ON ac.pc_id = pc.id
      WHERE b.id = $1
    `;
    const res = await executeVoterQuery(sql, [boothId], tenantDbName);
    return res.rows[0] || null;
  }

  static async getBoothVotersForPdf(boothId: string, tenantDbName?: string | null): Promise<any[]> {
    const sql = `
      SELECT 
        v.id,
        v.epic_no AS "epicNo",
        v.serial_no AS "serialNo",
        v.section_no AS "sectionNo",
        v.house_no AS "houseNo",
        v.first_name AS "firstName",
        v.middle_name AS "middleName",
        v.surname AS "surname",
        v.eng_first_name AS "engFirstName",
        v.eng_middle_name AS "engMiddleName",
        v.eng_surname AS "engSurname",
        v.relation AS "relation",
        v.guardian_name AS "guardianName",
        v.gender,
        v.age,
        v.avatar,
        v.village,
        v.full_address AS "fullAddress",
        v.status,
        v.is_dead AS "isDead"
      FROM voters v
      WHERE v.booth_id = $1
      ORDER BY v.section_no ASC NULLS LAST, v.serial_no ASC NULLS LAST, v.created_at ASC
    `;
    const res = await executeVoterQuery(sql, [boothId], tenantDbName);
    return res.rows;
  }

  static async createExternalInfluencer(
    data: {
      name: string;
      mobileNo: string;
      boothId?: string | null;
      socialInfluencerScope?: 'booth' | 'ac';
      profession?: string | null;
      notes?: string | null;
      createdBy?: string | null;
    },
    tenantDbName?: string | null
  ) {
    const scope = data.socialInfluencerScope || (data.boothId ? 'booth' : 'ac');
    const sql = `
      INSERT INTO external_influencers (name, mobile_no, booth_id, social_influencer_scope, profession, notes, created_by)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id
    `;
    const res = await executeVoterQuery(
      sql,
      [
        data.name.trim(),
        data.mobileNo.trim(),
        data.boothId || null,
        scope,
        data.profession?.trim() || null,
        data.notes?.trim() || null,
        data.createdBy || null,
      ],
      tenantDbName
    );
    const createdId = res.rows[0]?.id;
    const fetchSql = `
      SELECT
        ei.id,
        ei.name,
        ei.mobile_no AS "mobileNo",
        ei.booth_id AS "boothId",
        b.name AS "boothName",
        b.booth_number AS "boothNumber",
        ei.social_influencer_scope AS "socialInfluencerScope",
        ei.profession,
        ei.notes,
        ei.created_by AS "createdBy",
        0::int AS "influencedVotersCount",
        TRUE AS "isExternal",
        ei.created_at AS "createdAt",
        ei.updated_at AS "updatedAt"
      FROM external_influencers ei
      LEFT JOIN booths b ON ei.booth_id = b.id
      WHERE ei.id = $1
    `;
    const fetched = await executeVoterQuery(fetchSql, [createdId], tenantDbName);
    return fetched.rows[0];
  }

  static async getExternalInfluencers(
    params: {
      search?: string;
      boothId?: string;
      boothIds?: string[];
      page?: number;
      limit?: number;
    },
    tenantDbName?: string | null
  ) {
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(params.limit) || 50));
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (params.boothId) {
      conditions.push(`(ei.booth_id = $${paramIndex} OR ei.social_influencer_scope = 'ac')`);
      values.push(params.boothId);
      paramIndex++;
    } else if (params.boothIds && params.boothIds.length > 0) {
      conditions.push(`(ei.booth_id = ANY($${paramIndex}::uuid[]) OR ei.social_influencer_scope = 'ac')`);
      values.push(params.boothIds);
      paramIndex++;
    }

    if (params.search && params.search.trim()) {
      const searchPattern = `%${params.search.trim()}%`;
      conditions.push(`(ei.name ILIKE $${paramIndex} OR ei.mobile_no ILIKE $${paramIndex} OR ei.profession ILIKE $${paramIndex})`);
      values.push(searchPattern);
      paramIndex++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const countSql = `SELECT COUNT(*)::int AS total FROM external_influencers ei ${whereClause}`;
    const dataSql = `
      SELECT
        ei.id,
        ei.name,
        ei.mobile_no AS "mobileNo",
        ei.booth_id AS "boothId",
        b.name AS "boothName",
        b.booth_number AS "boothNumber",
        ei.social_influencer_scope AS "socialInfluencerScope",
        ei.profession,
        ei.notes,
        ei.created_by AS "createdBy",
        COALESCE(cnt.total, 0)::int AS "influencedVotersCount",
        TRUE AS "isExternal",
        ei.created_at AS "createdAt",
        ei.updated_at AS "updatedAt"
      FROM external_influencers ei
      LEFT JOIN booths b ON ei.booth_id = b.id
      LEFT JOIN LATERAL (
        SELECT COUNT(*)::int AS total FROM voters sv WHERE sv.external_social_influencer_id = ei.id
      ) cnt ON true
      ${whereClause}
      ORDER BY ei.created_at DESC, ei.name ASC, ei.id ASC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    const [countRes, dataRes] = await Promise.all([
      executeVoterQuery(countSql, values, tenantDbName),
      executeVoterQuery(dataSql, [...values, limit, offset], tenantDbName),
    ]);

    const total = countRes.rows[0]?.total || 0;
    return {
      data: dataRes.rows,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  static async deleteExternalInfluencer(id: string, tenantDbName?: string | null): Promise<boolean> {
    const res = await executeVoterQuery(
      `DELETE FROM external_influencers WHERE id = $1`,
      [id],
      tenantDbName
    );
    return (res.rowCount || 0) > 0;
  }
}

