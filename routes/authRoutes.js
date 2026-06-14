const express = require('express');
const controller = require('../controllers/authController');
const { requireAuth, guestOnly } = require('../middleware/auth');

const router = express.Router();
router.get('/', (req, res) => res.redirect(req.session.user ? '/dashboard' : '/login'));
router.get('/login', guestOnly, controller.showLogin);
router.post('/login', guestOnly, controller.login);
router.post('/logout', requireAuth, controller.logout);
router.get('/profile', requireAuth, controller.showProfile);
router.post('/profile', requireAuth, controller.updateProfile);

module.exports = router;
