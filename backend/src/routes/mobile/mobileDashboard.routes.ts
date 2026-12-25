import { Router } from 'express';
import { authenticateMobileUser } from '../../middlewares/mobileAuth.middleware';
import { mobileDashboardController } from '../../controllers/mobile/mobileDashboard.controller';

const router = Router();

router.get('/', authenticateMobileUser, mobileDashboardController.getMetrics);
router.get('/survey-score', authenticateMobileUser, mobileDashboardController.getSurveyScore);
router.get('/next-survey-voters', authenticateMobileUser, mobileDashboardController.getNextSurveyVoters);
router.get('/pending-fields', authenticateMobileUser, mobileDashboardController.getPendingFields);
router.get('/party-support', authenticateMobileUser, mobileDashboardController.getPartySupport);

export const mobileDashboardRoutes = router;
