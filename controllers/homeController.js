const {
  Announcement,
  MealMenu,
  GalleryAlbum,
  Question,
} = require('../models');
const { toDateOnly } = require('../utils/formatHelper');

async function getHome(req, res, next) {
  try {
    const todayStr = toDateOnly(new Date());

    const [
      todayMeals,
      upcomingEvents,
      linenAnnouncements,
      latestAnnouncements,
      albums,
      recentQuestions,
    ] = await Promise.all([
      MealMenu.findByDate(todayStr),
      Announcement.findAll({
        category: 'Maç & Etkinlik',
        limit: 3,
        orderBy: 'EventDate ASC',
      }),
      Announcement.findAll({
        category: 'Çarşaf Değişimi',
        limit: 3,
      }),
      Announcement.findAll({ limit: 6 }),
      GalleryAlbum.findAllWithPhotos({ limit: 4 }),
      Question.findRecentApproved(4),
    ]);

    const breakfast = todayMeals.find((m) => m.MealType === 'Kahvaltı') || null;
    const dinner = todayMeals.find((m) => m.MealType === 'Akşam Yemeği') || null;

    res.render('home/index', {
      title: 'Ana Sayfa | Öğrenci Yurdu Yaşam ve Yönetim Portalı',
      activeNav: 'home',
      breakfast,
      dinner,
      todayStr,
      upcomingEvents,
      linenAnnouncements,
      latestAnnouncements,
      albums,
      recentQuestions,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getHome };
