# API Documentation

## Authentication

- `POST /api/auth/register` — Register new user
- `POST /api/auth/login` — Login user, returns JWT
- `GET /api/auth/me` — Get current user info

## Products

- `GET /api/products` — List all products
- `GET /api/products/:id` — Get product details
- `POST /api/products` — (Admin) Create product
- `PUT /api/products/:id` — (Admin) Update product
- `DELETE /api/products/:id` — (Admin) Delete product

## Cart

- `GET /api/cart` — Get current user's cart
- `POST /api/cart` — Add item to cart
- `PUT /api/cart/:itemId` — Update item quantity
- `DELETE /api/cart/:itemId` — Remove item

## Orders

- `POST /api/orders` — Place order (checkout)
- `GET /api/orders` — Get user's orders
- `GET /api/orders/:id` — Get order details

## Admin

- `GET /api/admin/orders` — List all orders
- `GET /api/admin/users` — List all users
