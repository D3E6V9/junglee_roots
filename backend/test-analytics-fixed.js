const { getMonthlyRevenueTrend, getOrderStatusDistribution } = require('./services/analyticsService');
const mongoose = require('mongoose');

mongoose.connect('mongodb+srv://devrajnp369:feHjP72E0WCNxZ2C@cluster0.s6fo1pv.mongodb.net/bonsai_db?retryWrites=true&w=majority').then(async () => {
  const revenue = await getMonthlyRevenueTrend(12);
  const status = await getOrderStatusDistribution(12);
  
  console.log('📈 Monthly Revenue (should show real data now):');
  if (revenue.length > 0) {
    revenue.forEach(r => console.log('  ', r.month, '- Rs.', r.revenue, '(' + r.ordersCount + ' orders)'));
  } else {
    console.log('   (No data)');
  }
  
  console.log('\n📋 Order Status:');
  status.data.forEach(s => console.log('  ', s.label + ':', s.count, `(${s.percentage}%)`));
  
  process.exit(0);
}).catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});
