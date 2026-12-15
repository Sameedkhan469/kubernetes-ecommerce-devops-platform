# SameedOps – E-Commerce Microservices Platform

SameedOps is a cloud-native e-commerce portfolio project built to demonstrate full-stack engineering and DevOps practices.

**Project owner:** Sameed Khan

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
- Central routing to User, Product, Order, Payment, Inventory and Notification service endpoints
- CORS, Helmet security headers, request logging and rate limiting
- Docker Compose configuration for PostgreSQL, Redis and RabbitMQ
- Architecture and local development documentation

The downstream microservices' business APIs, secure authentication, database schemas, message publishing/consuming and integration tests are the next backend implementation milestones. Payment is a demo-only integration boundary; no real payment information is collected or processed.

## Technology roadmap

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Node.js, TypeScript, Express |
| API entry point | API Gateway |
| Data store | PostgreSQL |
| Cache | Redis |
| Messaging | RabbitMQ |
| Containers | Docker |
| Orchestration | Kubernetes / AWS EKS |
| Infrastructure as Code | Terraform |
| CI/CD | GitHub Actions |
| GitOps | ArgoCD |
| Monitoring | Prometheus and Grafana |

## Run the frontend

```bash
cd frontend
npm install
npm run dev
```

## Run backend infrastructure and API Gateway

```bash
cd backend
```

Copy `.env.example` to `.env`, review the development-only values, then start local dependencies:

```bash
docker compose up -d
npm install
npm run dev:gateway
```

Check the gateway at `http://localhost:4000/health`.

The gateway's health endpoint checks the gateway process only. Downstream routes return HTTP 503 until their respective service processes are implemented and started.

## CI

GitHub Actions workflows build the frontend and the API Gateway TypeScript project. See the Actions tab for build results.

## Repository development branch

`frontend-v0`
