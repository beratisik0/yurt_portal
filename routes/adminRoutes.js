const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { requireRole } = require('../middlewares/authMiddleware');
const {
  uploadGalleryPhoto,
  uploadAnnouncementImage,
} = require('../middlewares/uploadMiddleware');

function handleUpload(multerSingle, redirectUrl) {
  return (req, res, next) => {
    multerSingle(req, res, (err) => {
      if (err) {
        req.flash('danger', err.message || 'Dosya yüklenirken bir hata oluştu.');
        return res.redirect(redirectUrl);
      }
      return next();
    });
  };
}

// Dashboard (Admin + Personel)
router.get('/yonetim', requireRole('Admin', 'Personel'), adminController.getDashboard);

// Duyuru Yönetimi (Ekleme/Güncelleme: Admin + Personel, Silme: Admin)
router.get('/yonetim/duyurular', requireRole('Admin', 'Personel'), adminController.getAnnouncements);
router.post(
  '/yonetim/duyurular',
  requireRole('Admin', 'Personel'),
  handleUpload(uploadAnnouncementImage.single('image'), '/yonetim/duyurular'),
  adminController.postCreateAnnouncement
);
router.post(
  '/yonetim/duyurular/:id/guncelle',
  requireRole('Admin', 'Personel'),
  handleUpload(uploadAnnouncementImage.single('image'), '/yonetim/duyurular'),
  adminController.postUpdateAnnouncement
);
router.post(
  '/yonetim/duyurular/:id/sil',
  requireRole('Admin'),
  adminController.postDeleteAnnouncement
);

// Yemek Programı Yönetimi (Ekleme/Güncelleme: Admin + Personel, Silme: Admin)
router.get('/yonetim/yemekler', requireRole('Admin', 'Personel'), adminController.getMeals);
router.post('/yonetim/yemekler', requireRole('Admin', 'Personel'), adminController.postCreateMeal);
router.post('/yonetim/yemekler/:id/guncelle', requireRole('Admin', 'Personel'), adminController.postUpdateMeal);
router.post('/yonetim/yemekler/:id/sil', requireRole('Admin'), adminController.postDeleteMeal);

// Galeri Yönetimi (Admin)
router.get('/yonetim/galeri', requireRole('Admin'), adminController.getGallery);
router.post('/yonetim/galeri/album', requireRole('Admin'), adminController.postCreateAlbum);
router.post('/yonetim/galeri/album/:id/guncelle', requireRole('Admin'), adminController.postUpdateAlbum);
router.post('/yonetim/galeri/album/:id/sil', requireRole('Admin'), adminController.postDeleteAlbum);
router.post(
  '/yonetim/galeri/foto',
  requireRole('Admin'),
  handleUpload(uploadGalleryPhoto.single('photo'), '/yonetim/galeri'),
  adminController.postUploadPhoto
);
router.post(
  '/yonetim/galeri/foto/:id/guncelle',
  requireRole('Admin'),
  handleUpload(uploadGalleryPhoto.single('photo'), '/yonetim/galeri'),
  adminController.postUpdatePhoto
);
router.post('/yonetim/galeri/foto/:id/sil', requireRole('Admin'), adminController.postDeletePhoto);

// Soru-Cevap Yönetimi (Resmi Yanıt: Admin + Personel, Onay & Silme: Admin)
router.get('/yonetim/sorular', requireRole('Admin', 'Personel'), adminController.getQuestions);
router.post('/yonetim/sorular/:id/yanitla', requireRole('Admin', 'Personel'), adminController.postOfficialAnswer);
router.post('/yonetim/sorular/:id/onayla', requireRole('Admin'), adminController.postApproveQuestion);
router.post('/yonetim/sorular/:id/sil', requireRole('Admin'), adminController.postDeleteQuestion);

// Kullanıcı ve Rol Yönetimi (Admin)
router.get('/yonetim/kullanicilar', requireRole('Admin'), adminController.getUsers);
router.post('/yonetim/kullanicilar/:id/rol', requireRole('Admin'), adminController.postUpdateUserRole);

module.exports = router;
