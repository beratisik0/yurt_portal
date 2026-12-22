const { Announcement } = require('../models');

const VALID_CATEGORIES = ['Çarşaf Değişimi', 'Maç & Etkinlik', 'Genel Duyuru'];

async function getIndex(req, res, next) {
  try {
    const selectedCategory = VALID_CATEGORIES.includes(req.query.kategori)
      ? req.query.kategori
      : '';
    const searchQuery = String(req.query.q || '').trim();

    const announcements = await Announcement.findAll({
      category: selectedCategory,
      search: searchQuery,
    });

    res.render('announcements/index', {
      title: 'Duyurular ve Etkinlikler | Yurt Portalı',
      activeNav: 'announcements',
      announcements,
      categories: VALID_CATEGORIES,
      selectedCategory,
      searchQuery,
    });
  } catch (err) {
    next(err);
  }
}

async function getDetail(req, res, next) {
  try {
    const announcement = await Announcement.findBySlug(req.params.slug);

    if (!announcement) {
      return res.status(404).render('errors/404', {
        title: 'Duyuru Bulunamadı',
        activeNav: 'announcements',
      });
    }

    const related = await Announcement.findRelated(
      announcement.Id,
      announcement.Category,
      3
    );

    return res.render('announcements/detail', {
      title: `${announcement.Title} | Yurt Portalı`,
      activeNav: 'announcements',
      announcement,
      related,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getIndex,
  getDetail,
};
