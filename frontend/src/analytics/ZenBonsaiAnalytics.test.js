import { ZenBonsaiAnalytics } from './ZenBonsaiAnalytics';

describe('ZenBonsaiAnalytics', () => {
  it('should not send events if analytics is disabled', () => {
    const analytics = new ZenBonsaiAnalytics({});
    analytics.enabled = false;
    const spy = jest.spyOn(analytics, 'send');
    analytics.track('test_event', { foo: 'bar' });
    expect(spy).not.toHaveBeenCalled();
  });

  it('should queue events if WebSocket is not open', () => {
    const analytics = new ZenBonsaiAnalytics({});
    analytics.enabled = true;
    analytics.ws = { readyState: 0, send: jest.fn() };
    analytics.track('test_event', { foo: 'bar' });
    expect(analytics._getQueueLength()).toBe(1);
  });

  it('should send events if WebSocket is open', () => {
    const analytics = new ZenBonsaiAnalytics({});
    analytics.enabled = true;
    analytics.ws = { readyState: 1, send: jest.fn() };
    analytics.track('test_event', { foo: 'bar' });
    expect(analytics.ws.send).toHaveBeenCalled();
  });
});
