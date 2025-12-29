const mockDestroy = jest.fn();

jest.mock('cloudinary', () => ({
  // imageService calls cloudinary.config at module import,
  // ensure config exists on the v2 object (where imageService imports it)
  v2: {
    config: jest.fn(),
    uploader: {
      destroy: (...args) => mockDestroy(...args)
    }
  }
}));

const imageService = require('../services/imageService');

describe('imageService.deleteImageFromCloudinary', () => {
  beforeEach(() => {
    mockDestroy.mockReset();
  });

  test('deletes asset when first call (image) returns ok', async () => {
    mockDestroy.mockResolvedValueOnce({ result: 'ok' });

    const out = await imageService.deleteImageFromCloudinary('bonsai_products/test_123');
    expect(out).toEqual({ success: true });
    expect(mockDestroy).toHaveBeenCalledTimes(1);
    expect(mockDestroy).toHaveBeenCalledWith('bonsai_products/test_123', { resource_type: 'image' });
  });

  test('falls back to raw resource delete if image delete did not return ok', async () => {
    mockDestroy
      .mockResolvedValueOnce({ result: 'not found' })
      .mockResolvedValueOnce({ result: 'ok' });

    const out = await imageService.deleteImageFromCloudinary('bonsai_products/old_raw_456');
    expect(out).toEqual({ success: true });
    expect(mockDestroy).toHaveBeenCalledTimes(2);
    expect(mockDestroy.mock.calls[0][1]).toEqual({ resource_type: 'image' });
    expect(mockDestroy.mock.calls[1][1]).toEqual({ resource_type: 'raw' });
  });

  test('returns false when neither image nor raw delete succeed', async () => {
    mockDestroy
      .mockResolvedValueOnce({ result: 'not found' })
      .mockResolvedValueOnce({ result: 'not found' });

    const out = await imageService.deleteImageFromCloudinary('bonsai_products/ghost_789');
    expect(out).toEqual({ success: false });
    expect(mockDestroy).toHaveBeenCalledTimes(2);
  });
});
