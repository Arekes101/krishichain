import { expect, it } from 'vitest';
import { batchIdFrom } from './batchId';

it.each([
  ['KRISHI123'],
  ['  KRISHI123 '],
  ['https://shop.example/consumer/KRISHI123'],
  ['http://localhost:5000/verify/KRISHI123/?utm=x']
])('finds the ID in %j', (text) => {
  expect(batchIdFrom(text)).toBe('KRISHI123');
});
