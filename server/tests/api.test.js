const mongoose = require('mongoose');
const request = require('supertest');
const { Wallet } = require('ethers');
const app = require('../app');
const { Batch, Transaction, User } = require('../models');
const blockchain = require('../services/blockchainService');

jest.mock('../services/blockchainService');

beforeAll(async () => {
  await mongoose.connect(process.env.TEST_MONGO_URI || 'mongodb://localhost:27017/krishichain_test', { serverSelectionTimeoutMS: 5000 });
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
});
beforeEach(async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  const down = () => Promise.reject(new Error('blockchain is off'));
  blockchain.createBatch.mockImplementation(down);
  blockchain.transferOwnership.mockImplementation(down);
  blockchain.verifyBatch.mockImplementation(down);
  await Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany({})));
});
afterAll(() => mongoose.disconnect());

let phones = 9000000000;

/** A signed-in browser of a new user. */
const join = async (role) => {
  const wallet = Wallet.createRandom();
  const agent = request.agent(app);
  const { body } = await agent.post('/api/user/challenge').send({ walletAddress: wallet.address }).expect(200);
  const signature = await wallet.signMessage(body.data.message);
  const reply = await agent
    .post('/api/user/register')
    .send({ name: role, phone: String(phones++), role, location: 'Salem', walletAddress: wallet.address, message: body.data.message, signature })
    .expect(201);
  return { agent, wallet, id: reply.body.data.user.id };
};

const crop = { cropType: 'Tomato', quantity: '1000', harvestDate: '2026-01-10', organic: true, farmLocation: 'Salem' };
const createBatch = async (farmer) => {
  const { body } = await farmer.agent.post('/api/batch/create').send(crop).expect(201);
  return body.data.batch.batchId;
};
const ask = async (buyer, batchId, change = {}) => {
  const { body } = await buyer.agent
    .post('/api/transaction/request')
    .send({ batchId, price: 500, quantity: 1000, location: 'Salem Market', ...change });
  return body.data?.transaction._id;
};
const respond = (seller, transactionId, action = 'accept') =>
  seller.agent.post('/api/transaction/respond').send({ transactionId, action });
const history = async (batchId) => (await request(app).get(`/api/batch/${batchId}/history`).expect(200)).body.data;

describe('sign-in', () => {
  const challengeFor = async (walletAddress) =>
    (await request(app).post('/api/user/challenge').send({ walletAddress })).body.data.message;

  test('works with a signature of the wallet, once', async () => {
    const { wallet } = await join('trader');
    const message = await challengeFor(wallet.address);
    const login = { walletAddress: wallet.address, message, signature: await wallet.signMessage(message) };
    await request(app).post('/api/user/login').send(login).expect(200);
    await request(app).post('/api/user/login').send(login).expect(401);
  });

  test('rejects another wallet, a missing signature and a phone number', async () => {
    const { wallet, id } = await join('trader');
    const message = await challengeFor(wallet.address);
    const signature = await Wallet.createRandom().signMessage(message);
    const { phone } = await User.findById(id);
    await request(app).post('/api/user/login').send({ walletAddress: wallet.address, message, signature }).expect(401);
    await request(app).post('/api/user/login').send({ walletAddress: wallet.address }).expect(401);
    await request(app).post('/api/user/login').send({ phone }).expect(400);
  });

  test('is needed to change anything', async () => {
    await request(app).post('/api/batch/create').send(crop).expect(401);
    await request(app).post('/api/transaction/respond').send({}).expect(401);
    await request(app).post('/api/qr/generate').send({}).expect(401);
  });

  test('is refused to other websites', async () => {
    const { agent } = await join('farmer');
    await agent.post('/api/batch/create').set('Origin', 'https://evil.example').send(crop).expect(403);
    await agent.post('/api/batch/create').set('Origin', 'https://shop.example').send(crop).expect(201);
  });
});

test('the user list does not show phone numbers', async () => {
  await join('farmer');
  const { body } = await request(app).get('/api/user/all').expect(200);
  expect(body.data.all).toHaveLength(1);
  expect(body.data.all[0].phone).toBeUndefined();
});

describe('batches', () => {
  test('belong to the signed-in farmer, whatever the request says', async () => {
    const [farmer, other] = [await join('farmer'), await join('farmer')];
    const { body } = await farmer.agent.post('/api/batch/create').send({ ...crop, farmerId: other.id }).expect(201);
    expect(body.data.batch.farmerId).toBe(farmer.id);
    await other.agent.get(`/api/batch/farmer/${farmer.id}`).expect(403);
  });

  test('can only be created by farmers, with a real quantity', async () => {
    const [farmer, trader] = [await join('farmer'), await join('trader')];
    await trader.agent.post('/api/batch/create').send(crop).expect(403);
    await farmer.agent.post('/api/batch/create').send({ ...crop, quantity: -5 }).expect(400);
  });

  test('do not get a made-up position', async () => {
    const farmer = await join('farmer');
    const { body } = await farmer.agent.post('/api/batch/create').send({ ...crop, farmLocation: 'Atlantis' }).expect(201);
    expect(body.data.batch.farmCoordinates?.latitude).toBeUndefined();
  });
});

describe('verification', () => {
  test('passes for an unchanged batch and fails after any change', async () => {
    const batchId = await createBatch(await join('farmer'));
    expect(await history(batchId)).toMatchObject({ isVerified: true, verifiedBy: 'database' });

    await Batch.updateOne({ batchId }, { pesticideUsed: true });
    expect((await history(batchId)).isVerified).toBe(false);
  });

  test('uses the blockchain when it can be reached', async () => {
    const batchId = await createBatch(await join('farmer'));
    const { blockchainHash } = await Batch.findOne({ batchId });
    blockchain.verifyBatch.mockImplementation(async (id, hash) => hash === blockchainHash);
    expect(await history(batchId)).toMatchObject({ isVerified: true, verifiedBy: 'blockchain' });
  });

  test('still works for batches whose fingerprint left out pesticides', async () => {
    const batchId = await createBatch(await join('farmer'));
    const batch = await Batch.findOne({ batchId });
    batch.hashVersion = 1;
    batch.blockchainHash = require('../utils/batchHash').batchHash(batch);
    await batch.save();
    expect((await history(batchId)).isVerified).toBe(true);
  });
});

describe('sales', () => {
  let farmer, trader, retailer, batchId;
  beforeEach(async () => {
    [farmer, trader, retailer] = [await join('farmer'), await join('trader'), await join('retailer')];
    batchId = await createBatch(farmer);
  });

  test('move a batch from the farmer to the shop', async () => {
    blockchain.transferOwnership.mockResolvedValue({ txHash: '0xabc', blockNumber: 7 });
    await respond(farmer, await ask(trader, batchId)).expect(200);
    const { body } = await respond(trader, await ask(retailer, batchId, { price: 800 })).expect(200);
    expect(body.data.transaction).toMatchObject({ status: 'completed', txHash: '0xabc' });

    const qr = await retailer.agent.post('/api/qr/generate').send({ batchId, finalPrice: 1200 }).expect(201);
    expect(qr.body.data.qrCode.qrDataUrl).toMatch(/^data:image\/png/);
    expect(qr.body.data.verificationUrl).toBe(`https://shop.example/consumer/${batchId}`);
    expect((await history(batchId)).priceProgression.map((step) => step.price)).toEqual([500, 800, 1200]);
  });

  test('are accepted once when two buyers are accepted at the same moment', async () => {
    const requests = [await ask(trader, batchId), await ask(retailer, batchId)];
    const replies = await Promise.all(requests.map((id) => respond(farmer, id)));
    expect(replies.map((reply) => reply.status).sort()).toEqual([200, 409]);
    expect(await Transaction.countDocuments({ status: 'accepted' })).toBe(1);
    expect(await Transaction.countDocuments({ status: 'pending' })).toBe(0);
  });

  test('need the seller', async () => {
    const id = await ask(trader, batchId);
    await respond(trader, id).expect(403);
    await respond(retailer, id).expect(403);
    expect((await Batch.findOne({ batchId })).currentOwner.toString()).toBe(farmer.id);
  });

  test('that were declined or not answered are not shown to shoppers', async () => {
    await respond(farmer, await ask(trader, batchId), 'reject').expect(200);
    await ask(retailer, batchId);
    expect((await history(batchId)).totalTransactions).toBe(0);
  });

  test('do not have a transaction hash when the blockchain is down', async () => {
    const { body } = await respond(farmer, await ask(trader, batchId)).expect(200);
    expect(body.data.transaction.status).toBe('accepted');
    expect(body.data.transaction.txHash).toBeUndefined();
  });

  test('cannot be asked for twice or for more than there is', async () => {
    expect(await ask(trader, batchId, { quantity: 1001 })).toBeUndefined();
    expect(await ask(trader, batchId)).toBeDefined();
    expect(await ask(trader, batchId)).toBeUndefined();
  });

  test('show the crop to both sides', async () => {
    await ask(trader, batchId);
    const sent = await trader.agent.get(`/api/transaction/requests/buyer/${trader.id}`).expect(200);
    const received = await farmer.agent.get(`/api/transaction/requests/seller/${farmer.id}`).expect(200);
    expect(sent.body.data[0].batch.cropType).toBe('Tomato');
    expect(received.body.data[0].buyerId.name).toBe('trader');
  });
});

test('a QR code needs a retailer who owns the batch', async () => {
  const [farmer, retailer] = [await join('farmer'), await join('retailer')];
  const batchId = await createBatch(farmer);
  await farmer.agent.post('/api/qr/generate').send({ batchId, finalPrice: 1 }).expect(403);
  await retailer.agent.post('/api/qr/generate').send({ batchId, finalPrice: 1 }).expect(403);
});

test('search treats special characters as text and limits the page size', async () => {
  await createBatch(await join('farmer'));
  expect((await request(app).get('/api/batch/search?cropType=(').expect(200)).body.data.batches).toHaveLength(0);
  const { body } = await request(app).get('/api/batch/search?cropType=tom&limit=9999').expect(200);
  expect(body.data.batches).toHaveLength(1);
  expect(body.data.pagination.limit).toBe(100);
});
