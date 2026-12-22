const { VisitorLog } = require('../models');

async function visitorMiddleware(req, res, next) {
  res.locals.totalVisitors = 0;
  res.locals.todayVisitors = 0;

  try {
    const secPurpose = String(req.headers['sec-purpose'] || '').toLowerCase();
    const isPrefetch =
      req.headers.purpose === 'prefetch' || secPurpose.includes('prefetch');

    if (
      req.method === 'GET' &&
      !isPrefetch &&
      req.path !== '/sitemap.xml' &&
      req.path !== '/favicon.ico' &&
      req.path !== '/robots.txt'
    ) {
      // Doğrudan req.ip / socket adresi kullanılır; istemci tarafından sahte X-Forwarded-For
      // başlığı gönderilerek sayaç manipülasyonu yapılması engellenir.
      const rawIp = req.ip || req.socket?.remoteAddress || '127.0.0.1';
      const normalizedIp = VisitorLog.normalizeIp(rawIp);

      if (!req.session || req.session.visitorLoggedIp !== normalizedIp) {
        await VisitorLog.logIfNew(req.sessionID || `ip-${normalizedIp}`, normalizedIp);
        if (req.session) {
          req.session.visitorLoggedIp = normalizedIp;
        }
      }
    }

    const stats = await VisitorLog.getStats();
    res.locals.totalVisitors = stats.totalVisitors;
    res.locals.todayVisitors = stats.todayVisitors;
  } catch (err) {
    console.error('VisitorLog hatası:', err.message);
  }

  return next();
}

module.exports = visitorMiddleware;
