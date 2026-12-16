# SameedOps — E-Commerce Microservices Platform

SameedOps is a learning and portfolio project demonstrating an e-commerce storefront backed by independently deployable Node.js microservices.

## Architecture
The project has three top-level parts: **Frontend**, **Backend** and **PostgreSQL**. The backend contains an API Gateway and six business services. See docs/architecture.md.

## Features
- Responsive React + TypeScript storefront with product catalogue, search, filters, cart and wishlist.
- Customer registration/login, profile and saved addresses through User Service and PostgreSQL-backed sessions.
- Product catalogue loaded from Product Service.
- Authenticated checkout with server-side pricing and saved order history.
- Inventory reservations and in-app order notifications.
- Demo-only payment attempt records; no real payment processing.

## Local development
### Backend option A — run the full backend with Docker Compose
Copy backend/.env.example to backend/.env. Set POSTGRES_PASSWORD, SESSION_SECRET (at least 32 characters) and SERVICE_AUTH_TOKEN to private random values. Never commit backend/.env.

From backend/:
~~~bash
docker compose up --build -d
docker compose ps
~~~
This starts PostgreSQL, the API Gateway and all six backend services in containers.

### Backend option B — run services directly from Node.js
Use this mode when you want to run the API processes in VS Code terminals. Stop any already running backend containers first.

From backend/:
~~~bash
docker compose up -d postgres
npm install
~~~
Then open a separate terminal for each command, all from backend/:
~~~bash
npm run dev:gateway
npm run dev:user
npm run dev:product
npm run dev:order
npm run dev:payment
npm run dev:inventory
npm run dev:notification
~~~

### Frontend
Copy frontend/.env.example to frontend/.env.local if you need a custom Gateway URL, then from frontend/:
~~~bash
npm install
npm run dev
~~~
Open http://localhost:5173. The frontend calls http://localhost:4000/api by default.

## Health checks
- Gateway: http://localhost:4000/health
- User: http://localhost:4001/health
- Product: http://localhost:4002/health
- Order: http://localhost:4003/health
- Payment: http://localhost:4004/health
- Inventory: http://localhost:4005/health
- Notification: http://localhost:4006/health

## Payment and notification boundaries
Payment Service stores Cash on Delivery and demo online-payment attempt records only. It does not contact a provider or collect card, CVV, banking or UPI credentials. Notifications are in-app database records; SMTP/SMS delivery is not configured. The admin preview is not a production admin console.

## Containers and Kubernetes
See DEPLOYMENT.md for image build/push commands, the full Docker Compose stack, and Kubernetes templates. Replace registry/domain placeholders and create real secrets before deployment.

## CI
GitHub Actions builds the frontend and all backend TypeScript workspaces.