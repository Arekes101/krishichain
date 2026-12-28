/** Talks to the ProduceTracker contract. Every function throws when the blockchain is not set up or cannot be reached. */
const { Contract, JsonRpcProvider, Wallet, parseEther } = require('ethers');

const ABI = [
  'function createBatch(string batchId, string cropType, string farmLocation, uint256 harvestDate, string hash) returns (bool)',
  'function transferOwnership(string batchId, address newOwner, uint256 price, uint256 quantity, string location, string txHash) returns (bool)',
  'function verifyBatch(string batchId, string hash) view returns (bool)'
];
const READ_TIMEOUT = 8_000;
const WRITE_TIMEOUT = 50_000;

let contract;

const getContract = () => {
  const { CONTRACT_ADDRESS, PRIVATE_KEY, RPC_URL } = process.env;
  if (!CONTRACT_ADDRESS || !RPC_URL) throw new Error('CONTRACT_ADDRESS and RPC_URL are not set');
  if (!contract) {
    const provider = new JsonRpcProvider(RPC_URL);
    contract = new Contract(CONTRACT_ADDRESS, ABI, PRIVATE_KEY ? new Wallet(PRIVATE_KEY, provider) : provider);
  }
  return contract;
};

/** ethers keeps trying forever when the network is down. */
const withTimeout = (promise, ms) => {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('The blockchain did not answer in time')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
};

const send = (call) =>
  withTimeout(
    call.then((tx) => tx.wait()).then((receipt) => ({ txHash: receipt.hash, blockNumber: receipt.blockNumber })),
    WRITE_TIMEOUT
  );

const createBatch = async ({ batchId, cropType, farmLocation, harvestDate, blockchainHash }) =>
  send(getContract().createBatch(batchId, cropType, farmLocation, Math.floor(harvestDate.getTime() / 1000), blockchainHash));

/** The contract stores whole numbers, so the price is scaled by 10^18 and the quantity is rounded. */
const transferOwnership = async ({ batchId, buyerWallet, price, quantity, location, txId }) =>
  send(getContract().transferOwnership(batchId, buyerWallet, parseEther(String(price)), Math.round(quantity), location, txId));

const verifyBatch = async (batchId, hash) => withTimeout(getContract().verifyBatch(batchId, hash), READ_TIMEOUT);

module.exports = { createBatch, transferOwnership, verifyBatch };
