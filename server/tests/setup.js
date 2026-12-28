process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
process.env.CLIENT_URL = 'https://shop.example';
process.env.SIGN_IN_RATE_LIMIT = '1000';
process.env.RATE_LIMIT = '1000';
process.env.DEMO_LOGIN = 'false';
delete process.env.CONTRACT_ADDRESS;
