# SameedOps Architecture

## High-level request flow

```mermaid
flowchart LR
  Browser[React storefront] --> Gateway[API Gateway]
  Gateway --> User[User Service]
  Gateway --> Product[Product Service]
  Gateway --> Order[Order Service]
  Gateway --> Payment[Payment Service]
  Gateway --> Inventory[Inventory Service]
  Gateway --> Notify[Notification Service]
  User --> DB[(PostgreSQL)]
  Product --> DB
  Order --> DB
  Inventory --> DB
  Payment --> DB
  Gateway -. cache path .-> Redis[(Redis)]
  Order --> MQ[(RabbitMQ)]
  Payment --> MQ
  MQ --> Notify
```

The diagram shows the target architecture. The API Gateway and local infrastructure configuration are the first implementation milestone; downstream service business logic is being added incrementally.

## Service responsibilities

| Component | Responsibility |
|---|---|
| API Gateway | Single frontend entry point, request routing, CORS, security headers and rate limiting |
| User Service | Registration, login, profile and saved addresses |
| Product Service | Product catalogue, category and product queries |
| Order Service | Order lifecycle and order history |
| Payment Service | Payment attempt records and provider integration boundary |
| Inventory Service | Stock availability and reservation |
| Notification Service | Consumes order events and sends order notifications |

## Data and messaging

- PostgreSQL is the source of truth for durable business data.
- Redis is intended for cache and short-lived data, not the source of truth for orders.
- RabbitMQ carries asynchronous domain events, for example `orders.created`.
- Services own their data and communicate over versioned HTTP APIs or asynchronous events.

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
| Redis | 6379 |
| RabbitMQ AMQP | 5672 |
| RabbitMQ Management | 15672 |

## Security boundaries

- The browser must call the API Gateway, not connect directly to databases or internal services.
- Authentication and authorization belong in the backend; frontend-only account state is a prototype.
- Production secrets must come from a secret manager or deployment secrets, never from Git.
- Payment card data and banking passwords must not be collected by this demo application.
- Network policies and authentication between services will be added before production deployment.
