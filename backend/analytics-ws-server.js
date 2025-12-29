require('dotenv').config();
const { WebSocketServer } = require('ws');
const { Pool } = require('pg');
const cron = require('node-cron');

const wss = new WebSocketServer({ port: process.env.ANALYTICS_WS_PORT || 8081 });
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

const ENABLE_ANALYTICS = process.env.ENABLE_ANALYTICS === 'true';
const WS_PATH = process.env.ANALYTICS_WS_PATH || '/analytics';

wss.on('connection', ws => {
  if (!ENABLE_ANALYTICS) {
    ws.close();
    return;
  }
  ws.on('message', async message => {
    try {
      const event = JSON.parse(message);
      // Enhanced validation & sanitization
      if (!event.event || typeof event.event !== 'string') return;
      if (!event.timestamp || isNaN(Number(event.timestamp))) return;
      const sanitized = {
        event: event.event.slice(0, 64),
        user_id: event.user_id ? String(event.user_id).slice(0, 64) : null,
        session_id: event.session_id ? String(event.session_id).slice(0, 64) : null,
        product_id: event.data?.product_id ? String(event.data.product_id).slice(0, 64) : null,
        data: event.data ? JSON.stringify(event.data) : '{}',
        timestamp: Number(event.timestamp)
      };
      // Insert into DB
      await pool.query(
        `INSERT INTO events (event_type, user_id, session_id, product_id, event_data, timestamp)
         VALUES ($1, $2, $3, $4, $5, to_timestamp($6 / 1000.0))`,
        [
          sanitized.event,
          sanitized.user_id,
          sanitized.session_id,
          sanitized.product_id,
          sanitized.data,
          sanitized.timestamp
        ]
      );
    } catch (e) {
      // Fail silently, log for debugging
      console.error('Analytics event error:', e.message);
    }
  });
});

// Rollup: Aggregate daily metrics every hour
cron.schedule('0 * * * *', async () => {
  try {
    // Example: Count events by type for today
    const res = await pool.query(`
      SELECT event_type, COUNT(*) as count
      FROM events
      WHERE timestamp >= date_trunc('day', NOW())
      GROUP BY event_type
    `);
    for (const row of res.rows) {
      await pool.query(
        `INSERT INTO daily_metrics (metric_date, metric_type, value)
         VALUES (CURRENT_DATE, $1, $2)
         ON CONFLICT (metric_date, metric_type) DO UPDATE SET value = EXCLUDED.value`,
        [row.event_type, row.count]
      );
    }
    // Product analytics rollup (views/purchases)
    const prod = await pool.query(`
      SELECT event_data->>'product_id' as product_id, event_type, COUNT(*) as count
      FROM events
      WHERE timestamp >= date_trunc('day', NOW()) AND event_type IN ('product_view', 'product_purchase')
      GROUP BY product_id, event_type
    `);
    for (const row of prod.rows) {
      if (!row.product_id) continue;
      const col = row.event_type === 'product_view' ? 'views' : 'purchases';
      await pool.query(
        `INSERT INTO product_analytics (product_id, metric_date, ${col})
         VALUES ($1, CURRENT_DATE, $2)
         ON CONFLICT (product_id, metric_date) DO UPDATE SET ${col} = EXCLUDED.${col}`,
        [row.product_id, row.count]
      );
    }
    // Log success
    console.log('Hourly rollup completed');
  } catch (err) {
    console.error('Rollup error:', err);
  }
});

// TODO: Enforce WSS in production (ensure server is behind HTTPS)

console.log('Analytics WebSocket server running on port', process.env.ANALYTICS_WS_PORT || 8081);
