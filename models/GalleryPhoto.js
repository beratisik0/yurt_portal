const { sql, executeQuery } = require('../config/database');

const GalleryPhoto = {
  async findByPk(id) {
    const res = await executeQuery(
      'SELECT Id, AlbumId, Title, ImagePath, UploadedAt FROM dbo.GalleryPhotos WHERE Id = @id',
      { id: { type: sql.Int, value: Number(id) } }
    );
    return res.recordset[0] || null;
  },

  async create({ AlbumId, Title, ImagePath }) {
    const res = await executeQuery(
      `INSERT INTO dbo.GalleryPhotos (AlbumId, Title, ImagePath, UploadedAt)
       OUTPUT INSERTED.*
       VALUES (@AlbumId, @Title, @ImagePath, GETDATE())`,
      {
        AlbumId: { type: sql.Int, value: Number(AlbumId) },
        Title: { type: sql.NVarChar(180), value: Title },
        ImagePath: { type: sql.NVarChar(255), value: ImagePath },
      }
    );
    return res.recordset[0];
  },

  async update(id, { AlbumId, Title, ImagePath }) {
    await executeQuery(
      `UPDATE dbo.GalleryPhotos
       SET AlbumId = @AlbumId, Title = @Title, ImagePath = @ImagePath
       WHERE Id = @id`,
      {
        id: { type: sql.Int, value: Number(id) },
        AlbumId: { type: sql.Int, value: Number(AlbumId) },
        Title: { type: sql.NVarChar(180), value: Title },
        ImagePath: { type: sql.NVarChar(255), value: ImagePath },
      }
    );
  },

  async destroy(id) {
    await executeQuery('DELETE FROM dbo.GalleryPhotos WHERE Id = @id', {
      id: { type: sql.Int, value: Number(id) },
    });
  },

  async count() {
    const res = await executeQuery('SELECT COUNT(*) AS cnt FROM dbo.GalleryPhotos');
    return res.recordset[0].cnt;
  },
};

module.exports = GalleryPhoto;
