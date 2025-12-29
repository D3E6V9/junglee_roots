const request = require('supertest');
const { app } = require('../index');

describe('Buy Now endpoint (auth)', () => {
  test('should return 401 when no authorization header provided', async () => {
    const res = await request(app)
      .post('/api/orders/buynow')
      .send({ productId: '000000000000000000000000', quantity: 1 });

    expect(res.statusCode).toBe(401);
    expect(res.body).toHaveProperty('message');
  }, 10000);
});
