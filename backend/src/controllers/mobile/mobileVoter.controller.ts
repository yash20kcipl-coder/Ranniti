import { Request, Response } from 'express';
import { attachFileUrls } from '../../utils/fileUrl';
import { ApiResponse } from '../../utils/apiResponse';
import { ApiError } from '../../utils/apiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { mobileVoterService } from '../../services/mobile/mobileVoter.service';

export class MobileVoterController {
  getVoters = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const user = req.mobileUser!;
    const query = req.query;

    const filters = {
      search: (query.search as string) || '',
      boothId: (query.boothId && query.boothId !== 'All' && query.boothId !== 'all') ? (query.boothId as string) : '',
      acId: (query.acId && query.acId !== 'All' && query.acId !== 'all') ? (query.acId as string) : '',
      pcId: (query.pcId && query.pcId !== 'All' && query.pcId !== 'all') ? (query.pcId as string) : '',
      gender: (query.gender && query.gender !== 'all') ? (query.gender as string) : '',
      voterType: (query.voterType && query.voterType !== 'All' && query.voterType !== 'all') ? (query.voterType as string) : ((query.inclination as string) || ''),
      status: (query.status as string) || '',
      isDead: (query.isDead !== undefined && query.isDead !== '' && query.isDead !== 'all') ? (query.isDead as string) : '',
      partyId: (query.partyId && query.partyId !== 'All' && query.partyId !== 'all') ? (query.partyId as string) : '',
      religionId: (query.religionId && query.religionId !== 'All') ? (query.religionId as string) : '',
      casteId: (query.casteId && query.casteId !== 'All') ? (query.casteId as string) : '',
      ageGroup: (query.ageGroup as string) || '',
      isFamilyInfluencer: query.isFamilyInfluencer !== undefined ? String(query.isFamilyInfluencer) === 'true' : undefined,
      socialInfluencerScope: (query.socialInfluencerScope as string) || (String(query.isSocialInfluencer) === 'true' ? 'any' : undefined),
      socialInfluencerId: (query.socialInfluencerId as string) || '',
      familyInfluencerId: (query.familyInfluencerId as string) || '',
      influencerRole: (query.influencerRole && query.influencerRole !== 'all') ? (query.influencerRole as string) : '',
      tags: (query.tags && query.tags !== 'all') ? (query.tags as string) : '',
      isVolunteer: (query.isVolunteer !== undefined && query.isVolunteer !== '' && query.isVolunteer !== 'all') ? String(query.isVolunteer) : '',
      society: (query.society as string) || '',
      page: query.page ? parseInt(query.page as string, 10) : 1,
      limit: query.limit ? parseInt(query.limit as string, 10) : 25,
    };

    const result = await mobileVoterService.getAssignedVoters(user, filters);
    const formattedData = result.data.map(voter => attachFileUrls(voter, undefined, req));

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
      'Voter list retrieved successfully'
    );
    res.status(response.statusCode).json(response.body);
  });

  getSocieties = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const user = req.mobileUser!;
    const query = req.query;

    const filters = {
      search: (query.search as string) || '',
      boothId: (query.boothId && query.boothId !== 'All' && query.boothId !== 'all') ? (query.boothId as string) : '',
      acId: (query.acId && query.acId !== 'All' && query.acId !== 'all') ? (query.acId as string) : '',
      wardId: (query.wardId && query.wardId !== 'All' && query.wardId !== 'all') ? (query.wardId as string) : '',
      page: query.page ? parseInt(query.page as string, 10) : 1,
      limit: query.limit ? parseInt(query.limit as string, 10) : 20,
    };

    const result = await mobileVoterService.getAssignedSocieties(user, filters);

    const response = ApiResponse.success(
      {
        societies: result.data,
        pagination: {
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages,
        },
      },
      'Societies retrieved successfully'
    );
    res.status(response.statusCode).json(response.body);
  });

  getInfluencerOptions = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const user = req.mobileUser!;
    const search = req.query.search as string;
    const boothId = req.query.boothId as string;
    const excludeId = req.query.excludeId as string;
    const type = req.query.type as string;

    const options = await mobileVoterService.getInfluencerOptions(user, { search, boothId, excludeId, type });
    const formattedOptions = attachFileUrls(options, ['avatar'], req);

    const response = ApiResponse.success(formattedOptions, 'Influencer options retrieved successfully');
    res.status(response.statusCode).json(response.body);
  });

  getFamilyCandidates = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const user = req.mobileUser!;
    const params = {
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
    };

    const result = await mobileVoterService.getFamilyCandidates(user, params);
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

  getSocialCandidates = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const user = req.mobileUser!;
    const params = {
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
    };

    const result = await mobileVoterService.getSocialCandidates(user, params);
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
      'Social candidates retrieved successfully'
    );
    res.status(response.statusCode).json(response.body);
  });

  bulkAssignInfluencer = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const user = req.mobileUser!;
    const { influencerId, influencerType, voterIds = [], socialInfluencerScope } = req.body;

    const count = await mobileVoterService.bulkAssignInfluencer(user, {
      influencerId,
      influencerType,
      voterIds,
      socialInfluencerScope,
    });

    const message =
      voterIds.length === 0 && influencerType === 'social'
        ? 'Social influencer tag updated successfully'
        : `${count} voters successfully linked to influencer`;

    const response = ApiResponse.success(
      { updatedCount: count },
      message
    );
    res.status(response.statusCode).json(response.body);
  });

  createExternalInfluencer = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const user = req.mobileUser!;
    const { name, mobileNo, boothId, socialInfluencerScope, profession, notes } = req.body;
    const created = await mobileVoterService.createExternalInfluencer(user, {
      name,
      mobileNo,
      boothId: boothId || null,
      socialInfluencerScope: socialInfluencerScope || (boothId ? 'booth' : 'ac'),
      profession: profession || null,
      notes: notes || null,
    });
    const response = ApiResponse.success(created, 'External influencer created successfully', 201);
    res.status(response.statusCode).json(response.body);
  });

  getExternalInfluencers = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const user = req.mobileUser!;
    const boothIdsParam = req.query.boothIds as string | undefined;
    const result = await mobileVoterService.getExternalInfluencers(user, {
      search: req.query.search as string | undefined,
      boothId: req.query.boothId as string | undefined,
      boothIds: boothIdsParam ? boothIdsParam.split(',').map((s) => s.trim()).filter(Boolean) : undefined,
      page: req.query.page ? Number(req.query.page) : 1,
      limit: req.query.limit ? Number(req.query.limit) : 50,
    });
    const response = ApiResponse.success(
      {
        externalInfluencers: result.data,
        pagination: {
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages,
        },
      },
      'External influencers retrieved successfully'
    );
    res.status(response.statusCode).json(response.body);
  });

  deleteExternalInfluencer = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const user = req.mobileUser!;
    const id = String(req.params.id);
    const deleted = await mobileVoterService.deleteExternalInfluencer(user, id);
    if (!deleted) {
      throw ApiError.notFound('External influencer not found');
    }
    const response = ApiResponse.success({ id }, 'External influencer deleted successfully');
    res.status(response.statusCode).json(response.body);
  });

  bulkAssignTags = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const user = req.mobileUser!;
    const { voterIds = [], tags = [], mode = 'add' } = req.body;

    const count = await mobileVoterService.bulkAssignTags(user, {
      voterIds,
      tags,
      mode,
    });

    const response = ApiResponse.success(
      { updatedCount: count },
      `Tags updated for ${count} voter${count === 1 ? '' : 's'}`
    );
    res.status(response.statusCode).json(response.body);
  });

  getVoterById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const voterId = req.params.id as string;
    const user = req.mobileUser!;

    if (!voterId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(voterId)) {
      res.status(400).json(ApiResponse.error('Invalid voter ID format', 400).body);
      return;
    }

    const voter = await mobileVoterService.getVoterByIdWithScopeCheck(user, voterId);
    const formattedVoter = attachFileUrls(voter, undefined, req);

    const response = ApiResponse.success(formattedVoter, 'Voter details retrieved successfully');
    res.status(response.statusCode).json(response.body);
  });

  getVoterFamily = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const voterId = req.params.id as string;
    const user = req.mobileUser!;

    if (!voterId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(voterId)) {
      res.status(400).json(ApiResponse.error('Invalid voter ID format', 400).body);
      return;
    }

    const familyData = await mobileVoterService.getVoterFamily(user, voterId);
    const formattedHead = attachFileUrls(familyData.head, ['avatar', 'partySymbol'], req);
    const formattedMembers = attachFileUrls(familyData.members, ['avatar', 'partySymbol'], req);

    const response = ApiResponse.success(
      {
        ...familyData,
        head: formattedHead,
        members: formattedMembers,
      },
      'Voter family details retrieved successfully'
    );
    res.status(response.statusCode).json(response.body);
  });

  createVoter = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const user = req.mobileUser!;

    const newVoter = await mobileVoterService.createVoterWithPermissionCheck(
      user,
      req.body
    );
    const formattedVoter = attachFileUrls(newVoter, undefined, req);

    const response = ApiResponse.success(formattedVoter, 'Voter record created successfully', 201);
    res.status(response.statusCode).json(response.body);
  });

  updateVoter = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const voterId = req.params.id as string;
    const user = req.mobileUser!;

    if (!voterId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(voterId)) {
      res.status(400).json(ApiResponse.error('Invalid voter ID format', 400).body);
      return;
    }

    const updatedVoter = await mobileVoterService.updateVoterWithPermissionCheck(
      user,
      voterId,
      req.body
    );
    const formattedVoter = attachFileUrls(updatedVoter, undefined, req);

    const response = ApiResponse.success(formattedVoter, 'Voter record updated successfully');
    res.status(response.statusCode).json(response.body);
  });
}

export const mobileVoterController = new MobileVoterController();
