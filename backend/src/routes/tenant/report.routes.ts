import { Router } from 'express';
import { tenantReportController } from '../../controllers/tenant/report.controller';

const router = Router();

router.get('/voter-sync', tenantReportController.getVoterSyncReport);
router.get('/voter-sync/export', tenantReportController.exportVoterSyncExcel);
router.get('/voting', tenantReportController.getVotingReport);
router.get('/voting/export', tenantReportController.exportVotingReportExcel);
router.get('/volunteer-outreach/export', tenantReportController.exportVolunteerOutreachExcel);
router.get('/volunteer-outreach-voters', tenantReportController.getVolunteerOutreachVoters);
router.get('/voter-tags', tenantReportController.getVoterTagsReport);
router.get('/voter-tags/export', tenantReportController.exportVoterTagsExcel);
router.get('/migrated-voters', tenantReportController.getMigratedVotersReport);
router.get('/migrated-voters/export', tenantReportController.exportMigratedVotersExcel);
router.get('/influencers', tenantReportController.getInfluencerReport);
router.get('/influencers/export', tenantReportController.exportInfluencerReportExcel);

export const tenantReportRoutes = router;
