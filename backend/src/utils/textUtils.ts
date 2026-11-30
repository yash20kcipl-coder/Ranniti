/**
 * Shared text utilities for standardizing, formatting, and sanitizing names.
 */

const MINOR_WORDS = new Set(['and', 'of', 'the', 'in', 'on', 'at', 'to', 'for', 'a', 'an']);

// Known acronyms that should remain uppercase
const ACRONYMS = new Set([
  'NTR', 'YSR', 'BJP', 'INC', 'AAP', 'BSP', 'CPI', 'CPM', 'TMC', 'DMK',
  'AIADMK', 'NCP', 'JD(U)', 'RJD', 'SP', 'SHS', 'TDP', 'BRS',
  'PIN', 'SC', 'ST', 'OBC', 'AC', 'PC', 'MLA', 'MP', 'PO', 'PS',
  'GIDC', 'MIDC', 'SEZ', 'NH', 'SH', 'OPP', 'NR', 'BPL', 'LIG', 'MIG', 'HIG', 'EWS',
  'II', 'III', 'IV', 'VI', 'VII', 'VIII', 'IX', 'XI', 'XII',
]);

const SLASH_ACRONYMS = new Set(['S/O', 'W/O', 'D/O', 'C/O', 'B/H']);

function formatSingleWord(word: string, index: number, preserveMinorWords: boolean): string {
  if (!word) return '';

  // Preserve trailing punctuation like ":" or "," while formatting the core token
  const match = word.match(/^([^A-Za-z0-9]*)([A-Za-z0-9./'-]+)([^A-Za-z0-9]*)$/);
  if (!match) return word;

  const [, leading, core, trailing] = match;
  const upperCore = core.toUpperCase();

  if (ACRONYMS.has(upperCore) || SLASH_ACRONYMS.has(upperCore)) {
    return `${leading}${upperCore}${trailing}`;
  }

  const lowerCore = core.toLowerCase();
  // Never lowercase single-letter initials (e.g. "A") even if in MINOR_WORDS
  if (preserveMinorWords && index > 0 && core.length > 1 && MINOR_WORDS.has(lowerCore)) {
    return `${leading}${lowerCore}${trailing}`;
  }

  // Handle slash-separated parts like "S/O" or "A/12"
  if (core.includes('/')) {
    const formatted = core
      .split('/')
      .map((part) => (part ? formatSingleWord(part, 0, false) : ''))
      .join('/');
    return `${leading}${formatted}${trailing}`;
  }

  // Handle dots like "Dr." or "B.R."
  if (core.includes('.')) {
    const formatted = core
      .split('.')
      .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1).toLowerCase() : ''))
      .join('.');
    return `${leading}${formatted}${trailing}`;
  }

  // Handle hyphens like "North-East"
  if (core.includes('-')) {
    const formatted = core
      .split('-')
      .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1).toLowerCase() : ''))
      .join('-');
    return `${leading}${formatted}${trailing}`;
  }

  // Handle apostrophes like "D'Souza" or "O'Connor"
  if (core.includes("'")) {
    const formatted = core
      .split("'")
      .map((part, partIdx) => {
        if (!part) return '';
        // Keep possessive 's lowercase when preceded by >1 char (e.g. "People's")
        if (partIdx > 0 && part.toLowerCase() === 's' && core.split("'")[0].length > 1) {
          return 's';
        }
        return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
      })
      .join("'");
    return `${leading}${formatted}${trailing}`;
  }

  return `${leading}${core.charAt(0).toUpperCase() + core.slice(1).toLowerCase()}${trailing}`;
}

/**
 * Converts a name/entity string to clean, standardized Title Case.
 * Handles hyphens, dots, slashes, apostrophes, parentheses, and skips known acronyms and minor words.
 */
export function formatTitleCase(str?: string | null): string {
  if (!str || typeof str !== 'string') return '';

  const trimmed = str.trim().replace(/\s+/g, ' ');
  if (!trimmed) return '';

  if (ACRONYMS.has(trimmed.toUpperCase())) {
    return trimmed.toUpperCase();
  }

  return trimmed
    .split(' ')
    .map((word, index) => formatSingleWord(word, index, true))
    .join(' ');
}

/**
 * Formats personal names (first, middle, surname, guardian) in Title Case
 * without lowercasing minor words like "A", "In", "By", etc.
 */
export function formatPersonName(str?: string | null): string {
  if (!str || typeof str !== 'string') return '';

  const trimmed = str.trim().replace(/\s+/g, ' ');
  if (!trimmed) return '';

  return trimmed
    .split(' ')
    .map((word, index) => formatSingleWord(word, index, false))
    .join(' ');
}

/**
 * Formats addresses and house numbers in clean Title Case while normalizing
 * comma spacing and preserving address acronyms (PIN, SOC, GIDC, etc.).
 */
export function formatAddressCase(str?: string | null): string {
  if (!str || typeof str !== 'string') return '';

  const normalized = str
    .trim()
    .replace(/,\s*/g, ', ')
    .replace(/\s+/g, ' ');
  if (!normalized) return '';

  return normalized
    .split(' ')
    .map((word, index) => formatSingleWord(word, index, true))
    .join(' ');
}

/**
 * Normalizes voter status to canonical Title Case (defaults to 'Active').
 */
export function normalizeVoterStatus(status?: string | null): string {
  if (!status || typeof status !== 'string') return 'Active';
  const trimmed = status.trim();
  if (!trimmed) return 'Active';

  const lower = trimmed.toLowerCase();
  if (lower === 'active') return 'Active';
  if (lower === 'inactive') return 'Inactive';
  if (lower === 'voted') return 'Voted';
  if (lower === 'not voted') return 'Not Voted';
  if (lower === 'deleted') return 'Deleted';
  if (lower === 'shifted') return 'Shifted';

  return formatTitleCase(trimmed);
}
