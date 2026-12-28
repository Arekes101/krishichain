const crypto = require('crypto');
const { getAddress, isAddress, verifyMessage } = require('ethers');
const { Challenge } = require('../models');
const { demoLogin } = require('../config');
const { HttpError } = require('../utils/httpError');

const FIVE_MINUTES = 5 * 60 * 1000;

const walletOf = (value) => {
  if (typeof value !== 'string' || !isAddress(value.toLowerCase())) throw new HttpError(400, 'Invalid wallet address');
  return value.toLowerCase();
};

const createChallenge = async (address) => {
  const walletAddress = walletOf(address);
  const message = [
    'Sign in to KrishiChain',
    '',
    'This is free and does not send a transaction.',
    `Wallet: ${getAddress(walletAddress)}`,
    `Code: ${crypto.randomBytes(16).toString('hex')}`
  ].join('\n');
  await Challenge.create({ walletAddress, message, expiresAt: new Date(Date.now() + FIVE_MINUTES) });
  return message;
};

/** Checks that the caller controls the wallet. Returns its address. */
const proveWallet = async ({ walletAddress: address, message, signature }) => {
  const walletAddress = walletOf(address);
  if (demoLogin && !signature) return walletAddress;

  const challenge = await Challenge.findOneAndDelete({
    walletAddress,
    message: String(message),
    expiresAt: { $gt: new Date() }
  });
  let signer;
  try {
    signer = challenge && verifyMessage(challenge.message, signature).toLowerCase();
  } catch {
    // Not a signature at all
  }
  if (signer !== walletAddress) throw new HttpError(401, 'The signature does not match this wallet. Try again.');
  return walletAddress;
};

module.exports = { createChallenge, proveWallet };
