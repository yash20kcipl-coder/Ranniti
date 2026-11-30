import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { MapGisService } from '../../services/tenant/mapGis.service';

export class MapGisController {
  static getElections = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const tenantDbName = req.tenantDbName || req.user?.tenantDbName || null;
    const elections = await MapGisService.getElections(tenantDbName);
    const response = ApiResponse.success(elections, 'Map elections retrieved successfully');
    res.status(response.statusCode).json(response.body);
  });

  static getAnalytics = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const tenantDbName = req.tenantDbName || req.user?.tenantDbName || null;
    const analytics = await MapGisService.getAnalytics(
      {
        electionId: (req.query.electionId as string) || undefined,
        level: ((req.query.level as string) || 'india') as any,
        stateName: (req.query.stateName as string) || undefined,
        pcName: (req.query.pcName as string) || undefined,
        acName: (req.query.acName as string) || undefined,
        boothId: (req.query.boothId as string) || undefined,
        metric: (req.query.metric as string) || undefined,
      },
      tenantDbName
    );
    const response = ApiResponse.success(analytics, 'Map analytics retrieved successfully');
    res.status(response.statusCode).json(response.body);
  });

  static search = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const tenantDbName = req.tenantDbName || req.user?.tenantDbName || null;
    const q = String(req.query.q || '').trim();
    const results = await MapGisService.searchEntities(q, tenantDbName);
    const response = ApiResponse.success(results, 'Map search results retrieved successfully');
    res.status(response.statusCode).json(response.body);
  });
}
