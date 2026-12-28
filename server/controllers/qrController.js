const crypto = require('crypto');
const qrcode = require('qrcode');
const { Batch, QRCode } = require('../models');
const consumerUrl = require('../utils/consumerUrl');
const { HttpError, requireFields, requirePositive } = require('../utils/httpError');

/** POST /api/qr/generate: the retailer sets the shop price and gets a QR code for the shelf */
const generateQR = async (req, res) => {
  requireFields(req.body, 'batchId', 'finalPrice');
  const batch = await Batch.findOne({ batchId: String(req.body.batchId) });
  if (!batch) throw new HttpError(404, 'Batch not found');
  if (!batch.currentOwner.equals(req.user._id)) throw new HttpError(403, 'You do not own this batch');

  const verificationUrl = consumerUrl(batch.batchId);
  const { qrId, batchId, finalPrice, expiryDate, qrDataUrl } = await QRCode.create({
    qrId: `QR${Date.now()}${crypto.randomInt(1000, 10000)}`,
    batchId: batch.batchId,
    generatedBy: req.user._id,
    finalPrice: requirePositive(req.body.finalPrice, 'finalPrice'),
    expiryDate: req.body.expiryDate || undefined,
    qrDataUrl: await qrcode.toDataURL(verificationUrl, { width: 400, margin: 2 })
  });
  res.status(201).json({
    success: true,
    data: { qrCode: { qrId, batchId, finalPrice, expiryDate, qrDataUrl }, verificationUrl }
  });
};

module.exports = { generateQR };
