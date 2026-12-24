/**
 * Formats a phone number to standard Indian display format: +91 00000 00000
 * Matches web/src/utils/phoneUtils.ts while safely preserving emails and non-India international numbers.
 */
export function formatPhoneNumber(phone?: string | number | null): string {
  if (phone === null || phone === undefined) return '—';
  const str = String(phone).trim();
  if (!str || str === '-' || str === '—' || str.toLowerCase() === 'n/a') return '—';

  // Preserve email addresses unchanged (e.g. fallback identifier in profile screens)
  if (str.includes('@')) return str;

  // Preserve explicit non-India international numbers (e.g. +1 ..., +44 ...)
  if (str.startsWith('+') && !str.startsWith('+91')) return str;

  const digits = str.replace(/\D/g, '');
  if (!digits) return str;

  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }

  if (digits.length === 12 && digits.startsWith('91')) {
    const core = digits.slice(2);
    return `+91 ${core.slice(0, 5)} ${core.slice(5)}`;
  }

  if (digits.length === 11 && digits.startsWith('0')) {
    const core = digits.slice(1);
    return `+91 ${core.slice(0, 5)} ${core.slice(5)}`;
  }

  if (digits.length > 10) {
    const core = digits.slice(-10);
    return `+91 ${core.slice(0, 5)} ${core.slice(5)}`;
  }

  return str.startsWith('+91') ? str : `+91 ${str}`;
}
