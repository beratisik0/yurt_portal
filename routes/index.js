const express = require('express');
const router = express.Router();

const homeController = require('../controllers/homeController');
const sitemapController = require('../controllers/sitemapController');

const authRoutes = require('./authRoutes');
const announcementRoutes = require('./announcementRoutes');
const mealRoutes = require('./mealRoutes');
const galleryRoutes = require('./galleryRoutes');
const qaRoutes = require('./qaRoutes');
const adminRoutes = require('./adminRoutes');

router.get('/', homeController.getHome);
router.get('/site-haritasi', sitemapController.getHtmlSitemap);
router.get('/sitemap.xml', sitemapController.getXmlSitemap);

router.use(authRoutes);
router.use(announcementRoutes);
router.use(mealRoutes);
router.use(galleryRoutes);
router.use(qaRoutes);
router.use(adminRoutes);

module.exports = router;
