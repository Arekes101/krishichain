const crypto = require('crypto');

const HASH_VERSION = 2;

/**
 * The fingerprint of a batch that is stored on the blockchain.
 * Version 1 left out pesticideUsed. Older batches still use it, because their fingerprint cannot be changed.
 */
const batchHash = (batch) => {
  const fields = {
    batchId: batch.batchId,
    // farmerId is a whole user after populate()
    farmerId: String(batch.farmerId?._id ?? batch.farmerId),
    cropType: batch.cropType,
    quantity: batch.quantity,
    harvestDate: batch.harvestDate.toISOString(),
    organic: batch.organic,
    farmLocation: batch.farmLocation,
    ...(batch.hashVersion >= 2 && { pesticideUsed: batch.pesticideUsed })
  };
  return crypto.createHash('sha256').update(JSON.stringify(fields, Object.keys(fields).sort())).digest('hex');
};

module.exports = { batchHash, HASH_VERSION };
