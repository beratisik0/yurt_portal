const slugify = require('slugify');
const { sql, executeQuery } = require('../config/database');

slugify.extend({ '&': 've' });

const ALLOWED_TABLES = new Set(['Announcements', 'GalleryAlbums', 'Questions']);

/**
 * Türkçe karakter uyumlu SEO dostu benzersiz slug üretir.
 * @param {{ tableName?: string } | string} ModelOrTable
 * @param {string} title
 * @param {number|null} excludeId
 * @returns {Promise<string>}
 */
async function generateUniqueSlug(ModelOrTable, title, excludeId = null) {
  const tableName = typeof ModelOrTable === 'string' ? ModelOrTable : ModelOrTable.tableName;
  if (!ALLOWED_TABLES.has(tableName)) {
    throw new Error(`Geçersiz slug tablosu: ${tableName}`);
  }

  let baseSlug = slugify(String(title || ''), {
    lower: true,
    strict: true,
    locale: 'tr',
    trim: true,
  });

  if (!baseSlug) {
    baseSlug = `kayit-${Date.now()}`;
  }

  let candidate = baseSlug;
  let counter = 2;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const sqlText = excludeId
      ? `SELECT TOP 1 Id FROM dbo.${tableName} WHERE Slug = @slug AND Id <> @excludeId`
      : `SELECT TOP 1 Id FROM dbo.${tableName} WHERE Slug = @slug`;

    const params = excludeId
      ? {
          slug: { type: sql.NVarChar(230), value: candidate },
          excludeId: { type: sql.Int, value: Number(excludeId) },
        }
      : { slug: { type: sql.NVarChar(230), value: candidate } };

    const res = await executeQuery(sqlText, params);
    if (res.recordset.length === 0) {
      return candidate;
    }

    candidate = `${baseSlug}-${counter}`;
    counter += 1;
  }
}

module.exports = {
  generateUniqueSlug,
};
