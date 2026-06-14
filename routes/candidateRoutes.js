const express = require('express');
const controller = require('../controllers/candidateController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);
router.get('/', controller.listCandidates);
router.get('/shortlisted', controller.shortlisted);
router.get('/:id', controller.candidateDetails);
router.get('/:id/resume', controller.viewResume);
router.post('/:id/update', controller.updateCandidate);
router.post('/:id/delete', controller.deleteCandidate);
module.exports = router;
