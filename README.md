# Zen Bonsai E-Commerce Website

A modern, responsive e-commerce site for bonsai products, featuring a beautiful UI/UX, shopping cart, authentication, and purchase flow.

## Features

- User registration, login, and authentication
- Product catalog with detailed bonsai collections
- Shopping cart and checkout system
- Order history for users
- Responsive, animated design
- Admin panel for product/order management (optional)

## Technologies

- Frontend: HTML5, CSS3, JavaScript (or React/Vue/Angular)
- Backend: Node.js, Express
- Database: MongoDB (default, can use PostgreSQL/MySQL)
- Authentication: JWT
- Payment: Stripe (or mock)
- Environment config: dotenv

## Setup

### 1. Clone the repository

```sh
git clone <your-repo-url>
cd Bonsai_site
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in your values.

### 3. Install dependencies

#### Backend
```sh
cd backend
npm install
```

#### Frontend
```sh
cd frontend
npm install
```

### 4. Run the app

#### Backend
```sh
npm start
```

#### Frontend
```sh
npm start
```

### 5. Access the site

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Database Schema

See [`/docs/schema.json`](docs/schema.json) for MongoDB.

## API Documentation

See [`/docs/api.md`](docs/api.md) for all available endpoints.

## License

MIT
