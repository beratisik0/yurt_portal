const fs = require('fs');
const path = require('path');
const {
  User,
  Role,
  Announcement,
  MealMenu,
  GalleryAlbum,
  GalleryPhoto,
  Question,
  Answer,
  VisitorLog,
} = require('../models');
const { generateUniqueSlug } = require('../utils/slugHelper');
const { toDateOnly } = require('../utils/formatHelper');

function removeUploadedFileIfUserAsset(webPath) {
  if (!webPath || typeof webPath !== 'string') return;
  const normalized = webPath.replace(/\\/g, '/');
  if (
    normalized.startsWith('/images/foto_galeri/user-') ||
    normalized.startsWith('/images/haber_imaj/user-') ||
    normalized.startsWith('/uploads/gallery/user-') ||
    normalized.startsWith('/uploads/announcements/user-')
  ) {
    const absPath = path.join(__dirname, '..', 'public', normalized);
    if (fs.existsSync(absPath)) {
      fs.unlink(absPath, () => { });
    }
  }
}

async function getDashboard(req, res, next) {
  try {
    const [
      announcementCount,
      mealCount,
      albumCount,
      photoCount,
      pendingQuestionCount,
      totalQuestionCount,
      userCount,
      visitorCount,
      pendingQuestions,
    ] = await Promise.all([
      Announcement.count(),
      MealMenu.count(),
      GalleryAlbum.count(),
      GalleryPhoto.count(),
      Question.count(true),
      Question.count(false),
      User.count(),
      VisitorLog.count(),
      Question.findPending(5),
    ]);

    res.render('admin/dashboard', {
      title: 'Yönetim Paneli | Yurt Portalı',
      activeNav: 'admin',
      adminTab: 'dashboard',
      stats: {
        announcementCount,
        mealCount,
        albumCount,
        photoCount,
        pendingQuestionCount,
        totalQuestionCount,
        userCount,
        visitorCount,
      },
      pendingQuestions,
    });
  } catch (err) {
    next(err);
  }
}

// ==================== DUYURULAR ====================
async function getAnnouncements(req, res, next) {
  try {
    const announcements = await Announcement.findAll();

    let editItem = null;
    if (req.query.duzenle) {
      editItem = await Announcement.findByPk(req.query.duzenle);
    }

    res.render('admin/announcements', {
      title: 'Duyuru Yönetimi | Yönetim Paneli',
      activeNav: 'admin',
      adminTab: 'announcements',
      announcements,
      editItem,
    });
  } catch (err) {
    next(err);
  }
}

async function postCreateAnnouncement(req, res, next) {
  try {
    const title = String(req.body.title || '').trim();
    const category = String(req.body.category || 'Genel Duyuru').trim();
    const content = String(req.body.content || '').trim();
    const eventDateRaw = String(req.body.eventDate || '').trim();

    if (!title || !content) {
      req.flash('danger', 'Duyuru başlığı ve içeriği zorunludur.');
      return res.redirect('/yonetim/duyurular');
    }

    const slug = await generateUniqueSlug(Announcement, title);
    const defaultImage =
      category === 'Çarşaf Değişimi'
        ? '/images/haber_imaj/carsaf-degisimi.svg'
        : category === 'Maç & Etkinlik'
          ? '/images/haber_imaj/derbi-etkinlik.svg'
          : '/images/haber_imaj/genel-duyuru.svg';

    const imageUrl = req.file
      ? `/images/haber_imaj/${req.file.filename}`
      : defaultImage;

    await Announcement.create({
      Title: title,
      Slug: slug,
      Category: category,
      Content: content,
      EventDate: eventDateRaw ? new Date(eventDateRaw) : null,
      ImageUrl: imageUrl,
      AuthorId: req.user.Id,
    });

    req.flash('success', `Duyuru yayınlandı: /duyuru/${slug}`);
    return res.redirect('/yonetim/duyurular');
  } catch (err) {
    return next(err);
  }
}

async function postUpdateAnnouncement(req, res, next) {
  try {
    const item = await Announcement.findByPk(req.params.id);
    if (!item) {
      req.flash('danger', 'Güncellenecek duyuru bulunamadı.');
      return res.redirect('/yonetim/duyurular');
    }

    const title = String(req.body.title || '').trim();
    const category = String(req.body.category || item.Category).trim();
    const content = String(req.body.content || '').trim();
    const eventDateRaw = String(req.body.eventDate || '').trim();

    if (!title || !content) {
      req.flash('danger', 'Duyuru başlığı ve içeriği boş bırakılamaz.');
      return res.redirect(`/yonetim/duyurular?duzenle=${item.Id}`);
    }

    const newSlug =
      title !== item.Title ? await generateUniqueSlug(Announcement, title, item.Id) : item.Slug;

    let imageUrl = item.ImageUrl;
    if (req.file) {
      removeUploadedFileIfUserAsset(item.ImageUrl);
      imageUrl = `/images/haber_imaj/${req.file.filename}`;
    }

    await Announcement.update(item.Id, {
      Title: title,
      Slug: newSlug,
      Category: category,
      Content: content,
      EventDate: eventDateRaw ? new Date(eventDateRaw) : null,
      ImageUrl: imageUrl,
    });

    req.flash('success', 'Duyuru güncellendi.');
    return res.redirect('/yonetim/duyurular');
  } catch (err) {
    return next(err);
  }
}

async function postDeleteAnnouncement(req, res, next) {
  try {
    const item = await Announcement.findByPk(req.params.id);
    if (!item) {
      req.flash('danger', 'Duyuru bulunamadı.');
      return res.redirect('/yonetim/duyurular');
    }
    removeUploadedFileIfUserAsset(item.ImageUrl);
    await Announcement.destroy(item.Id);
    req.flash('success', 'Duyuru silindi.');
    return res.redirect('/yonetim/duyurular');
  } catch (err) {
    return next(err);
  }
}

// ==================== YEMEK PROGRAMI ====================
async function getMeals(req, res, next) {
  try {
    const meals = await MealMenu.findAll();

    let editItem = null;
    if (req.query.duzenle) {
      editItem = await MealMenu.findByPk(req.query.duzenle);
    }

    res.render('admin/meals', {
      title: 'Yemek Listesi Yönetimi | Yönetim Paneli',
      activeNav: 'admin',
      adminTab: 'meals',
      meals,
      editItem,
      todayStr: toDateOnly(new Date()),
    });
  } catch (err) {
    next(err);
  }
}

async function postCreateMeal(req, res, next) {
  try {
    const menuDate = String(req.body.menuDate || '').trim();
    const mealType = String(req.body.mealType || '').trim();
    const soup = String(req.body.soup || '').trim();
    const mainDish = String(req.body.mainDish || '').trim();
    const sideDish = String(req.body.sideDish || '').trim();
    const dessertOrFruit = String(req.body.dessertOrFruit || '').trim();
    const calories = Number(req.body.calories) || 0;

    if (!menuDate || !mealType || !soup || !mainDish || !sideDish || !dessertOrFruit) {
      req.flash('danger', 'Lütfen yemek menüsünün tüm alanlarını doldurun.');
      return res.redirect('/yonetim/yemekler');
    }

    await MealMenu.create({
      MenuDate: menuDate,
      MealType: mealType,
      Soup: soup,
      MainDish: mainDish,
      SideDish: sideDish,
      DessertOrFruit: dessertOrFruit,
      Calories: calories,
    });

    req.flash('success', `${menuDate} (${mealType}) menüsü eklendi.`);
    return res.redirect('/yonetim/yemekler');
  } catch (err) {
    return next(err);
  }
}

async function postUpdateMeal(req, res, next) {
  try {
    const meal = await MealMenu.findByPk(req.params.id);
    if (!meal) {
      req.flash('danger', 'Güncellenecek yemek kaydı bulunamadı.');
      return res.redirect('/yonetim/yemekler');
    }

    await MealMenu.update(meal.Id, {
      MenuDate: String(req.body.menuDate || meal.MenuDate).trim(),
      MealType: String(req.body.mealType || meal.MealType).trim(),
      Soup: String(req.body.soup || meal.Soup).trim(),
      MainDish: String(req.body.mainDish || meal.MainDish).trim(),
      SideDish: String(req.body.sideDish || meal.SideDish).trim(),
      DessertOrFruit: String(req.body.dessertOrFruit || meal.DessertOrFruit).trim(),
      Calories: Number(req.body.calories) || 0,
    });

    req.flash('success', 'Yemek menüsü güncellendi.');
    return res.redirect('/yonetim/yemekler');
  } catch (err) {
    return next(err);
  }
}

async function postDeleteMeal(req, res, next) {
  try {
    const meal = await MealMenu.findByPk(req.params.id);
    if (!meal) {
      req.flash('danger', 'Yemek kaydı bulunamadı.');
      return res.redirect('/yonetim/yemekler');
    }
    await MealMenu.destroy(meal.Id);
    req.flash('success', 'Yemek menüsü kaydı silindi.');
    return res.redirect('/yonetim/yemekler');
  } catch (err) {
    return next(err);
  }
}

// ==================== GALERİ ====================
async function getGallery(req, res, next) {
  try {
    const albums = await GalleryAlbum.findAllWithPhotos();
    const editId = Number(req.query.duzenle) || null;
    const editAlbum = editId ? albums.find((a) => a.Id === editId) || null : null;

    res.render('admin/gallery', {
      title: 'Galeri Yönetimi | Yönetim Paneli',
      activeNav: 'admin',
      adminTab: 'gallery',
      albums,
      editAlbum,
    });
  } catch (err) {
    next(err);
  }
}

async function postCreateAlbum(req, res, next) {
  try {
    const title = String(req.body.title || '').trim();
    const description = String(req.body.description || '').trim();

    if (!title) {
      req.flash('danger', 'Albüm başlığı zorunludur.');
      return res.redirect('/yonetim/galeri');
    }

    const slug = await generateUniqueSlug(GalleryAlbum, title);
    await GalleryAlbum.create({
      Title: title,
      Slug: slug,
      Description: description,
    });

    req.flash('success', `"${title}" albümü oluşturuldu (/galeri/${slug}).`);
    return res.redirect('/yonetim/galeri');
  } catch (err) {
    return next(err);
  }
}

async function postUpdateAlbum(req, res, next) {
  try {
    const album = await GalleryAlbum.findByPk(req.params.id);
    if (!album) {
      req.flash('danger', 'Güncellenecek albüm bulunamadı.');
      return res.redirect('/yonetim/galeri');
    }

    const title = String(req.body.title || '').trim();
    const description = String(req.body.description || '').trim();

    if (!title) {
      req.flash('danger', 'Albüm başlığı boş bırakılamaz.');
      return res.redirect(`/yonetim/galeri?duzenle=${album.Id}`);
    }

    const newSlug =
      title !== album.Title ? await generateUniqueSlug(GalleryAlbum, title, album.Id) : album.Slug;

    await GalleryAlbum.update(album.Id, {
      Title: title,
      Slug: newSlug,
      Description: description,
    });

    req.flash('success', `"${title}" albümü güncellendi.`);
    return res.redirect(`/yonetim/galeri?duzenle=${album.Id}`);
  } catch (err) {
    return next(err);
  }
}

async function postDeleteAlbum(req, res, next) {
  try {
    const album = await GalleryAlbum.findByPkWithPhotos(req.params.id);
    if (!album) {
      req.flash('danger', 'Albüm bulunamadı.');
      return res.redirect('/yonetim/galeri');
    }

    for (const p of album.photos || []) {
      removeUploadedFileIfUserAsset(p.ImagePath);
    }
    await GalleryAlbum.destroy(album.Id);

    req.flash('success', 'Albüm ve içindeki fotoğraflar silindi.');
    return res.redirect('/yonetim/galeri');
  } catch (err) {
    return next(err);
  }
}

async function postUploadPhoto(req, res, next) {
  try {
    const albumId = Number(req.body.albumId);
    const title = String(req.body.title || '').trim();
    const returnAlbumId = Number(req.body.returnAlbumId) || null;
    const redirectTarget = returnAlbumId ? `/yonetim/galeri?duzenle=${returnAlbumId}` : '/yonetim/galeri';

    if (!albumId || !title || !req.file) {
      req.flash('danger', 'Lütfen albüm seçin, fotoğraf başlığı girin ve bir görsel dosyası yükleyin.');
      return res.redirect(redirectTarget);
    }

    const album = await GalleryAlbum.findByPk(albumId);
    if (!album) {
      req.flash('danger', 'Seçilen albüm bulunamadı.');
      return res.redirect(redirectTarget);
    }

    await GalleryPhoto.create({
      AlbumId: album.Id,
      Title: title,
      ImagePath: `/images/foto_galeri/${req.file.filename}`,
    });

    req.flash('success', `"${title}" fotoğrafı "${album.Title}" albümüne yüklendi.`);
    return res.redirect(redirectTarget);
  } catch (err) {
    return next(err);
  }
}

async function postUpdatePhoto(req, res, next) {
  try {
    const photo = await GalleryPhoto.findByPk(req.params.id);
    const returnAlbumId = Number(req.body.returnAlbumId) || (photo ? photo.AlbumId : null);
    const redirectTarget = returnAlbumId ? `/yonetim/galeri?duzenle=${returnAlbumId}` : '/yonetim/galeri';

    if (!photo) {
      req.flash('danger', 'Güncellenecek fotoğraf bulunamadı.');
      return res.redirect('/yonetim/galeri');
    }

    const albumId = Number(req.body.albumId) || photo.AlbumId;
    const title = String(req.body.title || '').trim();

    if (!title) {
      req.flash('danger', 'Fotoğraf başlığı boş bırakılamaz.');
      return res.redirect(redirectTarget);
    }

    const targetAlbum = await GalleryAlbum.findByPk(albumId);
    if (!targetAlbum) {
      req.flash('danger', 'Seçilen albüm bulunamadı.');
      return res.redirect(redirectTarget);
    }

    let imagePath = photo.ImagePath;
    if (req.file) {
      removeUploadedFileIfUserAsset(photo.ImagePath);
      imagePath = `/images/foto_galeri/${req.file.filename}`;
    }

    await GalleryPhoto.update(photo.Id, {
      AlbumId: targetAlbum.Id,
      Title: title,
      ImagePath: imagePath,
    });

    req.flash('success', `"${title}" fotoğrafı güncellendi.`);
    return res.redirect(redirectTarget);
  } catch (err) {
    return next(err);
  }
}

async function postDeletePhoto(req, res, next) {
  try {
    const photo = await GalleryPhoto.findByPk(req.params.id);
    const returnAlbumId = Number(req.body.returnAlbumId) || null;
    const redirectTarget = returnAlbumId ? `/yonetim/galeri?duzenle=${returnAlbumId}` : '/yonetim/galeri';

    if (!photo) {
      req.flash('danger', 'Fotoğraf bulunamadı.');
      return res.redirect(redirectTarget);
    }

    removeUploadedFileIfUserAsset(photo.ImagePath);
    await GalleryPhoto.destroy(photo.Id);
    req.flash('success', 'Fotoğraf galeriden kaldırıldı.');
    return res.redirect(redirectTarget);
  } catch (err) {
    return next(err);
  }
}

// ==================== SORU-CEVAP ====================
async function getQuestions(req, res, next) {
  try {
    const questions = await Question.findAllForAdmin();

    res.render('admin/qa', {
      title: 'Soru-Cevap Yönetimi | Yönetim Paneli',
      activeNav: 'admin',
      adminTab: 'qa',
      questions,
    });
  } catch (err) {
    next(err);
  }
}

async function postApproveQuestion(req, res, next) {
  try {
    const question = await Question.findByPk(req.params.id);
    if (!question) {
      req.flash('danger', 'Soru bulunamadı.');
      return res.redirect('/yonetim/sorular');
    }
    const nextApproved = !question.IsApproved;
    await Question.setApproved(question.Id, nextApproved);
    req.flash(
      'success',
      nextApproved ? 'Soru onaylandı ve yayına alındı.' : 'Soru yayından kaldırıldı.'
    );
    return res.redirect('/yonetim/sorular');
  } catch (err) {
    return next(err);
  }
}

async function postOfficialAnswer(req, res, next) {
  try {
    const question = await Question.findByPk(req.params.id);
    if (!question) {
      req.flash('danger', 'Soru bulunamadı.');
      return res.redirect('/yonetim/sorular');
    }

    const body = String(req.body.body || '').trim();
    if (body.length < 3) {
      req.flash('danger', 'Yanıt metni boş olamaz.');
      return res.redirect('/yonetim/sorular');
    }

    await Answer.create({
      QuestionId: question.Id,
      UserId: req.user.Id,
      Body: body,
      IsOfficial: true,
    });

    if (!question.IsApproved && req.user.RoleName === 'Admin') {
      await Question.setApproved(question.Id, true);
    }

    req.flash('success', 'Resmi yanıt eklendi.');
    return res.redirect('/yonetim/sorular');
  } catch (err) {
    return next(err);
  }
}

async function postDeleteQuestion(req, res, next) {
  try {
    const question = await Question.findByPk(req.params.id);
    if (!question) {
      req.flash('danger', 'Soru bulunamadı.');
      return res.redirect('/yonetim/sorular');
    }
    await Question.destroy(question.Id);
    req.flash('success', 'Soru ve ilişkili yanıtları silindi.');
    return res.redirect('/yonetim/sorular');
  } catch (err) {
    return next(err);
  }
}

// ==================== KULLANICILAR & ROLLER ====================
async function getUsers(req, res, next) {
  try {
    const [users, roles] = await Promise.all([
      User.findAllWithRoles(),
      Role.findAll(),
    ]);

    res.render('admin/users', {
      title: 'Kullanıcı ve Rol Yönetimi | Yönetim Paneli',
      activeNav: 'admin',
      adminTab: 'users',
      users,
      roles,
    });
  } catch (err) {
    next(err);
  }
}

async function postUpdateUserRole(req, res, next) {
  try {
    const targetUser = await User.findByPk(req.params.id);
    const roleId = Number(req.body.roleId);

    if (!targetUser) {
      req.flash('danger', 'Kullanıcı bulunamadı.');
      return res.redirect('/yonetim/kullanicilar');
    }

    const role = await Role.findByPk(roleId);
    if (!role) {
      req.flash('danger', 'Geçersiz rol seçimi.');
      return res.redirect('/yonetim/kullanicilar');
    }

    if (targetUser.Id === req.user.Id && role.RoleName !== 'Admin') {
      req.flash('warning', 'Güvenlik amacıyla kendi Admin yetkinizi kaldıramazsınız.');
      return res.redirect('/yonetim/kullanicilar');
    }

    await User.updateRole(targetUser.Id, role.Id);
    req.flash('success', `${targetUser.FullName} kullanıcısının rolü "${role.RoleName}" olarak güncellendi.`);
    return res.redirect('/yonetim/kullanicilar');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDashboard,
  getAnnouncements,
  postCreateAnnouncement,
  postUpdateAnnouncement,
  postDeleteAnnouncement,
  getMeals,
  postCreateMeal,
  postUpdateMeal,
  postDeleteMeal,
  getGallery,
  postCreateAlbum,
  postUpdateAlbum,
  postDeleteAlbum,
  postUploadPhoto,
  postUpdatePhoto,
  postDeletePhoto,
  getQuestions,
  postApproveQuestion,
  postOfficialAnswer,
  postDeleteQuestion,
  getUsers,
  postUpdateUserRole,
};
