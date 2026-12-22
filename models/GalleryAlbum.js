const { sql, executeQuery } = require('../config/database');

async function attachPhotosToAlbums(albums) {
  if (!albums || albums.length === 0) return [];
  const photosRes = await executeQuery(
    'SELECT Id, AlbumId, Title, ImagePath, UploadedAt FROM dbo.GalleryPhotos ORDER BY UploadedAt DESC'
  );
  const byAlbum = new Map();
  for (const p of photosRes.recordset) {
    if (!byAlbum.has(p.AlbumId)) byAlbum.set(p.AlbumId, []);
    byAlbum.get(p.AlbumId).push(p);
  }
  return albums.map((a) => ({
    ...a,
    photos: byAlbum.get(a.Id) || [],
  }));
}

const GalleryAlbum = {
  tableName: 'GalleryAlbums',

  async findAllWithPhotos({ limit = null } = {}) {
    const topSql = limit ? `TOP (${Number(limit)})` : '';
    const res = await executeQuery(
      `SELECT ${topSql} Id, Title, Slug, Description, CreatedAt
       FROM dbo.GalleryAlbums
       ORDER BY CreatedAt DESC`
    );
    return attachPhotosToAlbums(res.recordset);
  },

  async findBySlugWithPhotos(slug) {
    const res = await executeQuery(
      'SELECT Id, Title, Slug, Description, CreatedAt FROM dbo.GalleryAlbums WHERE Slug = @slug',
      { slug: { type: sql.NVarChar(210), value: slug } }
    );
    const album = res.recordset[0];
    if (!album) return null;

    const photosRes = await executeQuery(
      'SELECT Id, AlbumId, Title, ImagePath, UploadedAt FROM dbo.GalleryPhotos WHERE AlbumId = @albumId ORDER BY UploadedAt DESC',
      { albumId: { type: sql.Int, value: album.Id } }
    );
    return { ...album, photos: photosRes.recordset };
  },

  async findByPk(id) {
    const res = await executeQuery(
      'SELECT Id, Title, Slug, Description, CreatedAt FROM dbo.GalleryAlbums WHERE Id = @id',
      { id: { type: sql.Int, value: Number(id) } }
    );
    return res.recordset[0] || null;
  },

  async findByPkWithPhotos(id) {
    const album = await this.findByPk(id);
    if (!album) return null;
    const photosRes = await executeQuery(
      'SELECT Id, AlbumId, Title, ImagePath, UploadedAt FROM dbo.GalleryPhotos WHERE AlbumId = @albumId',
      { albumId: { type: sql.Int, value: album.Id } }
    );
    return { ...album, photos: photosRes.recordset };
  },

  async findAllForSitemap() {
    const res = await executeQuery(
      'SELECT Title, Slug, CreatedAt FROM dbo.GalleryAlbums ORDER BY CreatedAt DESC'
    );
    return res.recordset;
  },

  async create({ Title, Slug, Description = null }) {
    const res = await executeQuery(
      `INSERT INTO dbo.GalleryAlbums (Title, Slug, Description, CreatedAt)
       OUTPUT INSERTED.*
       VALUES (@Title, @Slug, @Description, GETDATE())`,
      {
        Title: { type: sql.NVarChar(180), value: Title },
        Slug: { type: sql.NVarChar(210), value: Slug },
        Description: { type: sql.NVarChar(sql.MAX), value: Description || null },
      }
    );
    return res.recordset[0];
  },

  async update(id, { Title, Slug, Description = null }) {
    await executeQuery(
      `UPDATE dbo.GalleryAlbums
       SET Title = @Title, Slug = @Slug, Description = @Description
       WHERE Id = @id`,
      {
        id: { type: sql.Int, value: Number(id) },
        Title: { type: sql.NVarChar(180), value: Title },
        Slug: { type: sql.NVarChar(210), value: Slug },
        Description: { type: sql.NVarChar(sql.MAX), value: Description || null },
      }
    );
  },

  async destroy(id) {
    await executeQuery('DELETE FROM dbo.GalleryAlbums WHERE Id = @id', {
      id: { type: sql.Int, value: Number(id) },
    });
  },

  async count() {
    const res = await executeQuery('SELECT COUNT(*) AS cnt FROM dbo.GalleryAlbums');
    return res.recordset[0].cnt;
  },
};

module.exports = GalleryAlbum;
