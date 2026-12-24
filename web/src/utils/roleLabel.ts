/**
 * Normalizes a role / DB-stored roleName for UI display without modifying database rows.
 * Maps `ac_leader` / `"AC Leader"` to `"Leader"`.
 */
export const formatRoleLabel = (role?: string | null, roleName?: string | null): string => {
  const normalizedRole = String(role || '').trim().toLowerCase();
  const trimmedName = roleName?.trim() || '';
  const lowerName = trimmedName.toLowerCase();

  if (
    normalizedRole === 'ac_leader' ||
    lowerName === 'ac leader' ||
    lowerName === 'assembly constituency leader'
  ) {
    return 'Leader';
  }

  return trimmedName || role || '';
};
