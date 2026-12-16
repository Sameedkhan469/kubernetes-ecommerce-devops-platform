# SameedOps – E-Commerce Microservices Platform

SameedOps is a cloud-native e-commerce portfolio project built to demonstrate full-stack engineering and DevOps practices.

**Project owner:** Sameed Khan

## Architecture: three main parts

1. **Frontend** — React + TypeScript storefront used by customers and administrators.
2. **Backend** — Node.js + TypeScript microservices behind one API Gateway.
3. **Database** — PostgreSQL for persistent application data.

The microservices are separate services inside the backend, not a fourth application layer. The frontend calls the API Gateway; the gateway forwards each request to the appropriate backend service. Backend services own their data areas in PostgreSQL.

## Current implementation status

### Frontend
- React + TypeScript + Vite
- Responsive e-commerce storefront
- Product catalogue, search, category/brand/price/rating filters and sorting
- Product details, cart and wishlist
- Customer registration/login, profile and saved addresses connected to the User Service
- PostgreSQL-backed server sessions via HTTP-only cookies
- Demo order history, checkout, order confirmation and admin preview remain browser-local

### Backend
- API Gateway built with Node.js, TypeScript and Express
- User Service implemented with registration, login/logout, profile and address APIs
- Server-side login sessions stored in PostgreSQL; no JWT
- Password hashing with bcrypt, input validation, login rate limiting and HTTP-only session cookies
- PostgreSQL `user_service` schema for customer, address and session records
- Gateway routes prepared for Product, Order, Payment, Inventory and Notification services
- Payment remains a demo-only integration boundary; no real payment information is collected or processed

## Technology stack

| Part | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Node.js, TypeScript, Express |
| Backend request entry | API Gateway |
| Microservices | User, Product, Order, Payment, Inventory, Notification |
| Service communication | HTTP / REST |
| Database | PostgreSQL |
| Local containers | Docker |
| Orchestration | Kubernetes / AWS EKS |
| Infrastructure as Code | Terraform |
| CI/CD | GitHub Actions |
| GitOps | ArgoCD |
| Monitoring | Prometheus and Grafana |

For this learning project, all services use one local PostgreSQL server with service-owned schemas. Each service must access only its own schema; other services obtain data through that service's API. A production deployment can move services to separate database instances later.

## Run the frontend

Copy `frontend/.env.example` to `frontend/.env.local`, then:

```bash
cd frontend
npm install
npm run dev
```

## Run the backend and database

Open a terminal in `backend/`. Copy `.env.example` to `.env` and set a private `SESSION_SECRET` with at least 32 characters.

Start PostgreSQL:

```bash
docker compose up -d
```

Install backend workspace dependencies:

```bash
npm install
```

Start the API Gateway in one terminal:

```bash
npm run dev:gateway
```

Start the User Service in a second terminal:

```bash
npm run dev:user
```

Gateway health: `http://localhost:4000/health`

User Service health: `http://localhost:4001/health`

User endpoints are exposed through `http://localhost:4000/api/users`. The frontend sends browser requests with `credentials: 'include'` to use the session cookie. Other business service routes return HTTP 503 until those services are implemented.

## CI

GitHub Actions builds the frontend, API Gateway and implemented User Service TypeScript projects. See the Actions tab for build results.

## Development branch

All ongoing project development is committed directly to `main`.
