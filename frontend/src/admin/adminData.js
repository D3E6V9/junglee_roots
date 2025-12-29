// Mock admin dashboard data and update functions

export const adminStats = {
  products: 147,
  orders: 89,
  revenue: 12450,
  customers: 234,
  productChange: 12, // %
  orderChange: 8, // %
  revenueChange: 15, // %
  customerChange: 5, // %
};

export const recentActivity = [
  {
    type: 'order',
    icon: '📦',
    title: 'New order received',
    detail: 'Japanese Maple Bonsai - $285',
    time: '2 minutes ago',
    color: '#4ecdc4',
  },
  {
    type: 'product',
    icon: '🌿',
    title: 'Product added',
    detail: 'Cherry Blossom Bonsai',
    time: '15 minutes ago',
    color: '#96ceb4',
  },
  {
    type: 'customer',
    icon: '👥',
    title: 'New customer registration',
    detail: 'sarah.garden@email.com',
    time: '1 hour ago',
    color: '#45b7d1',
  },
];

// Example: update functions (simulate real-time updates)
export function addOrder(order) {
  adminStats.orders++;
  adminStats.revenue += order.amount;
  recentActivity.unshift({
    type: 'order',
    icon: '📦',
    title: 'New order received',
    detail: `${order.product} - $${order.amount}`,
    time: 'just now',
    color: '#4ecdc4',
  });
}

export function addProduct(product) {
  adminStats.products++;
  recentActivity.unshift({
    type: 'product',
    icon: '🌿',
    title: 'Product added',
    detail: product.name,
    time: 'just now',
    color: '#96ceb4',
  });
}

export function addCustomer(email) {
  adminStats.customers++;
  recentActivity.unshift({
    type: 'customer',
    icon: '👥',
    title: 'New customer registration',
    detail: email,
    time: 'just now',
    color: '#45b7d1',
  });
}
