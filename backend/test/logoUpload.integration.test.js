const request = require('supertest');
const fs = require('fs');
const path = require('path');

// Mock adminAuth to bypass authentication for tests
jest.mock('../middleware/adminAuth', () => jest.fn((req, res, next) => next()));

// Mock imageService to capture buffer passed into uploadSvgToCloudinary
const mockUpload = jest.fn(async (buffer, id) => ({
  url: 'https://res.cloudinary.com/test/navbar-logo.svg',
  publicId: 'navbar-logo-test'
}));

jest.mock('../services/imageService', () => ({
  uploadSvgToCloudinary: (buffer, id) => mockUpload(buffer, id),
  deleteImageFromCloudinary: jest.fn(() => ({ success: true }))
}));

// Mock Content model so integration test doesn't require a real DB connection
jest.mock('../models/mongodb/Content', () => {
  const mockSave = jest.fn(async function () {
    return { _id: 'savedContentId', logo: this.logo };
  });

  const MockContent = function (data) {
    Object.assign(this, data);
    this.save = mockSave;
  };

  MockContent.findOne = jest.fn(async (query) => null);
  return MockContent;
});

const { app } = require('../index');

describe('POST /api/admin/content/logo', () => {
  test('uploads SVG and sanitizer removes scripts and inline event handlers before sending to Cloudinary', async () => {
    // Create a malicious-looking SVG that includes <script> and onload attribute
    const maliciousSvg = `<svg xmlns="http://www.w3.org/2000/svg" onload="alert('x')"><script>alert('xss')</script><rect width="10" height="10"/></svg>`;

    const response = await request(app)
      .post('/api/admin/content/logo')
      .attach('logo', Buffer.from(maliciousSvg, 'utf8'), {
        filename: 'malicious.svg',
        contentType: 'image/svg+xml'
      })
      .expect(200);

    // Validate response structure
    expect(response.body).toHaveProperty('message');
    expect(response.body).toHaveProperty('logo');
    expect(response.body.logo).toHaveProperty('cloudinaryUrl');

    // Ensure imageService.uploadSvgToCloudinary was called once
    expect(mockUpload).toHaveBeenCalledTimes(1);

    // Inspect the buffer that was passed into the Cloudinary mock
    const uploadedBuffer = mockUpload.mock.calls[0][0];
    const uploadedText = uploadedBuffer.toString('utf8');

    // Assert sanitizer removed <script> and onload handlers
    expect(uploadedText).not.toMatch(/<script/i);
    expect(uploadedText).not.toMatch(/onload=/i);
    expect(uploadedText).toMatch(/<rect/);
  });
});
