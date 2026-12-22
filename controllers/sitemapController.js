const { Announcement, GalleryAlbum, Question } = require('../models');

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function getHtmlSitemap(req, res, next) {
  try {
    const [announcements, albums, questions] = await Promise.all([
      Announcement.findAllForSitemap(),
      GalleryAlbum.findAllForSitemap(),
      Question.findAllApprovedForSitemap(),
    ]);

    res.render('home/sitemap', {
      title: 'Site Haritası | Yurt Portalı',
      activeNav: 'sitemap',
      announcements,
      albums,
      questions,
    });
  } catch (err) {
    next(err);
  }
}

async function getXmlSitemap(req, res, next) {
  try {
    const baseUrl =
      process.env.SITE_URL || `${req.protocol}://${req.get('host')}`;

    const [announcements, albums, questions] = await Promise.all([
      Announcement.findAllForSitemap(),
      GalleryAlbum.findAllForSitemap(),
      Question.findAllApprovedForSitemap(),
    ]);

    const urls = [
      { loc: '/', changefreq: 'daily', priority: '1.0' },
      { loc: '/duyurular', changefreq: 'daily', priority: '0.9' },
      { loc: '/yemek-programi', changefreq: 'daily', priority: '0.9' },
      { loc: '/galeri', changefreq: 'weekly', priority: '0.8' },
      { loc: '/soru-cevap', changefreq: 'daily', priority: '0.8' },
      { loc: '/site-haritasi', changefreq: 'weekly', priority: '0.5' },
    ];

    for (const a of announcements) {
      urls.push({
        loc: `/duyuru/${a.Slug}`,
        lastmod: new Date(a.CreatedAt).toISOString().split('T')[0],
        changefreq: 'weekly',
        priority: '0.7',
      });
    }

    for (const al of albums) {
      urls.push({
        loc: `/galeri/${al.Slug}`,
        lastmod: new Date(al.CreatedAt).toISOString().split('T')[0],
        changefreq: 'monthly',
        priority: '0.7',
      });
    }

    for (const q of questions) {
      urls.push({
        loc: `/soru/${q.Slug}`,
        lastmod: new Date(q.CreatedAt).toISOString().split('T')[0],
        changefreq: 'weekly',
        priority: '0.6',
      });
    }

    const xmlItems = urls
      .map((u) => {
        const lastmodTag = u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : '';
        return `  <url>
    <loc>${escapeXml(baseUrl + u.loc)}</loc>${lastmodTag}
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`;
      })
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xmlItems}
</urlset>`;

    res.header('Content-Type', 'application/xml; charset=utf-8');
    return res.send(xml);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getHtmlSitemap,
  getXmlSitemap,
};
