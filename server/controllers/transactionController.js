const crypto = require('crypto');
const { Batch, Transaction, User } = require('../models');
const blockchain = require('../services/blockchainService');
const { getCoordinates } = require('../utils/geocode');
const { HttpError, requireFields, requirePositive } = require('../utils/httpError');

/** POST /api/transaction/request: the signed-in trader or retailer asks to buy a batch */
const createTransactionRequest = async (req, res) => {
  requireFields(req.body, 'batchId', 'price', 'quantity', 'location');
  const { location, coordinates, transportType, storageCondition, qualityGrade, buyerMessage } = req.body;
  const buyer = req.user;

  const batch = await Batch.findOne({ batchId: String(req.body.batchId) });
  if (!batch) throw new HttpError(404, 'Batch not found');
  if (batch.status !== 'active') throw new HttpError(409, 'This batch is not for sale');
  if (batch.currentOwner.equals(buyer._id)) throw new HttpError(400, 'You already own this batch');

  const quantity = requirePositive(req.body.quantity, 'quantity');
  if (quantity > batch.quantity) throw new HttpError(400, `This batch holds only ${batch.quantity} kg`);
  if (await Transaction.exists({ batchId: batch.batchId, buyerId: buyer._id, status: 'pending' })) {
    throw new HttpError(409, 'You already asked to buy this batch');
  }

  const seller = await User.findById(batch.currentOwner);
  const transaction = await Transaction.create({
    txId: `TXN${Date.now()}${crypto.randomInt(1000, 10000)}`,
    batchId: batch.batchId,
    sellerId: seller._id,
    sellerWallet: seller.walletAddress,
    buyerId: buyer._id,
    buyerWallet: buyer.walletAddress,
    price: requirePositive(req.body.price, 'price'),
    quantity,
    location,
    coordinates: getCoordinates(location, coordinates),
    transportType,
    storageCondition,
    qualityGrade,
    buyerMessage
  });
  res.status(201).json({ success: true, data: { transaction } });
};

/** Open requests, each with the batch it is about. */
const openRequests = async (filter) => {
  const requests = await Transaction.find({ ...filter, status: 'pending' })
    .populate('buyerId sellerId', 'name role location')
    .sort({ timestamp: -1 })
    .lean();
  const batches = await Batch.find({ batchId: { $in: requests.map((request) => request.batchId) } })
    .select('batchId cropType quantity farmLocation')
    .lean();
  return requests.map((request) => ({ ...request, batch: batches.find((batch) => batch.batchId === request.batchId) }));
};

/** GET /api/transaction/requests/seller/:sellerId */
const getSellerRequests = async (req, res) => {
  res.json({ success: true, data: await openRequests({ sellerId: req.user._id }) });
};

/** GET /api/transaction/requests/buyer/:buyerId */
const getBuyerRequests = async (req, res) => {
  res.json({ success: true, data: await openRequests({ buyerId: req.user._id }) });
};

/** POST /api/transaction/respond: the seller accepts or declines a request */
const respondToRequest = async (req, res) => {
  requireFields(req.body, 'transactionId', 'action');
  const { transactionId, action, sellerMessage } = req.body;
  if (!['accept', 'reject'].includes(action)) throw new HttpError(400, 'action must be "accept" or "reject"');

  const request = await Transaction.findById(String(transactionId));
  if (!request) throw new HttpError(404, 'Request not found');
  if (!request.sellerId.equals(req.user._id)) throw new HttpError(403, 'Only the seller can answer this request');

  /** Answers the request, unless it was answered in the meantime. */
  const answer = async (status, message) => {
    const updated = await Transaction.findOneAndUpdate(
      { _id: request._id, status: 'pending' },
      { status, sellerMessage: message, acceptedAt: new Date() },
      { returnDocument: 'after' }
    );
    if (!updated) throw new HttpError(409, 'This request was already answered');
    return updated;
  };

  if (action === 'reject') {
    const transaction = await answer('rejected', sellerMessage || 'Declined by the seller');
    return res.json({ success: true, data: { transaction } });
  }

  let transaction = await answer('accepted', sellerMessage || 'Accepted by the seller');

  // Checking the owner in the same step stops two accepted requests from both getting the batch.
  const batch = await Batch.findOneAndUpdate(
    { batchId: request.batchId, currentOwner: request.sellerId, status: 'active' },
    { currentOwner: request.buyerId, currentOwnerWallet: request.buyerWallet },
    { returnDocument: 'after' }
  );
  if (!batch) {
    await Transaction.updateOne({ _id: request._id }, { status: 'rejected', sellerMessage: 'The batch was already sold' });
    throw new HttpError(409, 'You no longer own this batch');
  }
  await Transaction.updateMany(
    { batchId: request.batchId, sellerId: request.sellerId, status: 'pending' },
    { status: 'rejected', sellerMessage: 'The batch was sold to someone else', acceptedAt: new Date() }
  );

  try {
    const { txHash, blockNumber } = await blockchain.transferOwnership(transaction);
    transaction = await Transaction.findByIdAndUpdate(
      request._id,
      { txHash, blockNumber: String(blockNumber), status: 'completed' },
      { returnDocument: 'after' }
    );
  } catch (error) {
    console.warn(`Sale ${request.txId} is not on the blockchain:`, error.message);
  }

  res.json({ success: true, data: { transaction, batch: { batchId: batch.batchId, newOwner: batch.currentOwner } } });
};

module.exports = { createTransactionRequest, getSellerRequests, getBuyerRequests, respondToRequest };
