const { Question, Answer } = require('../models');
const { generateUniqueSlug } = require('../utils/slugHelper');

async function getIndex(req, res, next) {
  try {
    const searchQuery = String(req.query.q || '').trim();
    const questions = await Question.findForForum({
      user: req.user,
      search: searchQuery,
    });

    res.render('qa/index', {
      title: 'Soru - Cevap Forumu | Yurt Portalı',
      activeNav: 'qa',
      questions,
      searchQuery,
    });
  } catch (err) {
    next(err);
  }
}

async function getDetail(req, res, next) {
  try {
    const question = await Question.findBySlugWithDetails(req.params.slug);

    if (!question) {
      return res.status(404).render('errors/404', {
        title: 'Soru Bulunamadı',
        activeNav: 'qa',
      });
    }

    const canViewUnapproved =
      req.user &&
      (req.user.Id === question.UserId || ['Admin', 'Personel'].includes(req.user.RoleName));

    if (!question.IsApproved && !canViewUnapproved) {
      req.flash('warning', 'Bu soru henüz yönetici onayı bekliyor.');
      return res.redirect('/soru-cevap');
    }

    return res.render('qa/detail', {
      title: `${question.Title} | Soru - Cevap`,
      activeNav: 'qa',
      question,
    });
  } catch (err) {
    return next(err);
  }
}

async function postQuestion(req, res, next) {
  try {
    const title = String(req.body.title || '').trim();
    const body = String(req.body.body || '').trim();

    if (title.length < 5 || body.length < 10) {
      req.flash('danger', 'Soru başlığı en az 5, açıklaması en az 10 karakter olmalıdır.');
      return res.redirect('/soru-cevap');
    }

    const slug = await generateUniqueSlug(Question, title);
    const autoApprove = ['Admin', 'Personel'].includes(req.user.RoleName);

    const created = await Question.create({
      UserId: req.user.Id,
      Title: title,
      Slug: slug,
      Body: body,
      IsApproved: autoApprove,
    });

    if (autoApprove) {
      req.flash('success', 'Sorunuz başarıyla yayınlandı.');
      return res.redirect(`/soru/${created.Slug}`);
    }

    req.flash('success', 'Sorunuz alındı! Yönetici onayının ardından tüm öğrencilere görünecektir.');
    return res.redirect(`/soru/${created.Slug}`);
  } catch (err) {
    return next(err);
  }
}

async function postAnswer(req, res, next) {
  try {
    const question = await Question.findBySlug(req.params.slug);
    if (!question) {
      req.flash('danger', 'Yanıtlamak istediğiniz soru bulunamadı.');
      return res.redirect('/soru-cevap');
    }

    const isOfficial = ['Admin', 'Personel'].includes(req.user.RoleName);
    if (!question.IsApproved && !isOfficial) {
      req.flash('warning', 'Onaylanmamış bir soruya yanıt yazılamaz.');
      return res.redirect('/soru-cevap');
    }

    const body = String(req.body.body || '').trim();
    if (body.length < 3) {
      req.flash('danger', 'Yanıtınız boş olamaz.');
      return res.redirect(`/soru/${question.Slug}`);
    }

    await Answer.create({
      QuestionId: question.Id,
      UserId: req.user.Id,
      Body: body,
      IsOfficial: isOfficial,
    });

    req.flash(
      'success',
      isOfficial ? 'Resmi yanıtınız soruya eklendi.' : 'Yanıtınız başarıyla eklendi.'
    );
    return res.redirect(`/soru/${question.Slug}`);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getIndex,
  getDetail,
  postQuestion,
  postAnswer,
};
