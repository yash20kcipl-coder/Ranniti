import { Router } from 'express';
import { authenticateMobileUser } from '../../middlewares/mobileAuth.middleware';
import { mobileVoterController } from '../../controllers/mobile/mobileVoter.controller';
import { validate } from '../../middlewares/validate.middleware';
import {
  voterIdParamSchema,
  bulkAssignInfluencerSchema,
  createExternalInfluencerSchema,
  bulkAssignTagsSchema,
  familyCandidatesQuerySchema,
  socialCandidatesQuerySchema,
} from '../../schemas/voter.schema';

const router = Router();

router.use(authenticateMobileUser);

router.get('/', mobileVoterController.getVoters);
router.get('/societies', mobileVoterController.getSocieties);
router.post('/', mobileVoterController.createVoter);
router.get('/influencer-options', mobileVoterController.getInfluencerOptions);
router.get('/external-influencers', mobileVoterController.getExternalInfluencers);
router.post('/external-influencers', validate(createExternalInfluencerSchema), mobileVoterController.createExternalInfluencer);
router.delete('/external-influencers/:id', validate(voterIdParamSchema), mobileVoterController.deleteExternalInfluencer);
router.get('/family-candidates', validate(familyCandidatesQuerySchema), mobileVoterController.getFamilyCandidates);
router.get('/social-candidates', validate(socialCandidatesQuerySchema), mobileVoterController.getSocialCandidates);
router.post('/bulk-assign-influencer', validate(bulkAssignInfluencerSchema), mobileVoterController.bulkAssignInfluencer);
router.post('/bulk-assign-tags', validate(bulkAssignTagsSchema), mobileVoterController.bulkAssignTags);
router.put('/:id', mobileVoterController.updateVoter);
router.get('/:id/family', mobileVoterController.getVoterFamily);
router.get('/:id', mobileVoterController.getVoterById);

export const mobileVoterRoutes = router;
