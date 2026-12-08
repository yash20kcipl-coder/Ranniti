import ExcelJS from 'exceljs';
import { logger } from '../../utils/logger';
import { VoterQueries } from '../../queries/voter.queries';
import { MasterQueries } from '../../queries/master.queries';
import { FamilyMappingService } from './familyMapping.service';
import { calculateAge, formatDateForDb } from '../../utils/dateUtils';
import { Voter, VoterFilterParams, VoterStats, InfluencerOption, FamilyCandidateParams, SocialCandidateParams } from '../../models/voter.model';

export class VoterService {
  static async getVoters(params: VoterFilterParams) {
    logger.info(`[VoterService] Fetching voters list (page: ${params.page}, limit: ${params.limit})`);
    return await VoterQueries.getVoters(params);
  }

  static async getVoterById(id: string, tenantDbName?: string | null): Promise<Voter | null> {
    logger.info(`[VoterService] Fetching voter details for id: ${id}`);
    return await VoterQueries.getVoterById(id, tenantDbName);
  }

  static async createVoter(data: Partial<Voter>, tenantDbName?: string | null): Promise<Voter> {
    logger.info(`[VoterService] Creating voter with EPIC: ${data.epicNo}`);
    if (data.dob) {
      const computedAge = calculateAge(data.dob);
      if (computedAge !== null) {
        data.age = computedAge;
      }
      data.dob = formatDateForDb(data.dob) || data.dob;
    }

    // Auto-upsert Taluka and Village if provided as string names
    let talukaId: string | null = null;
    if (data.taluka) {
      talukaId = await MasterQueries.upsertTalukaByName(data.taluka, data.districtId || undefined);
    }
    if (data.village) {
      await MasterQueries.upsertVillageByName(data.village, talukaId || undefined);
    }

    // Auto-upsert Religion, Caste, and Subcaste
    const isUuid = (val?: string | null) => Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val));

    if (data.religionName && data.religionName.trim()) {
      const resolvedRelId = await MasterQueries.upsertReligionByName(data.religionName.trim());
      if (resolvedRelId) data.religionId = resolvedRelId;
    } else if (data.religionId && !isUuid(data.religionId)) {
      const resolvedRelId = await MasterQueries.upsertReligionByName(data.religionId);
      if (resolvedRelId) data.religionId = resolvedRelId;
    }

    if (data.casteName && data.casteName.trim()) {
      const resolvedCasteId = await MasterQueries.upsertCasteByName(data.casteName.trim(), data.religionId);
      if (resolvedCasteId) data.casteId = resolvedCasteId;
    } else if (data.casteId && !isUuid(data.casteId)) {
      const resolvedCasteId = await MasterQueries.upsertCasteByName(data.casteId, data.religionId);
      if (resolvedCasteId) data.casteId = resolvedCasteId;
    }

    if (data.subcasteName && data.subcasteName.trim()) {
      await MasterQueries.upsertSubcasteByName(data.subcasteName.trim(), data.casteId, data.religionId);
    }

    // Auto family mapping assignment if not explicitly provided
    if (!data.familyId) {
      const familyAssigned = await FamilyMappingService.assignVoterToFamily(tenantDbName, data);
      data.familyId = familyAssigned.familyId;
      data.isFamilyInfluencer = familyAssigned.isFamilyInfluencer;
      data.familyInfluencerId = familyAssigned.familyInfluencerId;
    }

    return await VoterQueries.createVoter(data, tenantDbName);
  }

  static async updateVoter(
    id: string,
    data: Partial<Voter>,
    tenantDbName?: string | null,
    volunteerId?: string | null
  ): Promise<Voter | null> {
    logger.info(`[VoterService] Updating voter id: ${id}`);
    const existingVoter = await VoterQueries.getVoterById(id, tenantDbName);

    if (data.dob) {
      const computedAge = calculateAge(data.dob);
      if (computedAge !== null) {
        data.age = computedAge;
      }
      data.dob = formatDateForDb(data.dob) || data.dob;
    }

    // Normalize aliases if provided
    if ((data as any).religion !== undefined && data.religionName === undefined) {
      data.religionName = (data as any).religion;
    }
    if ((data as any).caste !== undefined && data.casteName === undefined) {
      data.casteName = (data as any).caste;
    }
    if ((data as any).subCaste !== undefined && data.subcasteName === undefined) {
      data.subcasteName = (data as any).subCaste;
    }

    // Auto-upsert Taluka and Village if provided as string names, or clear if empty
    let talukaId: string | null = null;
    if (data.taluka !== undefined) {
      const cleanTaluka = data.taluka ? String(data.taluka).trim() : '';
      if (cleanTaluka) {
        data.taluka = cleanTaluka;
        talukaId = await MasterQueries.upsertTalukaByName(cleanTaluka, data.districtId || undefined);
      } else {
        data.taluka = null;
      }
    }
    if (data.village !== undefined) {
      const cleanVillage = data.village ? String(data.village).trim() : '';
      if (cleanVillage) {
        data.village = cleanVillage;
        await MasterQueries.upsertVillageByName(cleanVillage, talukaId || undefined);
      } else {
        data.village = null;
      }
    }

    // Auto-upsert or clear Religion, Caste, and Subcaste
    const isUuid = (val?: string | null) => Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val));

    if (data.religionName !== undefined) {
      const cleanRel = data.religionName ? String(data.religionName).trim() : '';
      if (cleanRel) {
        const resolvedRelId = await MasterQueries.upsertReligionByName(cleanRel);
        if (resolvedRelId) data.religionId = resolvedRelId;
      } else {
        data.religionId = null;
      }
    } else if (data.religionId !== undefined) {
      if (data.religionId && !isUuid(data.religionId)) {
        const resolvedRelId = await MasterQueries.upsertReligionByName(String(data.religionId).trim());
        data.religionId = resolvedRelId || null;
      } else if (!data.religionId) {
        data.religionId = null;
      }
    }

    if (data.casteName !== undefined) {
      const cleanCaste = data.casteName ? String(data.casteName).trim() : '';
      if (cleanCaste) {
        const resolvedCasteId = await MasterQueries.upsertCasteByName(cleanCaste, data.religionId || undefined);
        if (resolvedCasteId) data.casteId = resolvedCasteId;
      } else {
        data.casteId = null;
      }
    } else if (data.casteId !== undefined) {
      if (data.casteId && !isUuid(data.casteId)) {
        const resolvedCasteId = await MasterQueries.upsertCasteByName(String(data.casteId).trim(), data.religionId || undefined);
        data.casteId = resolvedCasteId || null;
      } else if (!data.casteId) {
        data.casteId = null;
      }
    }

    if (data.subcasteName !== undefined) {
      const cleanSub = data.subcasteName ? String(data.subcasteName).trim() : '';
      if (cleanSub) {
        data.subcasteName = cleanSub;
        await MasterQueries.upsertSubcasteByName(cleanSub, data.casteId || undefined, data.religionId || undefined);
      } else {
        data.subcasteName = null;
      }
    }

    if (data.profession !== undefined) {
      const cleanProf = data.profession ? String(data.profession).trim() : '';
      data.profession = cleanProf || null;
    }

    if (data.professionType !== undefined) {
      const cleanProfType = data.professionType ? String(data.professionType).trim() : '';
      data.professionType = cleanProfType || null;
    }

    if (data.isFamilyInfluencer === true) {
      data.familyInfluencerId = null;
    }

    const updatedVoter = await VoterQueries.updateVoter(id, data, tenantDbName);

    let pointsEarned = 0;
    if (volunteerId && existingVoter && updatedVoter) {
      const { SurveyScoringService } = await import('./surveyScoring.service');
      pointsEarned = await SurveyScoringService.recordVoterFieldUpdates({
        volunteerId,
        voterId: id,
        boothId: updatedVoter.boothId,
        oldVoter: existingVoter,
        updatedVoter,
        tenantDbName,
      });
    }

    if (updatedVoter && pointsEarned > 0) {
      (updatedVoter as any).pointsEarned = pointsEarned;
    }

    return updatedVoter;
  }

  static async deleteVoter(id: string, tenantDbName?: string | null): Promise<boolean> {
    logger.info(`[VoterService] Deleting voter id: ${id}`);
    return await VoterQueries.deleteVoter(id, tenantDbName);
  }

  static async getVoterStats(params: Partial<VoterFilterParams>): Promise<VoterStats> {
    logger.info(`[VoterService] Fetching voter statistics`);
    return await VoterQueries.getVoterStats(params);
  }

  static async getInfluencerOptions(search?: string, boothId?: string, excludeId?: string, type?: string, tenantDbName?: string | null): Promise<InfluencerOption[]> {
    logger.info(`[VoterService] Fetching influencer options (search: ${search}, boothId: ${boothId}, type: ${type})`);
    return await VoterQueries.getInfluencerOptions(search, boothId, excludeId, type, tenantDbName);
  }

  static async createExternalInfluencer(
    data: {
      name: string;
      mobileNo: string;
      boothId?: string | null;
      socialInfluencerScope?: 'booth' | 'ac';
      profession?: string | null;
      notes?: string | null;
      createdBy?: string | null;
    },
    tenantDbName?: string | null
  ) {
    logger.info(`[VoterService] Creating external influencer: ${data.name}`);
    return await VoterQueries.createExternalInfluencer(data, tenantDbName);
  }

  static async getExternalInfluencers(
    params: {
      search?: string;
      boothId?: string;
      boothIds?: string[];
      page?: number;
      limit?: number;
    },
    tenantDbName?: string | null
  ) {
    return await VoterQueries.getExternalInfluencers(params, tenantDbName);
  }

  static async deleteExternalInfluencer(id: string, tenantDbName?: string | null): Promise<boolean> {
    return await VoterQueries.deleteExternalInfluencer(id, tenantDbName);
  }

  static async bulkAssignInfluencer(
    influencerId: string | null,
    influencerType: 'family' | 'social',
    voterIds: string[],
    tenantDbName?: string | null,
    socialInfluencerScope?: 'booth' | 'ac' | null
  ): Promise<number> {
    logger.info(`[VoterService] Bulk assigning ${voterIds.length} voters to ${influencerType} influencer ID: ${influencerId}`);
    return await VoterQueries.bulkAssignInfluencer(influencerId, influencerType, voterIds, tenantDbName, socialInfluencerScope);
  }

  static async bulkAssignTags(options: {
    voterIds: string[];
    tags: Array<'booth_team' | 'village_leader'>;
    mode?: 'add' | 'remove' | 'replace';
    tenantDbName?: string | null;
  }): Promise<number> {
    logger.info(`[VoterService] Bulk assigning tags (${options.mode || 'add'}: ${options.tags.join(',')}) to ${options.voterIds.length} voters`);
    return await VoterQueries.bulkAssignTags(options);
  }

  static async exportVotersStream(res: any, params: VoterFilterParams): Promise<void> {
    logger.info(`[VoterService] Streaming voters export to Excel for filters: ${JSON.stringify(params)}`);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="voters_export_${new Date().toISOString().slice(0, 10)}.xlsx"`
    );

    const headers = [
      'EPIC No',
      'First Name (Eng)',
      'Middle Name (Eng)',
      'Surname (Eng)',
      'First Name (Local)',
      'Middle Name (Local)',
      'Surname (Local)',
      'Gender',
      'Age',
      'DOB',
      'Mobile No',
      'Email',
      'Aadhaar No',
      'PAN No',
      'House No',
      'Serial No',
      'Section No',
      'Booth Name',
      'Booth No',
      'AC Name',
      'PC Name',
      'District Name',
      'State Name',
      'Religion',
      'Caste',
      'Subcaste',
      'Voter Type',
      'Status',
      'Is Dead',
      'Blood Group',
      'Taluka',
      'Village',
      'Full Address',
      'Voter Address',
      'Party Name',
      'Family Influencer',
      'Is Family Influencer',
      'Family Influenced Count',
      'Social Influencer',
      'Is Social Influencer',
      'Social Influenced Count',
    ];

    // High-performance streaming workbook writer directly piped to HTTP response
    const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
      stream: res,
      useStyles: true,
      useSharedStrings: false,
    });

    const worksheet = workbook.addWorksheet('Voters');
    worksheet.addRow(headers).commit();

    let page = 1;
    const batchSize = 2500;

    while (true) {
      const rows = await VoterQueries.getVotersForExport(params, page, batchSize);
      if (!rows || rows.length === 0) break;

      for (const r of rows) {
        worksheet.addRow([
          r.epicNo || '',
          r.engFirstName || '',
          r.engMiddleName || '',
          r.engSurname || '',
          r.firstName || '',
          r.middleName || '',
          r.surname || '',
          r.gender || '',
          r.age ?? '',
          r.dob ? String(r.dob).split('T')[0] : '',
          r.mobileNo || '',
          r.email || '',
          r.aadhaarNo || '',
          r.panNo || '',
          r.houseNo || '',
          r.serialNo ?? '',
          r.sectionNo ?? '',
          r.boothName || '',
          r.boothNumber ?? '',
          r.acName || '',
          r.pcName || '',
          r.districtName || '',
          r.stateName || '',
          r.religionName || '',
          r.casteName || '',
          r.subcasteName || '',
          r.voterType || '',
          r.status || '',
          r.isDead ? 'YES' : 'NO',
          r.bloodGroup || '',
          r.taluka || '',
          r.village || '',
          r.fullAddress || '',
          r.voterAddress || '',
          r.partyName || '',
          r.familyInfluencerName || '',
          Number(r.familyInfluencedCount) > 0 ? 'YES' : 'NO',
          Number(r.familyInfluencedCount) || 0,
          r.socialInfluencerName || '',
          Number(r.socialInfluencedCount) > 0 ? 'YES' : 'NO',
          Number(r.socialInfluencedCount) || 0,
        ]).commit();
      }

      if (rows.length < batchSize) break;
      page++;
    }

    await worksheet.commit();
    await workbook.commit();
  }

  static async getFamilyCandidates(params: FamilyCandidateParams) {
    logger.info(`[VoterService] Fetching family candidates for influencerId: ${params.influencerId} (page: ${params.page})`);
    return await VoterQueries.getFamilyCandidates(params);
  }

  static async getSocialCandidates(params: SocialCandidateParams) {
    logger.info(`[VoterService] Fetching social candidates for influencerId: ${params.influencerId} (page: ${params.page})`);
    return await VoterQueries.getSocialCandidates(params);
  }
}

