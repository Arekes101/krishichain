/** Replaces the contents of the database with sample data. Run with: npm run seed */
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const { Batch, QRCode, Transaction, User } = require('../models');
const { batchHash, HASH_VERSION } = require('./batchHash');
const consumerUrl = require('./consumerUrl');
const { getCoordinates } = require('./geocode');

const users = [
  {
    name: 'Ramesh Kumar',
    phone: '9876543210',
    role: 'farmer',
    walletAddress: '0x1234567890123456789012345678901234567890',
    location: 'Salem, Tamil Nadu',
    trustScore: 95
  },
  {
    name: 'Kumar Traders',
    phone: '9876543211',
    role: 'trader',
    walletAddress: '0x2345678901234567890123456789012345678901',
    location: 'Chennai, Tamil Nadu',
    trustScore: 88
  },
  {
    name: 'Siva Distributors',
    phone: '9876543212',
    role: 'trader',
    walletAddress: '0x3456789012345678901234567890123456789012',
    location: 'Bangalore, Karnataka',
    trustScore: 92
  },
  {
    name: 'FreshMart Stores',
    phone: '9876543213',
    role: 'retailer',
    walletAddress: '0x4567890123456789012345678901234567890123',
    location: 'Mumbai, Maharashtra',
    trustScore: 90
  }
];

const seed = async () => {
  if (process.env.NODE_ENV === 'production') throw new Error('This deletes all data, so it does not run in production.');
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/krishichain');
  await Promise.all([User, Batch, Transaction, QRCode].map((model) => model.deleteMany({})));

  const [farmer, trader1, trader2, retailer] = await User.insertMany(users);
  const batch = new Batch({
    batchId: `KRISHI${Date.now()}`,
    farmerId: farmer._id,
    cropType: 'Tomato',
    quantity: 1000,
    harvestDate: new Date('2026-01-10'),
    organic: true,
    farmLocation: 'Salem Farm, Tamil Nadu',
    farmCoordinates: getCoordinates('Salem'),
    hashVersion: HASH_VERSION,
    currentOwner: retailer._id,
    currentOwnerWallet: retailer.walletAddress
  });
  batch.blockchainHash = batchHash(batch);
  await batch.save();

  const sales = [
    [farmer, trader1, 18000, 'Salem Market', 'cold', '2026-01-12'],
    [trader1, trader2, 26000, 'Chennai Warehouse', 'cold', '2026-01-15'],
    [trader2, retailer, 34000, 'Bangalore Distribution Center', 'normal', '2026-01-18']
  ];
  await Transaction.insertMany(
    sales.map(([seller, buyer, price, location, storageCondition, date], index) => ({
      txId: `TXN${Date.now()}${index}`,
      batchId: batch.batchId,
      sellerId: seller._id,
      sellerWallet: seller.walletAddress,
      buyerId: buyer._id,
      buyerWallet: buyer.walletAddress,
      price,
      quantity: batch.quantity,
      location,
      coordinates: getCoordinates(location),
      storageCondition,
      qualityGrade: 4,
      status: 'accepted',
      timestamp: new Date(date),
      acceptedAt: new Date(date)
    }))
  );
  await QRCode.create({ qrId: `QR${Date.now()}`, batchId: batch.batchId, generatedBy: retailer._id, finalPrice: 48000 });

  console.log(`Sample batch: ${consumerUrl(batch.batchId)}`);
  users.forEach(({ name, role, phone }) => console.log(`${role.padEnd(8)} ${phone}  ${name}`));
};

seed()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
