const express = require('express');
const router = express.Router();
const qaController = require('../controllers/qaController');
const { requireAuth } = require('../middlewares/authMiddleware');

router.get('/soru-cevap', qaController.getIndex);
router.post('/soru-cevap', requireAuth, qaController.postQuestion);

router.get('/soru/:slug', qaController.getDetail);
router.post('/soru/:slug/cevap', requireAuth, qaController.postAnswer);

module.exports = router;
