// MongoDB script to create read-only views for AI and a least-privilege user.
// Usage: run in mongo shell or MongoDB Atlas -> Run a script, replacing <DB_NAME> and <STRONG_PASSWORD>

/*
Example (mongo shell):
  mongo "mongodb://localhost:27017/<DB_NAME>" --username <admin_user> --password <admin_pass> create_ai_views_and_user.js

Replace <DB_NAME> and <STRONG_PASSWORD> below.
*/

const DB_NAME = '<DB_NAME>'; // <-- replace with your database name
const AI_USER = 'ai_reader';
const AI_PWD = '<STRONG_PASSWORD>'; // <-- replace with a strong password

// Create views exposing only allowed fields
db = db.getSiblingDB(DB_NAME);

// Drop views if they exist (idempotent)
try { db.ai_products_view.drop(); } catch (e) {}
try { db.ai_promotions_view.drop(); } catch (e) {}
try { db.ai_sociallinks_view.drop(); } catch (e) {}

// Create product view
db.createView('ai_products_view', 'products', [
  { $project: { name:1, description:1, price:1, originalPrice:1, stock:1, status:1, featured:1, newArrival:1, onSale:1, style:1, age:1, careInstructions:1, image_url:1, primaryImageIndex:1, badges:1, category:1, notification:1, images:1, sizeOptions:1, createdAt:1, updatedAt:1 } }
]);

// Create promotions view
db.createView('ai_promotions_view', 'promotions', [
  { $project: { code:1, discount:1, description:1, active:1, expiresAt:1, createdAt:1, updatedAt:1 } }
]);

// Create social links view (assumes social-links collection name 'sociallinks' or adjust as needed)
// If your social links collection is named differently, update the source collection name below.
db.createView('ai_sociallinks_view', 'sociallinks', [
  { $project: { instagram:1, facebook:1, youtube:1, linkedin:1, tiktok:1, createdAt:1, updatedAt:1 } }
]);

// Create least-privilege user (reads only)
try {
  db.createUser({
    user: AI_USER,
    pwd: AI_PWD,
    roles: [ { role: 'read', db: DB_NAME } ]
  });
  print('Created user', AI_USER);
} catch (e) {
  print('User creation error (might already exist):', e);
}

print('AI views and user script completed.');
