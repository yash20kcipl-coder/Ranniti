import moment from 'moment';
import { formatShortDate } from './dateUtils';
import type { TranslationKeys } from '../languages/en';
import type { SurveyFieldRule, SurveyRecentUpdate } from '../store/reducers/dashboard';

export const MISSING_FIELD_SHORT_LABEL_KEYS: Record<string, TranslationKeys> = {
  mobile_no: 'missingMobile',
  party_id: 'missingParty',
  email: 'missingEmail',
  caste_id: 'missingCaste',
  subcaste_name: 'missingSubCaste',
  religion_id: 'missingReligion',
  profession: 'missingProfession',
  dob: 'missingDob',
  full_address: 'missingAddress',
  blood_group: 'missingBloodGroup',
  aadhaar_no: 'missingAadhaar',
  pan_no: 'missingPan',
};

export const getMissingFieldLabel = (
  field: string,
  t: (key: any) => string,
  rules?: Record<string, SurveyFieldRule>,
  fallbackLabel?: string
): string => {
  const key = MISSING_FIELD_SHORT_LABEL_KEYS[field];
  if (key) return t(key);
  if (fallbackLabel) return fallbackLabel;
  if (rules?.[field]?.label) return rules[field].label;
  return field
    .replace(/_id$/, '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
};

export interface SurveyActivityGroup {
  voterId: string;
  voterName: string;
  voterEpicNo: string;
  voterAvatar?: string | null;
  totalPts: number;
  latestAt: string;
  items: SurveyRecentUpdate[];
}

type Translate = (key: TranslationKeys) => string;

const FIELD_LABEL_KEYS: Record<string, TranslationKeys> = {
  mobile_no: 'mobileNumberLabel',
  email: 'email',
  party_id: 'party',
  is_family_influencer: 'familyInfluencer',
  is_social_influencer: 'socialInfluencer',
  caste_id: 'caste',
  subcaste_name: 'subCaste',
  religion_id: 'religion',
  profession: 'profession',
  dob: 'dob',
  status: 'voterStatus',
  is_dead: 'deceased',
  full_address: 'address',
  blood_group: 'bloodGroup',
  aadhaar_no: 'aadhaarNo',
  pan_no: 'panNo',
};

/** Joins updates of the same voter, keeping the newest voter first */
export const groupUpdatesByVoter = (updates: SurveyRecentUpdate[]): SurveyActivityGroup[] => {
  const groups = new Map<string, SurveyActivityGroup>();
  for (const item of updates) {
    let group = groups.get(item.voterId);
    if (!group) {
      group = {
        voterId: item.voterId,
        voterName: item.voterName,
        voterEpicNo: item.voterEpicNo,
        voterAvatar: item.voterAvatar || null,
        totalPts: 0,
        latestAt: item.createdAt,
        items: [],
      };
      groups.set(item.voterId, group);
    }
    group.totalPts += item.pointsAwarded;
    group.items.push(item);
  }
  return Array.from(groups.values());
};

/** Names of the updated details only; the values can be private (mobile, Aadhaar, PAN) */
export const getUpdatedFieldNames = (items: SurveyRecentUpdate[], t: Translate): string => {
  const names = items.map((item) => {
    const key = FIELD_LABEL_KEYS[item.fieldName];
    return key ? t(key) : item.fieldLabel;
  });
  return Array.from(new Set(names)).join(', ');
};

export const formatActivityTime = (createdAt: string, t: Translate): string => {
  const time = moment(createdAt);
  if (!time.isValid()) return '';

  const now = moment();
  const minutes = now.diff(time, 'minutes');
  if (minutes < 1) return t('justNow');
  if (minutes < 60) return t('minutesAgo').replace('{count}', String(minutes));
  if (time.isSame(now, 'day')) {
    return t('hoursAgo').replace('{count}', String(now.diff(time, 'hours')));
  }
  if (time.isSame(now.clone().subtract(1, 'day'), 'day')) return t('yesterday');
  return formatShortDate(createdAt);
};
