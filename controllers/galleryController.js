const { GalleryAlbum } = require('../models');

async function getIndex(req, res, next) {
  try {
    const albums = await GalleryAlbum.findAllWithPhotos();

    res.render('gallery/index', {
      title: 'Resim Galerisi | Yurt Portalı',
      activeNav: 'gallery',
      albums,
    });
  } catch (err) {
    next(err);
  }
}

async function getDetail(req, res, next) {
  try {
    const album = await GalleryAlbum.findBySlugWithPhotos(req.params.slug);

    if (!album) {
      return res.status(404).render('errors/404', {
        title: 'Albüm Bulunamadı',
        activeNav: 'gallery',
      });
    }

    return res.render('gallery/detail', {
      title: `${album.Title} | Resim Galerisi`,
      activeNav: 'gallery',
      album,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getIndex,
  getDetail,
};
