const request = require('supertest');

// Bypass admin auth for tests
jest.mock('../middleware/adminAuth', () => jest.fn((req, res, next) => next()));

// Mock image service delete method
const mockDelete = jest.fn(async (publicId) => ({ success: true }));
jest.mock('../services/imageService', () => ({
  deleteImageFromCloudinary: (publicId) => mockDelete(publicId)
}));

// Mock Content document behavior
jest.mock('../models/mongodb/Content', () => {
  const MockContentDoc = function (data) {
    Object.assign(this, data);
  };
  MockContentDoc.findOne = jest.fn(async (query) => ({
    _id: 'content123',
    contentType: 'logo',
    logo: {
      cloudinaryPublicId: 'bonsai_products/navbar-123',
      cloudinaryUrl: 'https://res.cloudinary.com/test/navbar-123.svg',
      uploadedAt: new Date()
    },
    save: async function () { return this; }
  }));

  return MockContentDoc;
});

// Reset module cache so our mocks are used when index.js and routes are imported
jest.resetModules();
const { app } = require('../index');

describe('DELETE /api/admin/content/logo', () => {
  test('deletes existing logo from Cloudinary and clears DB field', async () => {
    const res = await request(app)
      .delete('/api/admin/content/logo');

    // If we didn't get 200, print the response body to help debug
    if (res.status !== 200) console.log('DELETE response:', res.status, res.body);
    expect(res.status).toBe(200);

    expect(res.body).toEqual({ message: 'Logo deleted successfully' });
    expect(mockDelete).toHaveBeenCalledWith('bonsai_products/navbar-123');
  });
});
