const express = require('express');
const router = express.Router();
const galleryController = require('../controllers/galleryController');

router.get('/galeri', galleryController.getIndex);
router.get('/galeri/:slug', galleryController.getDetail);

module.exports = router;
