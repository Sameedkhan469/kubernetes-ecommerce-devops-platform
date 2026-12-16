# SameedOps Backend

Node.js, TypeScript and Express workspace. The API Gateway is the browser entry point; each microservice owns its PostgreSQL schema.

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

## Configuration
Copy .env.example to .env. Set POSTGRES_PASSWORD, SESSION_SECRET (at least 32 characters) and SERVICE_AUTH_TOKEN to private random values. Never commit .env.

## Option A — run the backend with Docker Compose
From this backend directory:
~~~bash
docker compose up --build -d
docker compose ps
~~~
Compose starts PostgreSQL, API Gateway and all six business services. The service ports are published only on 127.0.0.1 for local testing.

## Option B — run backend services from Node.js
Use this mode for debugging in VS Code. Run PostgreSQL only in Docker, then start the individual Node processes in separate terminals:
~~~bash
docker compose up -d postgres
npm install
npm run dev:gateway
npm run dev:user
npm run dev:product
npm run dev:order
npm run dev:payment
npm run dev:inventory
npm run dev:notification
~~~
Each npm command after installation must run in its own terminal from this backend directory. Do not start duplicate processes if using the Compose option.

The frontend calls http://localhost:4000/api and sends requests with credentials: include to use the HTTP-only session cookie.

## Security and payment scope
- Browser traffic goes through the API Gateway.
- Passwords are stored as bcrypt hashes; login uses PostgreSQL-backed server sessions.
- Internal inventory, payment and notification writes require SERVICE_AUTH_TOKEN.
- Order and Notification Services verify the customer by asking User Service to validate the incoming session cookie.
- Product prices and delivery fees are calculated server-side.
- Payment Service stores an attempt record only. It does not collect payment credentials or contact a payment provider.
- Never commit .env, session secrets, database passwords or service tokens.