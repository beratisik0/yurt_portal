const { sql, executeQuery } = require('../config/database');

function mapAnnouncement(row) {
  if (!row) return null;
  return {
    Id: row.Id,
    Title: row.Title,
    Slug: row.Slug,
    Category: row.Category,
    Content: row.Content,
    EventDate: row.EventDate,
    ImageUrl: row.ImageUrl,
    AuthorId: row.AuthorId,
    CreatedAt: row.CreatedAt,
    author: row.AuthorFullName
      ? { FullName: row.AuthorFullName, RoomNumber: row.AuthorRoomNumber || null }
      : null,
  };
}

const Announcement = {
  tableName: 'Announcements',

  async findAll({ category = '', search = '', limit = null, orderBy = 'CreatedAt DESC' } = {}) {
    const conditions = [];
    const params = {};

    if (category) {
      conditions.push('a.Category = @category');
      params.category = { type: sql.NVarChar(40), value: category };
    }
    if (search) {
      conditions.push('(a.Title LIKE @search OR a.Content LIKE @search)');
      params.search = { type: sql.NVarChar(250), value: `%${search}%` };
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const topSql = limit ? `TOP (${Number(limit)})` : '';
    const orderSql =
      orderBy === 'EventDate ASC'
        ? 'ORDER BY CASE WHEN a.EventDate IS NULL THEN 1 ELSE 0 END, a.EventDate ASC, a.CreatedAt DESC'
        : 'ORDER BY a.CreatedAt DESC';

    const res = await executeQuery(
      `SELECT ${topSql} a.Id, a.Title, a.Slug, a.Category, a.Content, a.EventDate, a.ImageUrl, a.AuthorId, a.CreatedAt,
              u.FullName AS AuthorFullName, u.RoomNumber AS AuthorRoomNumber
       FROM dbo.Announcements a
       LEFT JOIN dbo.Users u ON u.Id = a.AuthorId
       ${whereSql}
       ${orderSql}`,
      params
    );
    return res.recordset.map(mapAnnouncement);
  },

  async findBySlug(slug) {
    const res = await executeQuery(
      `SELECT a.Id, a.Title, a.Slug, a.Category, a.Content, a.EventDate, a.ImageUrl, a.AuthorId, a.CreatedAt,
              u.FullName AS AuthorFullName, u.RoomNumber AS AuthorRoomNumber
       FROM dbo.Announcements a
       LEFT JOIN dbo.Users u ON u.Id = a.AuthorId
       WHERE a.Slug = @slug`,
      { slug: { type: sql.NVarChar(230), value: slug } }
    );
    return mapAnnouncement(res.recordset[0]);
  },

  async findByPk(id) {
    const res = await executeQuery(
      `SELECT Id, Title, Slug, Category, Content, EventDate, ImageUrl, AuthorId, CreatedAt
       FROM dbo.Announcements WHERE Id = @id`,
      { id: { type: sql.Int, value: Number(id) } }
    );
    return res.recordset[0] || null;
  },

  async findRelated(excludeId, category, limit = 3) {
    const res = await executeQuery(
      `SELECT TOP (${Number(limit)}) Id, Title, Slug, Category, CreatedAt
       FROM dbo.Announcements
       WHERE Id <> @excludeId AND Category = @category
       ORDER BY CreatedAt DESC`,
      {
        excludeId: { type: sql.Int, value: Number(excludeId) },
        category: { type: sql.NVarChar(40), value: category },
      }
    );
    return res.recordset;
  },

  async findAllForSitemap() {
    const res = await executeQuery(
      'SELECT Title, Slug, Category, CreatedAt FROM dbo.Announcements ORDER BY CreatedAt DESC'
    );
    return res.recordset;
  },

  async create({ Title, Slug, Category, Content, EventDate = null, ImageUrl = null, AuthorId }) {
    const res = await executeQuery(
      `INSERT INTO dbo.Announcements (Title, Slug, Category, Content, EventDate, ImageUrl, AuthorId, CreatedAt)
       OUTPUT INSERTED.*
       VALUES (@Title, @Slug, @Category, @Content, @EventDate, @ImageUrl, @AuthorId, GETDATE())`,
      {
        Title: { type: sql.NVarChar(200), value: Title },
        Slug: { type: sql.NVarChar(230), value: Slug },
        Category: { type: sql.NVarChar(40), value: Category },
        Content: { type: sql.NVarChar(sql.MAX), value: Content },
        EventDate: { type: sql.DateTime2, value: EventDate || null },
        ImageUrl: { type: sql.NVarChar(255), value: ImageUrl || null },
        AuthorId: { type: sql.Int, value: Number(AuthorId) },
      }
    );
    return res.recordset[0];
  },

  async update(id, { Title, Slug, Category, Content, EventDate = null, ImageUrl = null }) {
    await executeQuery(
      `UPDATE dbo.Announcements
       SET Title = @Title, Slug = @Slug, Category = @Category, Content = @Content, EventDate = @EventDate, ImageUrl = @ImageUrl
       WHERE Id = @id`,
      {
        id: { type: sql.Int, value: Number(id) },
        Title: { type: sql.NVarChar(200), value: Title },
        Slug: { type: sql.NVarChar(230), value: Slug },
        Category: { type: sql.NVarChar(40), value: Category },
        Content: { type: sql.NVarChar(sql.MAX), value: Content },
        EventDate: { type: sql.DateTime2, value: EventDate || null },
        ImageUrl: { type: sql.NVarChar(255), value: ImageUrl || null },
      }
    );
  },

  async destroy(id) {
    await executeQuery('DELETE FROM dbo.Announcements WHERE Id = @id', {
      id: { type: sql.Int, value: Number(id) },
    });
  },

  async count() {
    const res = await executeQuery('SELECT COUNT(*) AS cnt FROM dbo.Announcements');
    return res.recordset[0].cnt;
  },
};

module.exports = Announcement;
