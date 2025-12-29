jest.mock('cloudinary', () => ({
  v2: {
    uploader: {
      upload_stream: jest.fn()
    },
    config: jest.fn(),
    url: jest.fn((publicId, opts) => `https://cdn.example/${publicId}`)
  }
}));

const cloudinary = require('cloudinary').v2;

describe('imageService SVG upload detection', () => {
  beforeEach(() => {
    cloudinary.uploader.upload_stream.mockReset();
  });

  test('uploads SVG buffer with resource_type image and format svg', async () => {
    let capturedOptions = null;
    cloudinary.uploader.upload_stream.mockImplementation((opts, cb) => {
      capturedOptions = opts;
      // simulate cloudinary callback
      process.nextTick(() => cb(null, { secure_url: 'https://cdn/test.svg', public_id: 'p1' }));
      return { end: (buf) => {} };
    });

    const imageService = require('../services/imageService');
    const svgBuffer = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10"/></svg>', 'utf8');

    const res = await imageService.uploadImageToCloudinary(svgBuffer, 'navbar-logo-test');

    expect(res.publicId).toBe('p1');
    expect(capturedOptions).not.toBeNull();
    expect(capturedOptions.resource_type).toBe('image');
    expect(capturedOptions.format).toBe('svg');
  });

  test('uploads non-SVG buffer with resource_type auto', async () => {
    let capturedOptions = null;
    cloudinary.uploader.upload_stream.mockImplementation((opts, cb) => {
      capturedOptions = opts;
      process.nextTick(() => cb(null, { secure_url: 'https://cdn/test.jpg', public_id: 'p2' }));
      return { end: (buf) => {} };
    });

    const imageService = require('../services/imageService');
    const jpgBuffer = Buffer.from('\xff\xd8\xff', 'binary');

    const res = await imageService.uploadImageToCloudinary(jpgBuffer, 'product-test');

    expect(res.publicId).toBe('p2');
    expect(capturedOptions.resource_type).toBe('auto');
    expect(capturedOptions.format).toBeUndefined();
  });
});
