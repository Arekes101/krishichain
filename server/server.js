require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');

const start = async () => {
  if (!process.env.JWT_SECRET) throw new Error('Set JWT_SECRET. See .env.example.');

  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/krishichain');

  const port = process.env.PORT || 5000;
  require('./app').listen(port, () => console.log(`KrishiChain API running at http://localhost:${port}/api`));
};

start().catch((error) => {
  console.error('Could not start:', error.message);
  process.exit(1);
});
