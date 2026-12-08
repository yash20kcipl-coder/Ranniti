import { z } from 'zod';

const preprocessUuid = () =>
  z.preprocess((val) => {
    if (val === undefined) return undefined;
    if (val === '' || val === 'null' || val === 'undefined' || val === null) return null;
    return val;
  }, z.string().uuid().optional().nullable());

const preprocessInt = () =>
  z.preprocess((val) => {
    if (val === undefined) return undefined;
    if (val === '' || val === null || val === 'null' || val === 'undefined') return null;
    if (typeof val === 'string' && /^-?\d+$/.test(val)) return parseInt(val, 10);
    return val;
  }, z.number().int().optional().nullable());

const preprocessBool = () =>
  z.preprocess((val) => {
    if (val === undefined) return undefined;
    if (val === 'true' || val === true) return true;
    if (val === 'false' || val === false) return false;
    return false;
  }, z.boolean().optional());

const preprocessString = () =>
  z.preprocess((val) => {
    if (val === undefined) return undefined;
    if (val === '' || val === 'null' || val === 'undefined' || val === null) return null;
    if (typeof val === 'object' && val !== null) {
      if (typeof (val as any).url === 'string') return (val as any).url;
      if (typeof (val as any).path === 'string') return (val as any).path;
      if (typeof (val as any).value === 'string') return (val as any).value;
      return null;
    }
    return val;
  }, z.string().optional().nullable());

export const voterIdParamSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Voter ID is required'),
  }),
});

export const createVoterSchema = z.object({
  body: z.object({
    epicNo: z.string().min(1, 'EPIC Number (IdCardNo) is required'),
    stateId: preprocessUuid(),
    districtId: preprocessUuid(),
    pcId: preprocessUuid(),
    acId: preprocessUuid(),
    boothId: preprocessUuid(),
    serialNo: preprocessInt(),
    sectionNo: preprocessInt(),
    houseNo: z.string().optional().nullable(),

    firstName: z.string().optional().nullable(),
    engFirstName: z.string().optional().nullable(),
    middleName: z.string().optional().nullable(),
    engMiddleName: z.string().optional().nullable(),
    surname: z.string().optional().nullable(),
    engSurname: z.string().optional().nullable(),
    relation: z.string().optional().nullable(),
    guardianName: z.string().optional().nullable(),

    gender: z.string().optional().nullable(),
    dob: z.string().optional().nullable(),
    age: preprocessInt(),
    mobileNo: z.string().optional().nullable(),
    email: z.string().email().optional().nullable().or(z.literal('')).or(z.literal('null')),
    aadhaarNo: z.string().optional().nullable(),
    panNo: z.string().optional().nullable(),

    professionType: z.string().optional().nullable(),
    profession: z.string().optional().nullable(),
    religionId: preprocessUuid(),
    religionName: z.string().optional().nullable(),
    religion: z.string().optional().nullable(),
    casteId: preprocessUuid(),
    casteName: z.string().optional().nullable(),
    caste: z.string().optional().nullable(),
    subcasteName: z.string().optional().nullable(),
    subCaste: z.string().optional().nullable(),
    voterType: z.string().optional().default('Voter'),

    status: z.string().optional().default('ACTIVE'),
    migratedTo: preprocessString(),
    isDead: preprocessBool(),
    bloodGroup: z.string().optional().nullable(),
    avatar: preprocessString(),
    taluka: z.string().optional().nullable(),
    village: z.string().optional().nullable(),
    fullAddress: z.string().optional().nullable(),
    voterAddress: z.string().optional().nullable(),

    partyId: preprocessUuid(),
    familyInfluencerId: preprocessUuid(),
    socialInfluencerId: preprocessUuid(),
    isFamilyInfluencer: preprocessBool(),
    socialInfluencerScope: z.enum(['booth', 'ac']).nullable().optional(),
    tags: z.preprocess((val) => {
      if (val === undefined) return undefined;
      if (val === null || val === '') return [];
      if (typeof val === 'string') {
        const trimmed = val.trim();
        if (trimmed.startsWith('[')) {
          try {
            const parsed = JSON.parse(trimmed);
            if (Array.isArray(parsed)) return parsed;
          } catch {
            // fallback to comma split
          }
        }
        return trimmed.split(',').map((s) => s.trim()).filter(Boolean);
      }
      return val;
    }, z.array(z.enum(['booth_team', 'village_leader'])).optional()),
  }),
});

export const updateVoterSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Voter ID is required'),
  }),
  body: createVoterSchema.shape.body.partial(),
});

export const voterQuerySchema = z.object({
  query: z.object({
    page: z.string().optional().transform((v) => (v ? parseInt(v, 10) : 1)),
    limit: z.string().optional().transform((v) => (v ? parseInt(v, 10) : 25)),
    search: z.string().optional(),
    stateId: z.string().optional(),
    districtId: z.string().optional(),
    pcId: z.string().optional(),
    boothId: z.string().optional(),
    acId: z.string().optional(),
    sectionNo: z.string().optional(),
    gender: z.string().optional(),
    voterType: z.string().optional(),
    status: z.string().optional(),
    isDead: z.string().optional(),
    religionId: z.string().optional(),
    casteId: z.string().optional(),
    partyId: z.string().optional(),
    ageGroup: z.string().optional(),
    familyInfluencerId: z.string().optional(),
    socialInfluencerId: z.string().optional(),
    isFamilyInfluencer: z.string().optional(),
    socialInfluencerScope: z.string().optional(),
    influencerStatus: z.string().optional(),
    influencerRole: z.string().optional(),
    tags: z.string().optional(),
    type: z.string().optional(),
    cachedTotal: z.string().optional().transform((v) => (v ? parseInt(v, 10) : undefined)),
  }),
});

export const bulkAssignInfluencerSchema = z.object({
  body: z.object({
    influencerId: z.string().uuid('Valid Influencer ID is required').optional().nullable(),
    influencerType: z.enum(['family', 'social'], { required_error: 'Influencer type must be family or social' }),
    voterIds: z.array(z.string().uuid()).optional().default([]),
    socialInfluencerScope: z.enum(['booth', 'ac']).nullable().optional(),
  }),
});

export const createExternalInfluencerSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'Influencer name is required').max(150),
    mobileNo: z.string().trim().min(6, 'Valid mobile number is required').max(20),
    boothId: preprocessUuid(),
    socialInfluencerScope: z.enum(['booth', 'ac']).optional().default('booth'),
    profession: z.string().trim().max(150).optional().nullable(),
    notes: z.string().trim().max(500).optional().nullable(),
  }),
});

export const bulkAssignTagsSchema = z.object({
  body: z.object({
    voterIds: z.array(z.string().uuid()).min(1, 'At least one voter must be selected'),
    tags: z.array(z.enum(['booth_team', 'village_leader'])),
    mode: z.enum(['add', 'remove', 'replace']).optional().default('add'),
  }),
});

export const familyCandidatesQuerySchema = z.object({
  query: z.object({
    influencerId: z.string().min(1, 'Influencer ID is required'),
    boothId: z.string().optional(),
    search: z.string().optional(),
    houseNo: z.string().optional(),
    sameHouseOnly: z.string().optional(),
    sameSurnameOnly: z.string().optional(),
    unassignedOnly: z.string().optional(),
    sectionNo: z.string().optional(),
    gender: z.string().optional(),
    page: z.string().optional().transform((v) => (v ? parseInt(v, 10) : 1)),
    limit: z.string().optional().transform((v) => (v ? parseInt(v, 10) : 10)),
  }),
});

export const socialCandidatesQuerySchema = z.object({
  query: z.object({
    influencerId: z.string().min(1, 'Influencer ID is required'),
    boothId: z.string().optional(),
    acWise: z.string().optional(),
    search: z.string().optional(),
    sectionNo: z.string().optional(),
    gender: z.string().optional(),
    voterType: z.string().optional(),
    casteId: z.string().optional(),
    unassignedOnly: z.string().optional(),
    page: z.string().optional().transform((v) => (v ? parseInt(v, 10) : 1)),
    limit: z.string().optional().transform((v) => (v ? parseInt(v, 10) : 10)),
  }),
});

