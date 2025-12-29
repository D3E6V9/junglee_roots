require('dotenv').config();
const { initializeTransporter } = require('./emailService');
(async () => {
  try {
    const transporter = initializeTransporter();
    if (!transporter) {
      console.error('Transporter not initialized. Check EMAIL_USER and EMAIL_PASSWORD in .env');
      process.exit(1);
    }

    // Verify transporter
    transporter.verify((err, success) => {
      if (err) {
        console.error('Transporter verification failed:', err && err.message ? err.message : err);
        process.exit(1);
      } else {
        console.log('Transporter verified OK');
        process.exit(0);
      }
    });
  } catch (e) {
    console.error('Test failed:', e.message || e);
    process.exit(1);
  }
})();
