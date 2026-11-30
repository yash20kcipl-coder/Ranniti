import { Router } from 'express';
import { validate } from '../../middlewares/validate.middleware';
import { MapGisController } from '../../controllers/tenant/mapGis.controller';
import { mapAnalyticsQuerySchema, mapSearchQuerySchema } from '../../schemas/mapGis.schema';

const router = Router();

router.get('/elections', MapGisController.getElections);
router.get('/analytics', validate(mapAnalyticsQuerySchema), MapGisController.getAnalytics);
router.get('/search', validate(mapSearchQuerySchema), MapGisController.search);

export const superAdminMapGisRoutes = router;
