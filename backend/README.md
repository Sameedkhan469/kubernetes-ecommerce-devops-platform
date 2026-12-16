# SameedOps Backend

Node.js, TypeScript and Express workspace. The API Gateway is the browser entry point and each microservice owns its PostgreSQL schema.

## Services and ports

| Service | Port | Responsibility |
|---|---:|---|
| API Gateway | 4000 | Browser API routing |
| User Service | 4001 | Registration, sessions, profiles and addresses |
| Product Service | 4002 | Product catalogue and search |
| Order Service | 4003 | Authenticated checkout and order history |
| Payment Service | 4004 | Demo payment-attempt records only |
| Inventory Service | 4005 | Stock lookup and reservations |
| Notification Service | 4006 | In-app customer notifications |

## Local setup

1. Copy .env.example to .env. Set a private SESSION_SECRET containing at least 32 characters and a private SERVICE_AUTH_TOKEN.
2. Start PostgreSQL: \`docker compose up -d\`.
3. Install dependencies: \`npm install\`.
4. Start the Gateway and each service in separate terminals from backend/:

~~~bash
npm run dev:gateway
npm run dev:user
npm run dev:product
npm run dev:order
npm run dev:payment
npm run dev:inventory
npm run dev:notification
~~~

The frontend calls http://localhost:4000/api and sends requests with credentials: include to use the HTTP-only session cookie.

## Security and payment scope

- Browser traffic goes through the API Gateway.
- Passwords are stored as bcrypt hashes; login uses PostgreSQL-backed server sessions.
- Internal inventory, payment and notification writes require SERVICE_AUTH_TOKEN.
- Order and Notification Services verify the customer by asking User Service to validate the incoming session cookie.
- Product prices and delivery fees are calculated server-side.
- Payment Service stores an attempt record only. It does not collect card numbers, CVVs, banking passwords or UPI credentials and does not contact a payment provider.
- Never commit .env, session secrets, database passwords or service tokens.
