function requireCompanyAuth(req, res, next) {
  if (req.session && req.session.admin) {
    return next();
  }
  return res.redirect('/company/login?msg=Please+login+to+continue');
}

module.exports = { requireCompanyAuth };
