# SameedOps Backend

The backend is made up of independently structured Node.js microservices. The frontend communicates with them through the API Gateway.

## Main parts of the project

- Frontend — React storefront (in the `frontend/` folder)
- Backend — API Gateway and business microservices (this folder)
- Database — PostgreSQL

## Microservices

- User Service — customer registration, session-based login, profile and addresses
- Product Service — product catalogue and categories
- Order Service — order creation and order history
- Payment Service — demo payment orchestration; no real payment credentials
- Inventory Service — stock availability and reservations
- Notification Service — customer order notifications

## Simple local architecture

The local setup uses one PostgreSQL server. Each service owns a separate schema and must access only its own tables. When one service needs information owned by another service, it calls that service's HTTP API.

The first implementation uses HTTP APIs and PostgreSQL only. Customer login uses server-side sessions stored in PostgreSQL; this project does not use JWT.

## Local development

1. Copy `.env.example` to `.env` and set a private `SESSION_SECRET` with at least 32 characters.
2. Start PostgreSQL:

   ```bash
   docker compose up -d
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Start the API Gateway in one terminal:

   ```bash
   npm run dev:gateway
   ```

5. Start the User Service in a second terminal:

   ```bash
   npm run dev:user
   ```

6. Check `http://localhost:4000/health` for the gateway and `http://localhost:4001/health` for the User Service.

All user routes are available through the gateway under `http://localhost:4000/api/users`. Until other downstream services are implemented and started, their proxied routes return HTTP 503.

## Important

This is a learning/portfolio implementation, not a fully production-hardened identity platform. Add CSRF protection, email verification, password reset, security monitoring and operational session policies before public production use. Do not expose the local database port publicly. The demo payment service must never collect real card or banking credentials.
