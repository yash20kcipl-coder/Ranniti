import { Request, Response } from 'express';
import { ApiResponse } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { attachFileUrls } from '../../utils/fileUrl';
import { mobileDashboardService } from '../../services/mobile/mobileDashboard.service';
import { SurveyScoringService } from '../../services/tenant/surveyScoring.service';

export class MobileDashboardController {
  getMetrics = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const user = req.mobileUser!;
    const userId = user.id;
    const boothId = typeof req.query.boothId === 'string' && req.query.boothId.trim()
      ? req.query.boothId.trim()
      : undefined;
    const metrics = await mobileDashboardService.getDashboardMetrics({
      userId,
      role: user.role,
      tenantDbName: user.tenantDbName,
      assignedAcId: (user as any).assignedAcId,
      assignedPcId: (user as any).assignedPcId,
      assignedBoothIds: (user as any).assignedBoothIds,
      boothId,
    });

    const response = ApiResponse.success(metrics, 'Mobile dashboard statistics retrieved successfully');
    res.status(response.statusCode).json(response.body);
  });

  getSurveyScore = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const user = req.mobileUser!;
    const rawRange = typeof req.query.timeRange === 'string' ? req.query.timeRange : '30d';
    const timeRange = (['today', '7d', '30d', 'all'].includes(rawRange) ? rawRange : '30d') as
      | 'today'
      | '7d'
      | '30d'
      | 'all';

    const result = await SurveyScoringService.getMobileSurveyDashboard(
      { userId: user.id, role: user.role, timeRange },
      user.tenantDbName
    );

    if (result.myStats?.volunteer) {
      result.myStats.volunteer = attachFileUrls(result.myStats.volunteer, ['avatar'], req);
    }
    if (result.myStats?.recentUpdates) {
      result.myStats.recentUpdates = attachFileUrls(result.myStats.recentUpdates, ['voterAvatar'], req);
    }
    result.teamScores = result.teamScores.map((m) => attachFileUrls(m, ['avatar'], req));

    const response = ApiResponse.success(result, 'Volunteer survey score retrieved successfully');
    res.status(response.statusCode).json(response.body);
  });

  getPartySupport = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const user = req.mobileUser!;
    const boothId = typeof req.query.boothId === 'string' && req.query.boothId.trim()
      ? req.query.boothId.trim()
      : undefined;

    if (boothId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(boothId)) {
      res.status(400).json(ApiResponse.error('Invalid boothId format', 400).body);
      return;
    }

    const result = await mobileDashboardService.getPartySupport({
      userId: user.id,
      role: user.role,
      tenantDbName: user.tenantDbName,
      assignedAcId: (user as any).assignedAcId,
      assignedPcId: (user as any).assignedPcId,
      assignedBoothIds: (user as any).assignedBoothIds,
      boothId,
    });

    result.partyBreakdown = attachFileUrls(result.partyBreakdown, ['symbolLogo'], req);

    const response = ApiResponse.success(result, 'Party support breakdown retrieved successfully');
    res.status(response.statusCode).json(response.body);
  });

  getNextSurveyVoters = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const user = req.mobileUser!;
    const boothId = typeof req.query.boothId === 'string' && req.query.boothId.trim()
      ? req.query.boothId.trim()
      : undefined;

    if (boothId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(boothId)) {
      res.status(400).json(ApiResponse.error('Invalid boothId format', 400).body);
      return;
    }

    const excludeParam = typeof req.query.excludeIds === 'string' ? req.query.excludeIds : '';
    const excludeIds = excludeParam
      ? excludeParam.split(',').map((s) => s.trim()).filter(Boolean)
      : [];
    const limit = req.query.limit ? parseInt(String(req.query.limit), 10) : 10;

    const result = await SurveyScoringService.getNextSurveyVoters({
      userId: user.id,
      role: user.role,
      tenantDbName: user.tenantDbName,
      assignedBoothIds: (user as any).assignedBoothIds,
      assignedAcId: (user as any).assignedAcId,
      assignedPcId: (user as any).assignedPcId,
      boothId,
      excludeIds,
      limit,
    });

    const formattedVoters = attachFileUrls(result.voters, ['avatar', 'partySymbol'], req);
    const response = ApiResponse.success(
      { voters: formattedVoters },
      'Next survey voters retrieved successfully'
    );
    res.status(response.statusCode).json(response.body);
  });

  getPendingFields = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const user = req.mobileUser!;
    const boothId = typeof req.query.boothId === 'string' && req.query.boothId.trim()
      ? req.query.boothId.trim()
      : undefined;

    if (boothId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(boothId)) {
      res.status(400).json(ApiResponse.error('Invalid boothId format', 400).body);
      return;
    }

    const result = await SurveyScoringService.getPendingFieldCounts({
      userId: user.id,
      role: user.role,
      tenantDbName: user.tenantDbName,
      assignedBoothIds: (user as any).assignedBoothIds,
      assignedAcId: (user as any).assignedAcId,
      assignedPcId: (user as any).assignedPcId,
      boothId,
    });

    const response = ApiResponse.success(result, 'Pending update fields retrieved successfully');
    res.status(response.statusCode).json(response.body);
  });
}

export const mobileDashboardController = new MobileDashboardController();
