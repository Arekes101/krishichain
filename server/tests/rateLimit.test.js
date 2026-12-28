require('./setup');
const { test } = require('node:test');
process.env.SIGN_IN_RATE_LIMIT = '3';
const request = require('supertest');
const app = require('../app');

test('stops repeated sign-in attempts', async () => {
  const signIn = () => request(app).post('/api/user/login').send({});
  for (let attempt = 0; attempt < 3; attempt += 1) await signIn().expect(400);
  await signIn().expect(429);
});

test('reports a missing database', () => request(app).get('/api/health').expect(503));
