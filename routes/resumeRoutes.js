const path = require('path');
const fs = require('fs');
const express = require('express');
const multer = require('multer');
const controller = require('../controllers/resumeController');
const { requireAuth } = require('../middleware/auth');

const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', 'uploads', 'resumes'),
  filename: (req, file, callback) => {
    const safeBase = path.parse(file.originalname).name.replace(/[^a-z0-9_-]/gi, '-').slice(0, 60) || 'resume';
    callback(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}-${safeBase}${path.extname(file.originalname).toLowerCase()}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024, files: 20 },
  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (['.pdf', '.docx'].includes(extension)) return callback(null, true);
    callback(new Error('Only PDF and DOCX files are allowed.'));
  }
});

const router = express.Router();
router.use(requireAuth);
router.get('/upload', controller.showUpload);
router.post('/upload', (req, res, next) => {
  upload.array('resumes', 20)(req, res, (error) => {
    if (!error) return controller.uploadResumes(req, res, next);
    (req.files || []).forEach((file) => {
      if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    });
    next(error);
  });
});
module.exports = router;
