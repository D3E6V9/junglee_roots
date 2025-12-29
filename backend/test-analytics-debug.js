const mongoose = require('mongoose');
const mongoURI = 'mongodb+srv://devrajnp369:feHjP72E0WCNxZ2C@cluster0.s6fo1pv.mongodb.net/bonsai_db?retryWrites=true&w=majority';

(async () => {
  try {
    await mongoose.connect(mongoURI);
    const Order = require('./models/mongodb/Order');
    
    console.log('📊 Sample Orders - Payment & Status:');
    const samples = await Order.find().limit(5).lean();
    samples.forEach((o, i) => {
      console.log(`Order ${i+1}:`, {
        id: o._id.toString().slice(-6),
        paymentStatus: o.paymentStatus,
        status: o.status,
        totalAmount: o.totalAmount || o.total,
        itemsCount: o.items?.length || 0
      });
    });
    
    console.log('\n📈 Payment Status Distribution:');
    const dist = await Order.aggregate([
      { $group: { _id: '$paymentStatus', count: { $sum: 1 } } }
    ]);
    console.log(JSON.stringify(dist, null, 2));
    
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
})();
