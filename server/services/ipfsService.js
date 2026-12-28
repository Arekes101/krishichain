/** Stores images on IPFS through Pinata. */
const path = require('path');
const { HttpError } = require('../utils/httpError');

const PINATA_URL = 'https://api.pinata.cloud/pinning/pinFileToIPFS';

const uploadToIPFS = async (buffer, fileName) => {
  const { PINATA_API_KEY, PINATA_SECRET } = process.env;
  if (!PINATA_API_KEY || !PINATA_SECRET) throw new HttpError(503, 'Image upload is not set up');

  const name = path.basename(fileName);
  const form = new FormData();
  form.append('file', new Blob([buffer]), name);
  form.append('pinataMetadata', JSON.stringify({ name }));

  const response = await fetch(PINATA_URL, {
    method: 'POST',
    headers: { pinata_api_key: PINATA_API_KEY, pinata_secret_api_key: PINATA_SECRET },
    body: form,
    signal: AbortSignal.timeout(30_000)
  });
  if (!response.ok) throw new Error(`Pinata refused the upload with status ${response.status}`);

  const { IpfsHash } = await response.json();
  return { ipfsHash: IpfsHash, url: `https://gateway.pinata.cloud/ipfs/${IpfsHash}` };
};

module.exports = { uploadToIPFS };
