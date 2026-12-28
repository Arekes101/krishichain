const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { isProduction } = require('../config');
const { HttpError } = require('../utils/httpError');

const DAY = 24 * 60 * 60 * 1000;

// In production the web app and the API are on different sites, which needs SameSite=None.
const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? 'none' : 'lax',
  partitioned: isProduction
};

const startSession = (res, user) => {
  const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '24h' });
  res.cookie('token', token, { ...cookieOptions, maxAge: DAY });
};

const endSession = (res) => res.clearCookie('token', cookieOptions);

/** Puts the signed-in user in req.user. */
const authenticate = async (req, res, next) => {
  let userId;
  try {
    ({ userId } = jwt.verify(req.cookies.token, process.env.JWT_SECRET));
  } catch {
    throw new HttpError(401, 'Sign in first');
  }
  req.user = await User.findById(userId);
  if (!req.user) throw new HttpError(401, 'Sign in first');
  next();
};

const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) throw new HttpError(403, `Only a ${roles.join(' or ')} can do this`);
  next();
};

/** Allows a request only when the ID in the path is that of the signed-in user. */
const ownId = (param) => (req, res, next) => {
  if (req.params[param] !== req.user.id) throw new HttpError(403, 'You can only see your own data');
  next();
};

module.exports = { authenticate, authorize, ownId, startSession, endSession };
