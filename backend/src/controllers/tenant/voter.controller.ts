import { Request, Response } from 'express';
import { attachFileUrls } from '../../utils/fileUrl';
import { ApiResponse } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { VoterService } from '../../services/tenant/voter.service';
import { VoterPdfExportService } from '../../services/tenant/voterPdfExport.service';
import { VoterFilterParams, FamilyCandidateParams, SocialCandidateParams } from '../../models/voter.model';

export class VoterController {
  static getVoters = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const assignedAcIds = req.user?.assignedAcIds || (req.user?.assignedAcId ? [req.user.assignedAcId] : []);
    const filterParams: VoterFilterParams = {
      page: req.query.page ? parseInt(req.query.page as string, 10) : 1,
      limit: req.query.limit ? parseInt(req.query.limit as string, 10) : 25,
      search: req.query.search as string,
      stateId: req.query.stateId as string,
      districtId: req.query.districtId as string,
      boothId: req.query.boothId as string,
      acId: req.query.acId as string,
      pcId: req.query.pcId as string,
      acIds: req.user?.role !== 'super_admin' && assignedAcIds.length > 0 ? assignedAcIds : undefined,
      tenantDbName: (req.tenantDbName || req.user?.tenantDbName),
      gender: req.query.gender as string,
      voterType: req.query.voterType as string,
      status: req.query.status as string,
      isDead: req.query.isDead as string,
      religionId: req.query.religionId as string,
      casteId: req.query.casteId as string,
      partyId: req.query.partyId as string,
      ageGroup: req.query.ageGroup as string,
      familyInfluencerId: req.query.familyInfluencerId as string,
      socialInfluencerId: req.query.socialInfluencerId as string,
      isFamilyInfluencer: req.query.isFamilyInfluencer as string,
      socialInfluencerScope: (req.query.socialInfluencerScope as string) || (req.query.isSocialInfluencer === 'true' ? 'any' : undefined),
      influencerStatus: req.query.influencerStatus as string,
      influencerRole: req.query.influencerRole as string,
      isVolunteer: req.query.isVolunteer as string,
      cachedTotal: req.query.cachedTotal ? parseInt(req.query.cachedTotal as string, 10) : undefined,
    };

    const result = await VoterService.getVoters(filterParams);
    const formattedData = attachFileUrls(result.data, ['avatar', 'partySymbol'], req);
    const response = ApiResponse.success(
      {
        voters: formattedData,
        pagination: {
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages,
        },
      },
      'Voters retrieved successfully'
    );
    res.status(response.statusCode).json(response.body);
  });

  static getVoterById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const id = req.params.id as string;
    const voter = await VoterService.getVoterById(id, (req.tenantDbName || req.user?.tenantDbName));
    if (!voter) {
      const errRes = ApiResponse.error('Voter record not found', 404);
      res.status(errRes.statusCode).json(errRes.body);
      return;
    }
    const formattedVoter = attachFileUrls(voter, ['avatar', 'partySymbol'], req);
    const response = ApiResponse.success(formattedVoter, 'Voter retrieved successfully');
    res.status(response.statusCode).json(response.body);
  });

  static createVoter = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const newVoter = await VoterService.createVoter(req.body, (req.tenantDbName || req.user?.tenantDbName));
    const formattedVoter = attachFileUrls(newVoter, ['avatar'], req);
    const response = ApiResponse.success(formattedVoter, 'Voter created successfully', 201);
    res.status(response.statusCode).json(response.body);
  });

  static updateVoter = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const id = req.params.id as string;
    const volunteerId = (req.user as any)?.id || null;
    const updatedVoter = await VoterService.updateVoter(
      id,
      req.body,
      (req.tenantDbName || req.user?.tenantDbName),
      volunteerId
    );
    if (!updatedVoter) {
      const errRes = ApiResponse.error('Voter not found or update failed', 404);
      res.status(errRes.statusCode).json(errRes.body);
      return;
    }
    const formattedVoter = attachFileUrls(updatedVoter, ['avatar', 'partySymbol'], req);
    const response = ApiResponse.success(formattedVoter, 'Voter updated successfully');
    res.status(response.statusCode).json(response.body);
  });

  static deleteVoter = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const id = req.params.id as string;
    const success = await VoterService.deleteVoter(id, (req.tenantDbName || req.user?.tenantDbName));
    if (!success) {
      const errRes = ApiResponse.error('Voter not found or deletion failed', 404);
      res.status(errRes.statusCode).json(errRes.body);
      return;
    }
    const response = ApiResponse.success(null, 'Voter deleted successfully');
    res.status(response.statusCode).json(response.body);
  });

  static getVoterStats = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const assignedAcIds = req.user?.assignedAcIds || (req.user?.assignedAcId ? [req.user.assignedAcId] : []);
    const filterParams: Partial<VoterFilterParams> = {
      boothId: req.query.boothId as string,
      acId: req.query.acId as string,
      pcId: req.query.pcId as string,
      acIds: req.user?.role !== 'super_admin' && assignedAcIds.length > 0 ? assignedAcIds : undefined,
      tenantDbName: (req.tenantDbName || req.user?.tenantDbName),
    };
    const stats = await VoterService.getVoterStats(filterParams);
    const response = ApiResponse.success(stats, 'Voter statistics retrieved successfully');
    res.status(response.statusCode).json(response.body);
  });

  static getInfluencerOptions = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const search = req.query.search as string;
    const boothId = req.query.boothId as string;
    const excludeId = req.query.excludeId as string;
    const type = req.query.type as string;

    const options = await VoterService.getInfluencerOptions(search, boothId, excludeId, type, (req.tenantDbName || req.user?.tenantDbName));
    const transformedOptions = attachFileUrls(options, ['avatar'], req);
    const response = ApiResponse.success(transformedOptions, 'Influencer options retrieved successfully');
    res.status(response.statusCode).json(response.body);
  });

  static bulkAssignInfluencer = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { influencerId, influencerType, voterIds = [], socialInfluencerScope } = req.body;
    const count = await VoterService.bulkAssignInfluencer(
      influencerId || null,
      influencerType,
      voterIds,
      (req.tenantDbName || req.user?.tenantDbName),
      socialInfluencerScope
    );
    const message =
      voterIds.length === 0 && influencerType === 'social'
        ? 'Social influencer tag updated successfully'
        : `${count} voters successfully linked to influencer`;
    const response = ApiResponse.success({ updatedCount: count }, message);
    res.status(response.statusCode).json(response.body);
  });

  static exportVoters = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const assignedAcIds = req.user?.assignedAcIds || (req.user?.assignedAcId ? [req.user.assignedAcId] : []);
    const filterParams: VoterFilterParams = {
      search: req.query.search as string,
      boothId: req.query.boothId as string,
      acId: req.query.acId as string,
      pcId: req.query.pcId as string,
      acIds: req.user?.role !== 'super_admin' && assignedAcIds.length > 0 ? assignedAcIds : undefined,
      tenantDbName: (req.tenantDbName || req.user?.tenantDbName),
      gender: req.query.gender as string,
      voterType: req.query.voterType as string,
      status: req.query.status as string,
      isDead: req.query.isDead as string,
      religionId: req.query.religionId as string,
      casteId: req.query.casteId as string,
      partyId: req.query.partyId as string,
      isFamilyInfluencer: req.query.isFamilyInfluencer as string,
      socialInfluencerScope: req.query.socialInfluencerScope as string,
    };

    await VoterService.exportVotersStream(res, filterParams);
  });

  static exportBoothVotersPdf = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const boothId = req.query.boothId as string;
    if (!boothId || !boothId.trim()) {
      res.status(400).json({ success: false, message: 'boothId is required for PDF roll export' });
      return;
    }

    const language = (req.query.language as 'gu' | 'en') || 'gu';
    const includePhotos = req.query.includePhotos !== 'false';
    const tenantDbName = (req.tenantDbName || req.user?.tenantDbName);

    await VoterPdfExportService.exportBoothVoterListPdf(res, {
      boothId,
      language,
      tenantDbName,
      includePhotos,
    });
  });

  static getFamilyCandidates = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const params: FamilyCandidateParams = {
      influencerId: req.query.influencerId as string,
      boothId: req.query.boothId as string,
      search: req.query.search as string,
      houseNo: req.query.houseNo as string,
      sameHouseOnly: req.query.sameHouseOnly as string,
      sameSurnameOnly: req.query.sameSurnameOnly as string,
      unassignedOnly: req.query.unassignedOnly as string,
      sectionNo: req.query.sectionNo ? Number(req.query.sectionNo) : undefined,
      gender: req.query.gender as string,
      page: req.query.page ? Number(req.query.page) : 1,
      limit: req.query.limit ? Number(req.query.limit) : 10,
      tenantDbName: (req.tenantDbName || req.user?.tenantDbName),
    };

    const result = await VoterService.getFamilyCandidates(params);

    const transformedCandidates = attachFileUrls(result.data, ['avatar'], req);
    const transformedInfluencer = result.influencer
      ? attachFileUrls([result.influencer], ['avatar'], req)[0]
      : null;

    const response = ApiResponse.success(
      {
        voters: transformedCandidates,
        pagination: {
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages,
        },
        influencer: transformedInfluencer,
      },
      'Family candidates retrieved successfully'
    );
    res.status(response.statusCode).json(response.body);
  });

  static getSocialCandidates = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const params: SocialCandidateParams = {
      influencerId: req.query.influencerId as string,
      boothId: req.query.boothId as string,
      acWise: req.query.acWise as string,
      search: req.query.search as string,
      sectionNo: req.query.sectionNo ? Number(req.query.sectionNo) : undefined,
      gender: req.query.gender as string,
      voterType: req.query.voterType as string,
      casteId: req.query.casteId as string,
      unassignedOnly: req.query.unassignedOnly as string,
      page: req.query.page ? Number(req.query.page) : 1,
      limit: req.query.limit ? Number(req.query.limit) : 10,
      tenantDbName: (req.tenantDbName || req.user?.tenantDbName),
    };

    const result = await VoterService.getSocialCandidates(params);

    const transformedCandidates = attachFileUrls(result.data, ['avatar'], req);
    const transformedInfluencer = result.influencer
      ? attachFileUrls([result.influencer], ['avatar'], req)[0]
      : null;

    const response = ApiResponse.success(
      {
        voters: transformedCandidates,
        pagination: {
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages,
        },
        influencer: transformedInfluencer,
      },
      'Social influencer candidate voters retrieved successfully'
    );
    res.status(response.statusCode).json(response.body);
  });
}
