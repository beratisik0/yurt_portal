const bcrypt = require('bcryptjs');
const { User, Role, Question } = require('../models');

function getSafeRedirectUrl(nextUrl) {
  if (typeof nextUrl === 'string' && nextUrl.startsWith('/') && !nextUrl.startsWith('//')) {
    return nextUrl;
  }
  return '/';
}

function getLogin(req, res) {
  res.render('auth/login', {
    title: 'Giriş Yap | Yurt Portalı',
    activeNav: 'login',
    nextUrl: getSafeRedirectUrl(req.query.next),
  });
}

async function postLogin(req, res, next) {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const nextUrl = getSafeRedirectUrl(req.body.next);

    if (!email || !password) {
      req.flash('danger', 'Lütfen e-posta adresinizi ve şifrenizi girin.');
      return res.redirect(`/giris?next=${encodeURIComponent(nextUrl)}`);
    }

    const user = await User.findByEmail(email);

    if (!user) {
      req.flash('danger', 'E-posta adresi veya şifre hatalı.');
      return res.redirect(`/giris?next=${encodeURIComponent(nextUrl)}`);
    }

    const isMatch = await bcrypt.compare(password, user.PasswordHash);
    if (!isMatch) {
      req.flash('danger', 'E-posta adresi veya şifre hatalı.');
      return res.redirect(`/giris?next=${encodeURIComponent(nextUrl)}`);
    }

    req.session.userId = user.Id;
    req.flash('success', `Hoş geldiniz, ${user.FullName}!`);

    const targetUrl =
      (user.role?.RoleName === 'Admin' || user.role?.RoleName === 'Personel') && nextUrl === '/'
        ? '/yonetim'
        : nextUrl;

    return req.session.save(() => res.redirect(targetUrl));
  } catch (err) {
    return next(err);
  }
}

function getRegister(req, res) {
  res.render('auth/register', {
    title: 'Kayıt Ol | Yurt Portalı',
    activeNav: 'register',
  });
}

async function postRegister(req, res, next) {
  try {
    const fullName = String(req.body.fullName || '').trim();
    const studentNo = String(req.body.studentNo || '').trim();
    const roomNumber = String(req.body.roomNumber || '').trim().toUpperCase();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const passwordConfirm = String(req.body.passwordConfirm || '');

    if (!fullName || !studentNo || !roomNumber || !email || !password) {
      req.flash('danger', 'Lütfen tüm zorunlu alanları doldurun.');
      return res.redirect('/kayit');
    }

    if (password.length < 6) {
      req.flash('danger', 'Şifreniz en az 6 karakter olmalıdır.');
      return res.redirect('/kayit');
    }

    if (password !== passwordConfirm) {
      req.flash('danger', 'Girdiğiniz şifreler eşleşmiyor.');
      return res.redirect('/kayit');
    }

    const existingEmail = await User.findByEmail(email);
    if (existingEmail) {
      req.flash('danger', 'Bu e-posta adresi zaten kayıtlı.');
      return res.redirect('/kayit');
    }

    const existingStudent = await User.findByStudentNo(studentNo);
    if (existingStudent) {
      req.flash('danger', 'Bu öğrenci numarası ile daha önce kayıt olunmuş.');
      return res.redirect('/kayit');
    }

    const studentRole = await Role.findOrCreateByName('Ogrenci');
    const passwordHash = await bcrypt.hash(password, 10);

    const createdUser = await User.create({
      FullName: fullName,
      StudentNo: studentNo,
      RoomNumber: roomNumber,
      Email: email,
      PasswordHash: passwordHash,
      RoleId: studentRole.Id,
    });

    req.session.userId = createdUser.Id;
    req.flash('success', 'Öğrenci kaydınız tamamlandı ve oturumunuz açıldı!');
    return req.session.save(() => res.redirect('/'));
  } catch (err) {
    return next(err);
  }
}

function postLogout(req, res) {
  const loggedOutUserId = req.user ? req.user.Id : req.session?.userId;
  delete req.session.userId;

  const onUserLogout = req.app.get('onUserLogout');
  if (typeof onUserLogout === 'function' && loggedOutUserId) {
    onUserLogout(loggedOutUserId);
  }

  req.flash('info', 'Güvenli bir şekilde çıkış yaptınız.');
  return req.session.save(() => res.redirect('/'));
}

async function getProfile(req, res, next) {
  try {
    const myQuestions = await Question.findByUserId(req.user.Id);

    res.render('auth/profile', {
      title: 'Profilim | Yurt Portalı',
      activeNav: 'profile',
      myQuestions,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getLogin,
  postLogin,
  getRegister,
  postRegister,
  postLogout,
  getProfile,
};
