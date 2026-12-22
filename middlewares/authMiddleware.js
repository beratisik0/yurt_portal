const { User } = require('../models');

async function attachUser(req, res, next) {
  res.locals.currentUser = null;
  req.user = null;

  if (req.session && req.session.userId) {
    try {
      const user = await User.findByPk(req.session.userId);

      if (user && user.role) {
        const plainUser = {
          Id: user.Id,
          FullName: user.FullName,
          StudentNo: user.StudentNo,
          RoomNumber: user.RoomNumber,
          Email: user.Email,
          RoleId: user.RoleId,
          RoleName: user.role.RoleName,
          CreatedAt: user.CreatedAt,
        };
        req.user = plainUser;
        res.locals.currentUser = plainUser;
      } else {
        delete req.session.userId;
      }
    } catch (err) {
      return next(err);
    }
  }

  return next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    req.flash('warning', 'Bu işlemi gerçekleştirmek için lütfen giriş yapın.');
    const nextUrl = encodeURIComponent(req.originalUrl || '/');
    return res.redirect(`/giris?next=${nextUrl}`);
  }
  return next();
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      req.flash('warning', 'Yönetim alanına erişmek için giriş yapmalısınız.');
      return res.redirect(`/giris?next=${encodeURIComponent(req.originalUrl || '/')}`);
    }
    if (!allowedRoles.includes(req.user.RoleName)) {
      return res.status(403).render('errors/403', {
        title: 'Yetkisiz Erişim (403)',
        activeNav: '',
        heading: 'Bu Sayfa İçin Yetkiniz Yok',
        message: 'Bu işlemi gerçekleştirmek için yeterli rol yetkisine sahip değilsiniz.',
      });
    }
    return next();
  };
}

function redirectIfAuth(req, res, next) {
  if (req.user) {
    return res.redirect('/');
  }
  return next();
}

module.exports = {
  attachUser,
  requireAuth,
  requireRole,
  redirectIfAuth,
};
