import { ApiError } from './apiError';
import { TenantPoolManager } from '../services/pool/tenantPoolManager';

export interface ResolvedVoterLink {
  voterId: string | null;
  epicNo: string | null;
  voterName?: string | null;
  mobileNo?: string | null;
  boothId?: string | null;
  acId?: string | null;
}

/**
 * Resolves an optional volunteer-to-voter link from either `epicNo` (Voter ID) or `voterId` (UUID),
 * enforcing 1-to-1 uniqueness across `tenant_users`.
 * If `epicNo` is provided but the voter does not exist in `voters` yet, it still stores `epicNo`
 * with `voterId = null` so the volunteer is auto-linked once that voter is added/imported.
 * Returns `undefined` when neither field was provided so callers leave existing links untouched.
 */
export async function resolveVolunteerVoterLink(
  tenantDbName: string,
  input: { voterId?: string | null; epicNo?: string | null },
  excludeUserId?: string
): Promise<ResolvedVoterLink | undefined> {
  const hasVoterIdProp = input.voterId !== undefined;
  const hasEpicNoProp = input.epicNo !== undefined;

  if (!hasVoterIdProp && !hasEpicNoProp) {
    return undefined;
  }

  const trimmedEpic = typeof input.epicNo === 'string' ? input.epicNo.trim().toUpperCase() : '';
  const trimmedVoterId = typeof input.voterId === 'string' ? input.voterId.trim() : '';

  if (!trimmedEpic && !trimmedVoterId) {
    return { voterId: null, epicNo: null };
  }

  let voterRow: any = null;
  if (trimmedEpic) {
    const res = await TenantPoolManager.query(
      tenantDbName,
      `SELECT id, epic_no AS "epicNo",
              COALESCE(NULLIF(TRIM(CONCAT_WS(' ', eng_first_name, eng_middle_name, eng_surname)), ''),
                       TRIM(CONCAT_WS(' ', first_name, middle_name, surname))) AS "voterName",
              mobile_no AS "mobileNo", booth_id AS "boothId", ac_id AS "acId"
       FROM voters
       WHERE UPPER(epic_no) = UPPER($1)
       LIMIT 1`,
      [trimmedEpic]
    );
    voterRow = res.rows[0] || null;

    // Check if another volunteer already claimed this EPIC No (even if voter doesn't exist yet)
    const epicConflictSql = excludeUserId
      ? `SELECT id, name FROM tenant_users WHERE UPPER(epic_no) = UPPER($1) AND id <> $2::uuid LIMIT 1`
      : `SELECT id, name FROM tenant_users WHERE UPPER(epic_no) = UPPER($1) LIMIT 1`;
    const epicConflictParams = excludeUserId ? [trimmedEpic, excludeUserId] : [trimmedEpic];
    const epicConflictRes = await TenantPoolManager.query(tenantDbName, epicConflictSql, epicConflictParams);
    if (epicConflictRes.rows[0]) {
      throw new ApiError(
        409,
        `Voter ID '${trimmedEpic}' is already linked to volunteer '${epicConflictRes.rows[0].name}'`
      );
    }

    if (!voterRow) {
      return {
        voterId: null,
        epicNo: trimmedEpic,
      };
    }
  } else if (trimmedVoterId) {
    const res = await TenantPoolManager.query(
      tenantDbName,
      `SELECT id, epic_no AS "epicNo",
              COALESCE(NULLIF(TRIM(CONCAT_WS(' ', eng_first_name, eng_middle_name, eng_surname)), ''),
                       TRIM(CONCAT_WS(' ', first_name, middle_name, surname))) AS "voterName",
              mobile_no AS "mobileNo", booth_id AS "boothId", ac_id AS "acId"
       FROM voters
       WHERE id = $1::uuid
       LIMIT 1`,
      [trimmedVoterId]
    );
    voterRow = res.rows[0] || null;
    if (!voterRow) {
      throw ApiError.notFound('Linked voter record not found');
    }
  }

  const conflictSql = excludeUserId
    ? `SELECT id, name FROM tenant_users WHERE voter_id = $1::uuid AND id <> $2::uuid LIMIT 1`
    : `SELECT id, name FROM tenant_users WHERE voter_id = $1::uuid LIMIT 1`;
  const conflictParams = excludeUserId ? [voterRow.id, excludeUserId] : [voterRow.id];

  const conflictRes = await TenantPoolManager.query(tenantDbName, conflictSql, conflictParams);
  if (conflictRes.rows[0]) {
    throw new ApiError(
      409,
      `Voter ID '${voterRow.epicNo}' is already linked to volunteer '${conflictRes.rows[0].name}'`
    );
  }

  return {
    voterId: voterRow.id,
    epicNo: voterRow.epicNo,
    voterName: voterRow.voterName || null,
    mobileNo: voterRow.mobileNo || null,
    boothId: voterRow.boothId || null,
    acId: voterRow.acId || null,
  };
}

/**
 * Auto-links any volunteers that have a pending `epic_no` (`voter_id IS NULL`)
 * when matching voter records are added or imported into `voters`.
 */
export async function autoLinkVolunteersByEpic(
  tenantDbName?: string | null,
  epicNos?: Array<string | null | undefined>
): Promise<void> {
  if (!tenantDbName) return;

  const cleanEpics = (epicNos || [])
    .map((e) => (typeof e === 'string' ? e.trim().toUpperCase() : ''))
    .filter(Boolean);

  if (epicNos !== undefined && cleanEpics.length === 0) return;

  const filterClause = cleanEpics.length > 0 ? `AND UPPER(v.epic_no) = ANY($1::text[])` : '';
  const params = cleanEpics.length > 0 ? [cleanEpics] : [];

  await TenantPoolManager.query(
    tenantDbName,
    `UPDATE tenant_users tu
     SET voter_id = v.id,
         epic_no = v.epic_no,
         updated_at = NOW()
     FROM voters v
     WHERE tu.voter_id IS NULL
       AND tu.epic_no IS NOT NULL
       AND UPPER(tu.epic_no) = UPPER(v.epic_no)
       ${filterClause}
       AND NOT EXISTS (
         SELECT 1 FROM tenant_users other WHERE other.voter_id = v.id AND other.id <> tu.id
       )`,
    params
  );
}
