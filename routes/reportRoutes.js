const express = require('express');
const controller = require('../controllers/reportController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);
router.get('/', controller.reports);
router.get('/export/csv', controller.exportCsv);
router.get('/export/pdf', controller.exportPdf);
module.exports = router;
