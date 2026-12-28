const { User } = require('../models');
const { demoLogin } = require('../config');
const { startSession } = require('../middleware/auth');
const { createChallenge, proveWallet } = require('../services/walletAuth');
const { HttpError, requireFields } = require('../utils/httpError');

// Phone numbers are only shown to their owner.
const PUBLIC_FIELDS = 'name role location trustScore walletAddress';

const ownProfile = (user) => ({
  id: user._id,
  name: user.name,
  phone: user.phone,
  role: user.role,
  walletAddress: user.walletAddress,
  location: user.location,
  trustScore: user.trustScore
});

/** POST /api/user/challenge: a text for the wallet to sign */
const challenge = async (req, res) => {
  res.json({ success: true, data: { message: await createChallenge(req.body?.walletAddress) } });
};

/** POST /api/user/register */
const registerUser = async (req, res) => {
  requireFields(req.body, 'name', 'phone', 'role', 'walletAddress', 'location');
  const { name, phone, role, location } = req.body;
  if (!/^\+?[0-9 -]{7,20}$/.test(phone)) throw new HttpError(400, 'Invalid phone number');

  const walletAddress = await proveWallet(req.body);
  if (await User.exists({ $or: [{ phone }, { walletAddress }] })) {
    throw new HttpError(409, 'A user with this phone number or wallet already exists');
  }
  const user = await User.create({ name, phone, role, walletAddress, location });
  startSession(res, user);
  res.status(201).json({ success: true, data: { user: ownProfile(user) } });
};

/** POST /api/user/login */
const loginUser = async (req, res) => {
  const { phone, walletAddress } = req.body ?? {};
  const byPhone = demoLogin && phone && !walletAddress;
  const user = await User.findOne(byPhone ? { phone: String(phone) } : { walletAddress: await proveWallet(req.body ?? {}) });
  if (!user) throw new HttpError(404, 'User not found. Register first.');

  startSession(res, user);
  res.json({ success: true, data: { user: ownProfile(user) } });
};

/** GET /api/user/me */
const getCurrentUser = (req, res) => res.json({ success: true, data: ownProfile(req.user) });

/** GET /api/user/all */
const getAllUsers = async (req, res) => {
  const all = await User.find().select(PUBLIC_FIELDS).sort({ role: 1, name: 1 });
  res.json({ success: true, data: { all } });
};

module.exports = { challenge, registerUser, loginUser, getCurrentUser, getAllUsers };
