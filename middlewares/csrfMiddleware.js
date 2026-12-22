const { csrfSync } = require('csrf-sync');

const {
  csrfSynchronisedProtection,
  generateToken,
} = csrfSync({
  ignoredMethods: ['GET', 'HEAD', 'OPTIONS'],
  getTokenFromRequest: (req) => {
    if (req.body && req.body._csrf) return req.body._csrf;
    if (req.headers && req.headers['x-csrf-token']) return req.headers['x-csrf-token'];
    if (req.query && req.query._csrf) return req.query._csrf;
    return undefined;
  },
  getTokenFromState: (req) => req.session && req.session.csrfToken,
  storeTokenInState: (req, token) => {
    if (req.session) {
      req.session.csrfToken = token;
    }
  },
});

function attachCsrfToken(req, res, next) {
  res.locals.csrfToken = generateToken(req);
  next();
}

module.exports = {
  csrfSynchronisedProtection,
  generateToken,
  attachCsrfToken,
};
