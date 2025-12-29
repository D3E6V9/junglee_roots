// Mocked unit test for computeAdminStats to avoid mongo binary downloads
const { computeAdminStats } = require('../services/adminStats');

jest.mock('../models/mongodb/Product', () => ({
  countDocuments: jest.fn()
}));
jest.mock('../models/mongodb/Order', () => ({
  countDocuments: jest.fn(),
  aggregate: jest.fn()
}));
jest.mock('../models/mongodb/User', () => ({
  countDocuments: jest.fn()
}));
jest.mock('../models/mongodb/ActivityLog', () => ({
  find: jest.fn(),
  countDocuments: jest.fn()
}));

const Product = require('../models/mongodb/Product');
const Order = require('../models/mongodb/Order');
const User = require('../models/mongodb/User');
const ActivityLog = require('../models/mongodb/ActivityLog');

describe('computeAdminStats (mocked)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('calculates KPIs correctly with provided mock data', async () => {
    // Arrange: set up mocks
    Product.countDocuments.mockResolvedValueOnce(5) // totalProducts
      .mockResolvedValueOnce(3) // createdThisMonth
      .mockResolvedValueOnce(0); // createdPrevMonth

    Order.countDocuments.mockResolvedValueOnce(2) // ordersThisMonth
      .mockResolvedValueOnce(1); // ordersPrevMonth

    // aggregate for monthlyRevenue
    Order.aggregate.mockResolvedValueOnce([{ revenue: 600 }]) // this month
      .mockResolvedValueOnce([{ revenue: 200 }]); // prev month

    // active customers and total users
    User.countDocuments.mockResolvedValueOnce(1) // activeCustomers
      .mockResolvedValueOnce(2); // totalUsers

    // recent activity: mock chained query .find().sort().limit().lean()
    ActivityLog.find.mockImplementation(() => ({ sort: () => ({ limit: () => ({ lean: async () => [{ actorType: 'admin', action: 'x', createdAt: new Date() }] }) }) }));

    // Act
    const now = new Date('2025-11-15T12:00:00Z');
    const stats = await computeAdminStats(now);

    // Assert
    expect(stats.totalProducts).toBe(5);
    expect(stats.createdThisMonth).toBe(3);
    expect(stats.createdPrevMonth).toBe(0);
    expect(stats.ordersThisMonth).toBe(2);
    expect(stats.ordersPrevMonth).toBe(1);
    expect(stats.monthlyRevenue).toBe(600);
    expect(stats.revenuePrevMonth).toBe(200);
    expect(stats.activeCustomers).toBe(1);
    expect(stats.activeCustomersPercent).toBeCloseTo(50); // 1/2 => 50%
    expect(Array.isArray(stats.recentActivity)).toBe(true);
  });
});
