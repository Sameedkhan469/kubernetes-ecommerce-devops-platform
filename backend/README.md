# SameedOps Backend

The backend is made up of independently structured Node.js microservices. The frontend communicates with them through the API Gateway.

## Main parts of the project

- Frontend — React storefront (in the `frontend/` folder)
- Backend — API Gateway and business microservices (this folder)
- Database — PostgreSQL

## Microservices

- User Service — customer registration, login, profile and addresses
- Product Service — product catalogue and categories
- Order Service — order creation and order history
- Payment Service — demo payment orchestration; no real payment credentials
- Inventory Service — stock availability and reservations
- Notification Service — customer order notifications

## Simple local architecture

The local setup uses one PostgreSQL server. Each service will own a separate schema and must access only its own tables. When one service needs information owned by another service, it calls that service's HTTP API.

Redis and RabbitMQ are intentionally not part of this project setup. The first version uses HTTP APIs and PostgreSQL only.

## Local development

1. Copy `.env.example` to `.env` and adjust the local development values.
2. Start PostgreSQL:

   ```bash
   docker compose up -d
   ```

3. Install dependencies and start the API Gateway:

   ```bash
   npm install
   npm run dev:gateway
   ```

4. Check `http://localhost:4000/health`.

The gateway routes are prepared for local service processes. Until a downstream service is implemented and started, its proxied route returns HTTP 503. The health endpoint checks only the gateway process.

## Important

This is the backend foundation milestone. Business APIs, database schemas, backend authentication and integration tests are added as the microservices are implemented. Do not expose the local database port publicly. The demo payment service must never collect real card or banking credentials.
