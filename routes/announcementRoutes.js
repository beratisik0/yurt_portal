const express = require('express');
const router = express.Router();
const announcementController = require('../controllers/announcementController');

router.get('/duyurular', announcementController.getIndex);
router.get('/duyuru/:slug', announcementController.getDetail);

module.exports = router;
