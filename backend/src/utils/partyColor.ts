export const UNDECIDED_PARTY_COLOR = '#F59E0B';
export const FALLBACK_PARTY_COLOR = '#4338CA';

/**
 * Resolves a consistent display color for a political party when no DB color is set.
 */
export function getPartyPaletteColor(abbreviation?: string | null, name?: string | null): string {
  const text = (abbreviation || name || '').toUpperCase();
  if (text.includes('BJP')) return '#FF9933';
  if (text.includes('INC') || text.includes('CONGRESS')) return '#06B6D4';
  if (text.includes('AAP')) return '#10B981';
  if (text.includes('SHS') || text.includes('SHIV')) return '#F97316';
  if (text.includes('NCP')) return '#3B82F6';
  if (text.includes('BSP')) return '#2563EB';
  if (text.includes('CPI') || text.includes('COMMUNIST')) return '#DC2626';
  if (text.includes('SP') || text.includes('SAMAJWADI')) return '#EF4444';
  if (text.includes('IND') || text.includes('INDEPENDENT')) return '#8B5CF6';
  return '#94A3B8';
}
