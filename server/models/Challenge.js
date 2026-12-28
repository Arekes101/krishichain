const mongoose = require('mongoose');

/** A text that a wallet must sign to prove who owns it. Each one works once, for five minutes. */
const challengeSchema = new mongoose.Schema({
  walletAddress: { type: String, required: true },
  message: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, expires: 0 }
});

module.exports = mongoose.model('Challenge', challengeSchema);
