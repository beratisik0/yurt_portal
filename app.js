const path = require('path');
const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const session = require('express-session');
require('dotenv').config();

const flashMiddleware = require('./middlewares/flashMiddleware');
const { attachUser } = require('./middlewares/authMiddleware');
const {
  csrfSynchronisedProtection,
  attachCsrfToken,
} = require('./middlewares/csrfMiddleware');
const visitorMiddleware = require('./middlewares/visitorMiddleware');
const formatHelper = require('./utils/formatHelper');
const routes = require('./routes');

const app = express();

// Reverse proxy arkasında çalışılıyorsa .env içinde TRUST_PROXY=true ayarlanmalıdır.
// Varsayılan false tutulur; böylece sahte X-Forwarded-For başlıklarıyla IP manipülasyonu engellenir.
app.set('trust proxy', process.env.TRUST_PROXY === 'true' ? 1 : false);

// EJS & Layout ayarları
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layouts/main');

// Statik dosyalar
app.use(express.static(path.join(__dirname, 'public')));

// Form ve JSON gövde ayrıştırıcıları
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Oturum yönetimi (Socket.io ile paylaşılıyor)
const sessionMiddleware = session({
  name: 'yurt_portal_sid',
  secret: process.env.SESSION_SECRET || 'yurt-portal-gelistirme-gizli-anahtar',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 24 * 7, // 7 gün
  },
});

app.set('sessionMiddleware', sessionMiddleware);
app.use(sessionMiddleware);

// Flash mesajları ve kullanıcı bağlama
app.use(flashMiddleware);
app.use(attachUser);

// Görünümler için yardımcı fonksiyonlar ve canlı sayaç başlangıç değeri
app.use((req, res, next) => {
  res.locals.helpers = formatHelper;
  res.locals.currentPath = req.path;
  res.locals.activeNav = '';
  const getOnlineCount = app.get('getOnlineCount');
  const currentUserId = req.user ? req.user.Id : null;
  res.locals.onlineCount =
    typeof getOnlineCount === 'function' ? getOnlineCount(currentUserId) : 0;
  next();
});

// Ziyaretçi loglama (XML sitemap hariç)
app.use((req, res, next) => {
  if (req.path === '/sitemap.xml') {
    return next();
  }
  return visitorMiddleware(req, res, next);
});

// CSRF token üretimi ve tüm POST/PUT/DELETE isteklerinde zorunlu doğrulama
app.use(attachCsrfToken);
app.use(csrfSynchronisedProtection);

// Uygulama rotaları
app.use('/', routes);

// 404 Sayfa Bulunamadı
app.use((req, res) => {
  res.status(404).render('errors/404', {
    title: 'Sayfa Bulunamadı (404)',
    activeNav: '',
  });
});

// Genel Hata ve CSRF Hata Yakalayıcı
app.use((err, req, res, _next) => {
  if (err && err.code === 'EBADCSRFTOKEN') {
    return res.status(403).render('errors/403', {
      title: 'Güvenlik Doğrulaması Hatası (403)',
      activeNav: '',
      heading: 'CSRF Güvenlik Doğrulaması Başarısız',
      message: 'Form güvenlik belirteci (CSRF Token) geçersiz veya oturum süresi doldu. Lütfen sayfayı yenileyip tekrar deneyin.',
    });
  }

  console.error('Sunucu Hatası:', err);
  return res.status(err.status || 500).render('errors/500', {
    title: 'Sunucu Hatası (500)',
    activeNav: '',
    errorMessage:
      process.env.NODE_ENV === 'development'
        ? err.message
        : 'Beklenmeyen bir hata oluştu. Lütfen daha sonra tekrar deneyin.',
  });
});

module.exports = app;
