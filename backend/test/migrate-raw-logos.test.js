jest.mock('https');
jest.mock('../models/mongodb/Content');
jest.mock('../services/imageService');
jest.mock('../utils/svgSanitizer');

const https = require('https');
const Content = require('../models/mongodb/Content');
const imageService = require('../services/imageService');
const { sanitizeSvg } = require('../utils/svgSanitizer');

const mongoose = require('mongoose');
const { migrate } = require('../scripts/migrate-raw-logos-to-image');

describe('migrate raw logos to image', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mongoose.connect = jest.fn(() => Promise.resolve());
    mongoose.connection = { close: jest.fn(() => Promise.resolve()) };
  });

  function mockHttpsResponse(body) {
    const res = {
      on: (event, cb) => {
        if (event === 'data') {
          // call data with buffer
          cb(Buffer.from(body, 'utf8'));
        }
        if (event === 'end') {
          cb();
        }
      }
    };

    https.get.mockImplementation((url, cb) => {
      process.nextTick(() => cb(res));
      return { on: () => {} };
    });
  }

  test('dry run - does not call upload or save', async () => {
    const doc = {
      _id: 'content1',
      logo: { cloudinaryUrl: 'https://res.cloudinary.com/dlw/raw/upload/v1/bonsai_products/old.svg', cloudinaryPublicId: 'bonsai_products/old' },
      save: jest.fn()
    };

    Content.find.mockResolvedValue([doc]);
    mockHttpsResponse('<svg><rect/></svg>');
    sanitizeSvg.mockImplementation((s) => s.replace('<rect', '<rect sanitized'));

    await migrate({ dryRun: true });

    expect(imageService.uploadImageToCloudinary).not.toHaveBeenCalled();
    expect(doc.save).not.toHaveBeenCalled();
  });

  test('full run - uploads sanitized svg and updates doc', async () => {
    const doc = {
      _id: 'content2',
      logo: { cloudinaryUrl: 'https://res.cloudinary.com/dlw/raw/upload/v1/bonsai_products/old2.svg', cloudinaryPublicId: 'bonsai_products/old2' },
      save: jest.fn(() => Promise.resolve())
    };

    Content.find.mockResolvedValue([doc]);
    mockHttpsResponse('<svg><rect onload="alert(1)"/></svg>');
    sanitizeSvg.mockImplementation((s) => s.replace(/onload=.*?"/, ''));
    imageService.uploadImageToCloudinary.mockResolvedValue({ publicId: 'bonsai_products/new2', url: 'https://res.cloudinary.com/dlw/image/upload/v1/bonsai_products/new2.svg' });

    await migrate({ dryRun: false });

    expect(imageService.uploadImageToCloudinary).toHaveBeenCalled();
    expect(doc.save).toHaveBeenCalled();
    expect(doc.logoPrevious).toEqual({ cloudinaryUrl: 'https://res.cloudinary.com/dlw/raw/upload/v1/bonsai_products/old2.svg', cloudinaryPublicId: 'bonsai_products/old2' });
    expect(doc.logo.cloudinaryPublicId).toBe('bonsai_products/new2');
  });
});
