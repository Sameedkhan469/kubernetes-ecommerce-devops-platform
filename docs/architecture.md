# SameedOps Architecture

## Three main parts

SameedOps has only three top-level parts:

1. Frontend
2. Backend (made up of microservices)
3. PostgreSQL database

The API Gateway is a component of the backend. The individual business services are also components of the backend.

## High-level request flow

```mermaid
flowchart TD
  Browser[React Frontend] --> Gateway[Backend API Gateway]
  Gateway --> User[User Service]
  Gateway --> Product[Product Service]
  Gateway --> Order[Order Service]
  Gateway --> Payment[Payment Service]
  Gateway --> Inventory[Inventory Service]
  Gateway --> Notify[Notification Service]
  User --> DB[(PostgreSQL)]
  Product --> DB
  Order --> DB
  Payment --> DB
  Inventory --> DB
  Notify --> DB
```

The browser calls the API Gateway. The gateway forwards each request to the correct service. Services communicate with one another through HTTP APIs when a workflow requires it. Services do not access another service's tables directly.

## Backend service responsibilities

| Service | Responsibility |
|---|---|
| API Gateway | Single frontend entry point and request routing |
| User Service | Customer registration, login, profile and saved addresses |
| Product Service | Product catalogue, categories and product queries |
| Order Service | Order creation, order lifecycle and order history |
| Payment Service | Demo payment-attempt records and provider integration boundary |
| Inventory Service | Stock availability and reservation |
| Notification Service | Order-related customer notifications |

## Database approach

- PostgreSQL is the only database technology in the initial project.
- A single local PostgreSQL server keeps development setup straightforward.
- Each microservice owns its own PostgreSQL schema and is responsible for that schema's tables.
- A service must not read or write another service's tables directly. It must call the owning service's HTTP API.
- The database is not exposed to the browser. Only backend services connect to it.
- Separate database instances can be introduced for individual services when the project needs independent scaling or stronger isolation.

## Service communication

- Frontend to backend: HTTP requests to the API Gateway.
- API Gateway to microservices: HTTP proxy requests.
- Microservice to microservice: direct HTTP API calls where needed.
- No message broker or cache is included in the initial architecture.

## Local ports

| Component | Local port |
|---|---:|
| React + Vite | 5173 |
| API Gateway | 4000 |
| User Service | 4001 |
| Product Service | 4002 |
| Order Service | 4003 |
| Payment Service | 4004 |
| Inventory Service | 4005 |
| Notification Service | 4006 |
| PostgreSQL | 5432 |

## Security boundaries

- The browser must call the API Gateway, not connect directly to the database or internal services.
- Authentication and authorization will be implemented in the backend; frontend-only account state is currently a prototype.
- Database credentials must be kept in local environment files or deployment secrets, never committed to Git.
- Payment card data and banking passwords must not be collected by this demo application.
- Internal services and the database should not be publicly exposed.
