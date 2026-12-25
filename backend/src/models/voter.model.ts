export type VoterTag = 'booth_team' | 'village_leader';

export interface Voter {
  id: string;
  epicNo: string;
  stateId?: string | null;
  stateName?: string | null;
  districtId?: string | null;
  districtName?: string | null;
  pcId?: string | null;
  pcName?: string | null;
  acId?: string | null;
  acName?: string | null;
  boothId?: string | null;
  boothName?: string | null;
  boothNumber?: number | null;
  serialNo?: number | null;
  sectionNo?: number | null;
  houseNo?: string | null;

  firstName?: string | null;
  engFirstName?: string | null;
  middleName?: string | null;
  engMiddleName?: string | null;
  surname?: string | null;
  engSurname?: string | null;
  relation?: string | null;
  guardianName?: string | null;

  gender?: string | null;
  dob?: string | null;
  age?: number | null;
  mobileNo?: string | null;
  email?: string | null;
  aadhaarNo?: string | null;
  panNo?: string | null;

  professionType?: string | null;
  profession?: string | null;
  phoneContactName?: string | null;
  religionId?: string | null;
  religionName?: string | null;
  casteId?: string | null;
  casteName?: string | null;
  subcasteName?: string | null;
  voterType?: string | null;

  status?: string | null;
  isDead?: boolean;
  bloodGroup?: string | null;
  avatar?: string | null;
  taluka?: string | null;
  village?: string | null;
  fullAddress?: string | null;
  voterAddress?: string | null;

  partyId?: string | null;
  partyName?: string | null;
  partyAbbreviation?: string | null;
  partySymbol?: string | null;

  familyInfluencerId?: string | null;
  familyInfluencerName?: string | null;
  familyInfluencerEpic?: string | null;
  familyInfluencedCount?: number;
  isFamilyInfluencer?: boolean;

  socialInfluencerId?: string | null;
  socialInfluencerName?: string | null;
  socialInfluencerEpic?: string | null;
  socialInfluencedCount?: number;
  socialInfluencerScope?: 'booth' | 'ac' | null;
  isExternalSocialInfluencer?: boolean;
  externalSocialInfluencerMobile?: string | null;

  isVolunteer?: boolean;
  volunteerId?: string | null;
  volunteerRole?: string | null;
  volunteerRoleName?: string | null;

  familyId?: string | null;
  familyRelation?: string | null;
  tags?: VoterTag[];
  migratedTo?: string | null;

  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface FamilySupportSummary {
  supporters: number;
  neutral: number;
  opposition: number;
}

export interface FamilySummary {
  familyId: string;
  headVoter: Voter;
  totalMembers: number;
  supportSummary: FamilySupportSummary;
  influenceScore: number;
  members?: Voter[];
}

export interface AutoMapFamiliesParams {
  boothId: string;
  dryRun?: boolean;
}

export interface AutoMapFamiliesResult {
  boothId: string;
  totalVoters: number;
  familiesCreated: number;
  votersMapped: number;
  unmappedVoters: number;
  previewFamilies?: Array<{
    familyId: string;
    headName: string;
    headEpicNo: string;
    houseNo: string;
    memberCount: number;
    members: Array<{
      name: string;
      epicNo: string;
      relation: string;
      gender: string;
      age?: number;
    }>;
  }>;
}

export interface VoterFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  stateId?: string;
  districtId?: string;
  pcId?: string;
  acId?: string;
  acIds?: string[];
  tenantDbName?: string | null;
  boothId?: string;
  boothIds?: string[];
  sectionNo?: number | string;
  gender?: string;
  voterType?: string;
  status?: string;
  isDead?: boolean | string;
  religionId?: string;
  casteId?: string;
  partyId?: string;
  ageGroup?: string;
  familyInfluencerId?: string;
  socialInfluencerId?: string;
  isFamilyInfluencer?: boolean | string;
  socialInfluencerScope?: 'booth' | 'ac' | 'any' | string;
  influencerStatus?: string;
  influencerRole?: string;
  tags?: string | string[];
  isVolunteer?: boolean | string;
  cachedTotal?: number;
  society?: string;
  userId?: string;
}

export interface SocietyGroupItem {
  societyName: string;
  totalVoters: number;
  maleCount: number;
  femaleCount: number;
  otherCount: number;
  totalHouseholds: number;
  boothCount: number;
  boothNumbers: string;
}

export interface InfluencerOption {
  id: string;
  epicNo: string;
  name: string;
  engName: string;
  firstName?: string | null;
  engFirstName?: string | null;
  middleName?: string | null;
  engMiddleName?: string | null;
  surname?: string | null;
  engSurname?: string | null;
  houseNo?: string | null;
  boothId?: string | null;
  boothName?: string | null;
  boothNumber?: number | null;
  mobileNo?: string | null;
  avatar?: string | null;
  socialInfluencerScope?: 'booth' | 'ac' | null;
  profession?: string | null;
  isExternal?: boolean;
}

export interface ExternalInfluencer {
  id: string;
  name: string;
  mobileNo: string;
  boothId?: string | null;
  boothName?: string | null;
  boothNumber?: number | null;
  socialInfluencerScope: 'booth' | 'ac';
  profession?: string | null;
  notes?: string | null;
  createdBy?: string | null;
  influencedVotersCount: number;
  isExternal: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface VoterStats {
  totalVoters: number;
  maleVoters: number;
  femaleVoters: number;
  otherVoters: number;
  voterTypeCounts: Record<string, number>;
}

export interface FamilyCandidateParams {
  influencerId: string;
  boothId?: string;
  search?: string;
  houseNo?: string;
  sameHouseOnly?: boolean | string;
  sameSurnameOnly?: boolean | string;
  unassignedOnly?: boolean | string;
  sectionNo?: number | string;
  gender?: string;
  page?: number;
  limit?: number;
  tenantDbName?: string | null;
}

export interface SocialCandidateParams {
  influencerId: string;
  boothId?: string;
  acWise?: boolean | string;
  search?: string;
  sectionNo?: number | string;
  gender?: string;
  voterType?: string;
  casteId?: string;
  unassignedOnly?: boolean | string;
  page?: number;
  limit?: number;
  tenantDbName?: string | null;
}
