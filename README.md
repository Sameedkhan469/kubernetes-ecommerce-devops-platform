# SameedOps — E-Commerce Microservices Platform

SameedOps is a learning and portfolio project demonstrating an e-commerce storefront backed by independently deployable Node.js microservices.

## Architecture

The project has three top-level parts: **Frontend**, **Backend** and **PostgreSQL**. The backend contains an API Gateway and six business services. See docs/architecture.md.

## Current capabilities

### Frontend
- Responsive React + TypeScript storefront with search, categories, filters, sorting, cart and wishlist.
- Customer registration/login, profiles and saved addresses use backend APIs and PostgreSQL.
- Product catalogue loads from Product Service.
- Checkout creates backend orders and order history is retrieved from PostgreSQL.

### Backend
- API Gateway with CORS, security headers, rate limiting and service routing.
- User Service: bcrypt password hashing, PostgreSQL-backed HTTP-only sessions, profiles and addresses.
- Product Service: seeded product catalogue, lookup, search and pagination.
- Inventory Service: stock lookup and transactional reservations.
- Order Service: authenticated checkout, server-side pricing and persistent order history.
- Payment Service: demo payment attempts only; no real payments.
- Notification Service: in-app notification persistence.

## Local development

Copy backend/.env.example to backend/.env. Set a private SESSION_SECRET (at least 32 characters) and a private SERVICE_AUTH_TOKEN.

~~~bash
cd backend
docker compose up -d
npm install
~~~

Run each backend service in a separate terminal from backend/:

~~~bash
npm run dev:gateway
npm run dev:user
npm run dev:product
npm run dev:order
npm run dev:payment
npm run dev:inventory
npm run dev:notification
~~~

For the frontend, copy frontend/.env.example to frontend/.env.local, then run:

~~~bash
cd frontend
npm install
npm run dev
~~~

Open http://localhost:5173. The frontend calls http://localhost:4000/api.

## Health checks

Gateway: http://localhost:4000/health. Microservices: ports 4001–4006 at /health.

## Demo boundaries

The payment service records Cash on Delivery and demo online-payment attempts only. No payment provider is contacted and no card, CVV, banking or UPI credentials are collected. Notifications are in-app database records; SMTP/SMS delivery is not configured. The admin preview is not a production admin console. Configure HTTPS, private deployment secrets, restricted internal networking and a reviewed payment provider before real commerce use.

## CI

GitHub Actions builds the frontend and all backend TypeScript workspaces.
