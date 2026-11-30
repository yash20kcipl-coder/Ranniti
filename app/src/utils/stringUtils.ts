/**
 * Intelligently extracts the natural first name for friendly greetings,
 * bypassing common academic and social honorifics gracefully.
 */
export const getCleanFirstName = (fullName: string | undefined | null): string => {
  if (!fullName) return "";
  
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 0) return "";

  const honorifics = new Set([
    'mr.', 'mrs.', 'ms.', 'dr.', 'prof.',
    'mr', 'mrs', 'ms', 'dr', 'prof'
  ]);

  // If current slot holds an honorific, gracefully slide to the next contiguous block
  if (parts.length > 1 && honorifics.has(parts[0].toLowerCase())) {
    return parts[1];
  }

  return parts[0];
};

/**
 * Formats a numeric currency amount into Rupee currency format (INR)
 */
export const formatCurrency = (amount: number): string => {
  return '₹' + Math.round(amount).toLocaleString('en-IN');
};

const MINOR_WORDS = new Set(['and', 'of', 'the', 'in', 'on', 'at', 'to', 'for', 'a', 'an']);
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

  const match = word.match(/^([^A-Za-z0-9]*)([A-Za-z0-9./'-]+)([^A-Za-z0-9]*)$/);
  if (!match) return word;

  const [, leading, core, trailing] = match;
  const upperCore = core.toUpperCase();

  if (ACRONYMS.has(upperCore) || SLASH_ACRONYMS.has(upperCore)) {
    return `${leading}${upperCore}${trailing}`;
  }

  const lowerCore = core.toLowerCase();
  if (preserveMinorWords && index > 0 && core.length > 1 && MINOR_WORDS.has(lowerCore)) {
    return `${leading}${lowerCore}${trailing}`;
  }

  if (core.includes('/')) {
    const formatted = core
      .split('/')
      .map((part) => (part ? formatSingleWord(part, 0, false) : ''))
      .join('/');
    return `${leading}${formatted}${trailing}`;
  }

  if (core.includes('.')) {
    const formatted = core
      .split('.')
      .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1).toLowerCase() : ''))
      .join('.');
    return `${leading}${formatted}${trailing}`;
  }

  if (core.includes('-')) {
    const formatted = core
      .split('-')
      .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1).toLowerCase() : ''))
      .join('-');
    return `${leading}${formatted}${trailing}`;
  }

  if (core.includes("'")) {
    const formatted = core
      .split("'")
      .map((part, partIdx) => {
        if (!part) return '';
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
 * Formats personal names in Title Case without lowercasing minor words like "A".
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
 * Formats addresses and house numbers in clean Title Case.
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
