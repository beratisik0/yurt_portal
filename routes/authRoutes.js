const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { requireAuth, redirectIfAuth } = require('../middlewares/authMiddleware');

router.get('/giris', redirectIfAuth, authController.getLogin);
router.post('/giris', redirectIfAuth, authController.postLogin);

router.get('/kayit', redirectIfAuth, authController.getRegister);
router.post('/kayit', redirectIfAuth, authController.postRegister);

router.post('/cikis', requireAuth, authController.postLogout);
router.get('/profil', requireAuth, authController.getProfile);

module.exports = router;
