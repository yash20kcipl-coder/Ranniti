export type VoterPermission =
  | 'canEditContact'
  | 'canEditDemographics'
  | 'canEditInclination'
  | 'canEditVoterStatus'
  | 'canManageFamily';

const VOTER_EDIT_PERMISSIONS: VoterPermission[] = [
  'canEditContact',
  'canEditDemographics',
  'canEditInclination',
  'canEditVoterStatus',
  'canManageFamily',
];

export const canEditAnyVoterField = (
  hasPermission: (permission: VoterPermission) => boolean
): boolean => VOTER_EDIT_PERMISSIONS.some((permission) => hasPermission(permission));

export type VoterFormSection =
  | 'party'
  | 'influencer'
  | 'contact'
  | 'family'
  | 'personal'
  | 'status'
  | 'voting';

/** Permission the server asks for before it accepts a change to each field. */
const FIELD_PERMISSIONS: Record<string, VoterPermission> = {
  partyId: 'canEditInclination',

  isFamilyInfluencer: 'canManageFamily',
  familyInfluencerId: 'canManageFamily',
  socialInfluencerId: 'canManageFamily',
  socialInfluencerScope: 'canManageFamily',

  status: 'canEditVoterStatus',
  isDead: 'canEditVoterStatus',
  migratedTo: 'canEditVoterStatus',

  mobileNo: 'canEditContact',
  email: 'canEditContact',
  houseNo: 'canEditContact',
  taluka: 'canEditContact',
  village: 'canEditContact',
  fullAddress: 'canEditContact',
  voterAddress: 'canEditContact',

  epicNo: 'canEditDemographics',
  engFirstName: 'canEditDemographics',
  engMiddleName: 'canEditDemographics',
  engSurname: 'canEditDemographics',
  firstName: 'canEditDemographics',
  middleName: 'canEditDemographics',
  surname: 'canEditDemographics',
  guardianName: 'canEditDemographics',
  relativeName: 'canEditDemographics',
  relation: 'canEditDemographics',
  gender: 'canEditDemographics',
  dob: 'canEditDemographics',
  age: 'canEditDemographics',
  bloodGroup: 'canEditDemographics',
  avatar: 'canEditDemographics',
  aadhaarNo: 'canEditDemographics',
  panNo: 'canEditDemographics',
  religionId: 'canEditDemographics',
  religionName: 'canEditDemographics',
  casteId: 'canEditDemographics',
  casteName: 'canEditDemographics',
  subcasteName: 'canEditDemographics',
  professionType: 'canEditDemographics',
  profession: 'canEditDemographics',
};

/** Voter roll fields that can be filled in once, but not changed afterwards. */
const LOCKED_WHEN_FILLED = new Set([
  'epicNo', 'engFirstName', 'engMiddleName', 'engSurname', 'firstName', 'middleName', 'surname',
  'gender', 'dob', 'aadhaarNo', 'panNo',
  'stateId', 'districtId', 'pcId', 'acId', 'boothId', 'serialNo', 'sectionNo',
]);

/** Fields the server resolves together, so a change to one must send all of them. */
const LINKED_FIELDS = [
  ['religionId', 'religionName', 'casteId', 'casteName', 'subcasteName'],
  ['districtId', 'taluka', 'village'],
];

export const SECTION_FIELDS: Record<VoterFormSection, string[]> = {
  party: ['partyId'],
  influencer: ['socialInfluencerId', 'tags'],
  contact: ['mobileNo', 'email'],
  family: ['guardianName', 'relation', 'familyInfluencerId', 'houseNo', 'taluka', 'village', 'fullAddress', 'voterAddress'],
  personal: [
    'engFirstName', 'engMiddleName', 'engSurname', 'firstName', 'middleName', 'surname',
    'gender', 'dob', 'bloodGroup', 'aadhaarNo', 'panNo',
    'religionId', 'casteId', 'subcasteName', 'professionType', 'profession',
  ],
  status: ['status', 'isDead', 'migratedTo'],
  voting: ['epicNo', 'stateId', 'districtId', 'pcId', 'acId', 'boothId', 'serialNo', 'sectionNo'],
};

interface FieldAccess {
  isEditing: boolean;
  /** The voter as saved on the server. */
  savedVoter: any;
  hasPermission: (permission: VoterPermission) => boolean;
}

const isPermitted = (key: string, { isEditing, hasPermission }: FieldAccess): boolean => {
  const permission = FIELD_PERMISSIONS[key];
  if (!permission) return true;
  // The add screen itself needs the create permission, so only party stays restricted there.
  if (!isEditing && permission !== 'canEditInclination') return true;
  return hasPermission(permission);
};

export const isVoterFieldEditable = (key: string, access: FieldAccess): boolean => {
  if (!isPermitted(key, access)) return false;
  if (!access.isEditing || !LOCKED_WHEN_FILLED.has(key)) return true;
  // The API mapper turns a missing serial number into 0.
  return ['', '0'].includes(String(access.savedVoter?.[key] ?? '').trim());
};

const text = (value: any): string | null => String(value ?? '').trim() || null;
const number = (value: any): number | null => (value ? Number(value) : null);

export const buildVoterPayload = (form: any): Record<string, any> => ({
  epicNo: String(form.epicNo ?? '').toUpperCase().trim(),
  engFirstName: String(form.engFirstName ?? '').trim(),
  engMiddleName: text(form.engMiddleName),
  engSurname: text(form.engSurname),
  firstName: text(form.firstName),
  middleName: text(form.middleName),
  surname: text(form.surname),
  guardianName: text(form.guardianName) ?? text(form.relativeName),
  relativeName: text(form.relativeName) ?? text(form.guardianName),
  relation: form.relation || null,
  gender: form.gender,
  dob: form.dob || null,
  age: number(form.age),
  bloodGroup: text(form.bloodGroup),
  status: form.status,
  isDead: Boolean(form.isDead),
  avatar: form.avatar || null,

  stateId: form.stateId || null,
  districtId: form.districtId || null,
  pcId: form.pcId || null,
  acId: form.acId || null,
  boothId: form.boothId || null,
  serialNo: number(form.serialNo),
  sectionNo: number(form.sectionNo),
  houseNo: text(form.houseNo),
  village: text(form.village),
  taluka: text(form.taluka),
  fullAddress: text(form.fullAddress),
  voterAddress: text(form.voterAddress),

  partyId: form.partyId || null,
  isFamilyInfluencer: Boolean(form.isFamilyInfluencer),
  socialInfluencerScope: form.socialInfluencerScope || null,
  familyInfluencerId: form.isFamilyInfluencer ? null : form.familyInfluencerId || null,
  socialInfluencerId: form.socialInfluencerId || null,
  tags: Array.isArray(form.tags) ? form.tags : [],
  migratedTo: String(form.status ?? '').toUpperCase() === 'SHIFTED' ? text(form.migratedTo) : null,

  mobileNo: text(form.mobileNo),
  email: text(form.email),
  aadhaarNo: text(form.aadhaarNo),
  panNo: text(form.panNo),
  religionId: form.religionId || null,
  religionName: text(form.religionName),
  casteId: form.casteId || null,
  casteName: text(form.casteName),
  subcasteName: text(form.subcasteName),
  professionType: text(form.professionType),
  profession: text(form.profession),
});

/**
 * Payload for an update: only what the user changed and is allowed to change.
 * The server rejects the whole save if it contains one field the role may not edit.
 */
export const buildVoterChanges = (form: any, savedForm: any, access: FieldAccess): Record<string, any> => {
  const next = buildVoterPayload(form);
  const saved = buildVoterPayload(savedForm);
  const changed = new Set(
    Object.keys(next).filter((key) => JSON.stringify(next[key]) !== JSON.stringify(saved[key]))
  );
  LINKED_FIELDS.forEach((group) => {
    if (group.some((key) => changed.has(key))) group.forEach((key) => changed.add(key));
  });
  return Object.fromEntries(
    Object.entries(next).filter(([key]) => changed.has(key) && isPermitted(key, access))
  );
};

/** Applies freshly loaded values, but keeps anything the user already changed. */
export const mergeLoadedForm = (current: any, saved: any, loaded: any): any => {
  const merged = { ...loaded };
  Object.keys(current).forEach((key) => {
    if (JSON.stringify(current[key]) !== JSON.stringify(saved[key])) merged[key] = current[key];
  });
  return merged;
};
