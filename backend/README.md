# SameedOps Backend

Backend workspace for the SameedOps E-Commerce Microservices Platform.

## Architecture

The React storefront talks only to the API Gateway. The gateway forwards requests to independently deployable services:

- User Service — customer registration, login, profile and addresses
- Product Service — product catalogue and categories
- Order Service — order creation and order history
- Payment Service — payment orchestration; currently demo-only
- Inventory Service — stock availability and reservations
- Notification Service — order event notifications

Infrastructure dependencies for local development:

- PostgreSQL — durable relational data
- Redis — caching and short-lived data
- RabbitMQ — asynchronous event messaging

## Local development

1. Copy `.env.example` to `.env` and adjust local development values.
2. Start the infrastructure:

   ```bash
   docker compose up -d
   ```

3. Install dependencies and start the API Gateway:

   ```bash
   npm install
   npm run dev:gateway
   ```

4. Check `http://localhost:4000/health`.

The gateway routes are configured for service containers or local processes. Until the downstream services are implemented and started, proxied business routes will return a service-unavailable response. The health endpoint only confirms that the gateway process is running; it does not claim that all services are ready.

## Important

This is the backend foundation milestone. Database schemas, secure authentication, business APIs, event publishing/consumption and integration tests are implemented in the following service milestones. Do not expose the local infrastructure ports publicly. The demo payment service will never collect real card or banking credentials.
