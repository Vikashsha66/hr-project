const express = require('express');
const controller = require('../controllers/jobController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);
router.get('/', controller.listJobs);
router.get('/new', controller.showCreate);
router.post('/', controller.createJob);
router.get('/:id/edit', controller.showEdit);
router.post('/:id/edit', controller.updateJob);
router.get('/:id/candidates', controller.jobCandidates);
router.post('/:id/delete', controller.deleteJob);
module.exports = router;
