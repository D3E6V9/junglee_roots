// Ensure server initialization isn't run automatically during test runs
jest.mock('../scripts/initialize-services', () => ({
  initializeServices: jest.fn(async () => {})
}));

jest.mock('../scripts/initialize-content', () => ({
  initializeContent: jest.fn(async () => {})
}));

describe('server startup behavior in test env', () => {
  test('does not automatically initialize services when NODE_ENV=test', () => {
    // Simulate test environment
    process.env.NODE_ENV = 'test';

    // Re-require index.js fresh to ensure code paths executed
    jest.resetModules();
    const mockInitServices = require('../scripts/initialize-services').initializeServices;

    // Require the app entry — with our guard, initializeServer should not run
    const index = require('../index');

    expect(mockInitServices).not.toHaveBeenCalled();
    // App and server objects should still be exported
    expect(index).toHaveProperty('app');
    expect(index).toHaveProperty('server');
  });
});
