const crypto = require('crypto');
const qrcode = require('qrcode');
const { Batch, QRCode, Transaction } = require('../models');
const blockchain = require('../services/blockchainService');
const { batchHash, HASH_VERSION } = require('../utils/batchHash');
const consumerUrl = require('../utils/consumerUrl');
const { getCoordinates } = require('../utils/geocode');
const { HttpError, requireFields, requirePositive } = require('../utils/httpError');

// Requests that were declined or not answered are not part of a batch's journey.
const SALES = { status: { $in: ['accepted', 'completed'] } };

/** POST /api/batch/create */
const createBatch = async (req, res) => {
  requireFields(req.body, 'cropType', 'quantity', 'harvestDate', 'farmLocation');
  const { cropType, harvestDate, farmLocation, organic, pesticideUsed, farmCoordinates, images } = req.body;
  const harvested = new Date(harvestDate);
  if (Number.isNaN(harvested.getTime())) throw new HttpError(400, 'harvestDate is not a date');

  const batch = new Batch({
    batchId: `KRISHI${Date.now()}${crypto.randomInt(1000, 10000)}`,
    farmerId: req.user._id,
    cropType,
    quantity: requirePositive(req.body.quantity, 'quantity'),
    harvestDate: harvested,
    organic: Boolean(organic),
    pesticideUsed: Boolean(pesticideUsed),
    farmLocation,
    farmCoordinates: getCoordinates(farmLocation, farmCoordinates),
    images,
    hashVersion: HASH_VERSION,
    currentOwner: req.user._id,
    currentOwnerWallet: req.user.walletAddress
  });
  batch.blockchainHash = batchHash(batch);
  await batch.save();

  // The batch is kept when the blockchain is down. Shoppers then see that it is not on the blockchain.
  const blockchainTx = await blockchain.createBatch(batch).catch((error) => {
    console.warn(`Batch ${batch.batchId} is not on the blockchain:`, error.message);
    return null;
  });

  res.status(201).json({
    success: true,
    data: { batch, qrCode: await qrcode.toDataURL(consumerUrl(batch.batchId)), blockchainTx }
  });
};

/** Adds the sales and QR code of each batch. */
const withSales = async (batches) => {
  const sales = await Transaction.find({ batchId: { $in: batches.map((batch) => batch.batchId) }, ...SALES })
    .populate('sellerId buyerId', 'name role')
    .sort({ timestamp: 1 });

  return Promise.all(
    batches.map(async (batch) => ({
      ...batch.toObject(),
      transactions: sales.filter((sale) => sale.batchId === batch.batchId),
      qrCode: await qrcode.toDataURL(consumerUrl(batch.batchId))
    }))
  );
};

/** GET /api/batch/farmer/:farmerId */
const getFarmerBatches = async (req, res) => {
  const batches = await Batch.find({ farmerId: req.user._id }).populate('currentOwner', 'name role').sort({ createdAt: -1 });
  res.json({ success: true, data: await withSales(batches) });
};

/** GET /api/batch/owner/:userId */
const getOwnedBatches = async (req, res) => {
  const batches = await Batch.find({ currentOwner: req.user._id, status: 'active' })
    .populate('farmerId', 'name')
    .sort({ createdAt: -1 });
  res.json({ success: true, data: await withSales(batches) });
};

/** Compares the record with its fingerprint on the blockchain, or else with the one in the database. */
const verify = async (batch) => {
  const hash = batchHash(batch);
  try {
    return { isVerified: await blockchain.verifyBatch(batch.batchId, hash), verifiedBy: 'blockchain' };
  } catch {
    return { isVerified: hash === batch.blockchainHash, verifiedBy: 'database' };
  }
};

/** GET /api/batch/:id/history: what a shopper sees */
const getBatchHistory = async (req, res) => {
  const batch = await Batch.findOne({ batchId: req.params.id })
    .populate('farmerId', 'name location trustScore walletAddress')
    .populate('currentOwner', 'name role walletAddress');
  if (!batch) throw new HttpError(404, 'Batch not found');

  const [transactions, shop, verification] = await Promise.all([
    Transaction.find({ batchId: batch.batchId, ...SALES })
      .populate('sellerId buyerId', 'name role location walletAddress trustScore')
      .sort({ timestamp: 1 }),
    QRCode.findOne({ batchId: batch.batchId }).sort({ createdAt: -1 }),
    verify(batch)
  ]);

  const priceProgression = transactions.map((sale) => ({
    stage: `Sold to ${sale.buyerId?.role ?? 'buyer'}`,
    price: sale.price,
    date: sale.timestamp
  }));
  if (shop) priceProgression.push({ stage: 'Shop price', price: shop.finalPrice, date: shop.createdAt });

  res.json({
    success: true,
    data: { batch, transactions, ...verification, priceProgression, totalTransactions: transactions.length }
  });
};

/** GET /api/batch/search?cropType=&organic=&minQuantity=&maxQuantity=&status=&page=&limit= */
const searchBatches = async (req, res) => {
  const { cropType, organic, minQuantity, maxQuantity, status = 'active' } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));

  const filter = { status: String(status) };
  if (cropType) filter.cropType = { $regex: String(cropType).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  if (organic !== undefined) filter.organic = organic === 'true';
  if (minQuantity || maxQuantity) {
    filter.quantity = {
      ...(minQuantity && { $gte: Number(minQuantity) }),
      ...(maxQuantity && { $lte: Number(maxQuantity) })
    };
  }

  const [batches, totalCount] = await Promise.all([
    Batch.find(filter)
      .populate('farmerId', 'name location trustScore')
      .populate('currentOwner', 'name role')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Batch.countDocuments(filter)
  ]);
  const totalPages = Math.ceil(totalCount / limit);
  res.json({ success: true, data: { batches, pagination: { currentPage: page, totalPages, totalCount, limit } } });
};

module.exports = { createBatch, getFarmerBatches, getOwnedBatches, getBatchHistory, searchBatches };
