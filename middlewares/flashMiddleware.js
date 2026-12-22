function flashMiddleware(req, res, next) {
  req.flash = (type, message) => {
    if (!req.session) return;
    if (!req.session.flashMessages) {
      req.session.flashMessages = [];
    }
    req.session.flashMessages.push({ type, message });
  };

  res.locals.flashMessages = [];
  if (req.session && Array.isArray(req.session.flashMessages) && req.session.flashMessages.length > 0) {
    res.locals.flashMessages = [...req.session.flashMessages];
    req.session.flashMessages = [];
  }

  next();
}

module.exports = flashMiddleware;
