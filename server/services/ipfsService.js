/** Stores images on IPFS through Pinata. */
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const PinataSDK = require('@pinata/sdk');
const { HttpError } = require('../utils/httpError');

const uploadToIPFS = async (buffer, fileName) => {
  const { PINATA_API_KEY, PINATA_SECRET } = process.env;
  if (!PINATA_API_KEY || !PINATA_SECRET) throw new HttpError(503, 'Image upload is not set up');

  // Pinata's library only reads from files.
  const tempFile = path.join(os.tmpdir(), `krishichain-${crypto.randomUUID()}`);
  await fs.promises.writeFile(tempFile, buffer);
  try {
    const { IpfsHash } = await new PinataSDK(PINATA_API_KEY, PINATA_SECRET).pinFileToIPFS(fs.createReadStream(tempFile), {
      pinataMetadata: { name: path.basename(fileName) }
    });
    return { ipfsHash: IpfsHash, url: `https://gateway.pinata.cloud/ipfs/${IpfsHash}` };
  } finally {
    await fs.promises.rm(tempFile, { force: true });
  }
};

module.exports = { uploadToIPFS };
