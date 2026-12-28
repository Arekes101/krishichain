const { allowedOrigins } = require('../config');

/** The page a shopper sees after scanning the QR code of a batch. */
module.exports = (batchId) => `${allowedOrigins[0]}/consumer/${encodeURIComponent(batchId)}`;
