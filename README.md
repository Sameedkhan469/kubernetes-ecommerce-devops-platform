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
- Customer account, profile, saved address and order-history prototype
- Demo checkout, order confirmation and admin preview
- Browser-local demo state; not connected to secure backend persistence yet

### Backend foundation
- API Gateway built with Node.js, TypeScript and Express
- Routes prepared for User, Product, Order, Payment, Inventory and Notification services
- CORS, Helmet security headers, request logging and rate limiting
- Backend service communication will use HTTP APIs
- PostgreSQL is the only application data store and local infrastructure dependency

The downstream microservices' business APIs, database schemas and integration tests are the next backend implementation milestones. Payment is a demo-only integration boundary; no real payment information is collected or processed.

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

For this learning project, all services use one local PostgreSQL server with service-owned schemas. This keeps local setup simple while maintaining clear ownership boundaries. Each service must access only its own schema; other services obtain data through that service's API. A production deployment can move services to separate database instances later.

## Run the frontend

```bash
cd frontend
npm install
npm run dev
```

## Run the backend and database

```bash
cd backend
```

Copy `.env.example` to `.env`, review the local development values, then start PostgreSQL:

```bash
docker compose up -d
npm install
npm run dev:gateway
```

Check the gateway at `http://localhost:4000/health`.

The gateway's health endpoint checks the gateway process only. Downstream routes return HTTP 503 until their respective service processes are implemented and started.

## CI

GitHub Actions workflows build the frontend and the API Gateway TypeScript project. See the Actions tab for build results.

## Development branch

All ongoing project development is committed directly to `main`.
