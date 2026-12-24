/**
 * Normalizes a role / DB-stored roleName for UI display without modifying database rows.
 * Maps `ac_leader` / `"AC Leader"` to the localized Leader label.
 */
export const formatRoleLabel = (
  role?: string | null,
  roleName?: string | null,
  leaderLabel: string = 'Leader'
): string => {
  const normalizedRole = String(role || '').trim().toLowerCase();
  const trimmedName = roleName?.trim() || '';
  const lowerName = trimmedName.toLowerCase();

  if (
    normalizedRole === 'ac_leader' ||
    lowerName === 'ac leader' ||
    lowerName === 'assembly constituency leader'
  ) {
    return leaderLabel;
  }

  return trimmedName || role || '';
};
