// ZenBonsaiAnalytics.js
// Silent, feature-flagged, WebSocket-based analytics for Junglee

// Use .env for feature flag and WebSocket URL
const WS_URL = process.env.REACT_APP_ANALYTICS_WS_URL || 'ws://localhost:8081/analytics';
const ENABLE_ANALYTICS = process.env.REACT_APP_ENABLE_ANALYTICS === 'true';

class ZenBonsaiAnalytics {
  constructor(config = {}) {
    this.ws = null;
    this.queue = [];
    this.config = config;
    this.enabled = ENABLE_ANALYTICS;
    if (this.enabled) this.init();
  }

  init() {
    this.connect();
    window.addEventListener('beforeunload', () => this.ws && this.ws.close());
  }

  connect() {
    if (!WS_URL) return;
    this.ws = new window.WebSocket(WS_URL);
    this.ws.onopen = () => {
      while (this.queue.length) this.send(this.queue.shift());
    };
    this.ws.onerror = () => {}; // Fail silently
    this.ws.onclose = () => setTimeout(() => this.connect(), 5000); // Retry
  }

  track(event, data) {
    if (!this.enabled) return;
    const payload = {
      event,
      data,
      timestamp: Date.now(),
      user_id: this.getUserId(),
      session_id: this.getSessionId()
    };
    this.send(payload);
  }

  send(payload) {
    try {
      const json = JSON.stringify(payload);
      if (this.ws && this.ws.readyState === 1) {
        this.ws.send(json);
      } else {
        this.queue.push(payload);
      }
    } catch (e) {
      // Fail silently
    }
  }

  getUserId() {
    // Implement user ID retrieval (e.g., from auth)
    return window.localStorage.getItem('user_id') || null;
  }

  getSessionId() {
    let sid = window.sessionStorage.getItem('session_id');
    if (!sid) {
      sid = Math.random().toString(36).slice(2) + Date.now();
      window.sessionStorage.setItem('session_id', sid);
    }
    return sid;
  }

  // Add testability
  _isConnected() {
    return this.ws && this.ws.readyState === 1;
  }
  _getQueueLength() {
    return this.queue.length;
  }
}

// Feature flag export
export const Analytics = new ZenBonsaiAnalytics();
export default Analytics;

// For testing
export { ZenBonsaiAnalytics };
