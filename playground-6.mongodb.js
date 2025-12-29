/* global use, db */
// MongoDB Playground
// Use Ctrl+Space inside a snippet or a string literal to trigger completions.

// The current database to use.
use('bonsai_db');

// Drop the old index if it exists
try {
  db.getCollection('users').dropIndex('username_1');
} catch (e) {
  // Ignore if index does not exist
}

// Create a new unique, sparse index on username
db.getCollection('users')
  .createIndex(
    { username: 1 },
    { unique: true, sparse: true, name: 'username_1' }
  );
