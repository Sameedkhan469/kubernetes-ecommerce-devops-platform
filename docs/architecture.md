# SameedOps Architecture

## Three top-level parts
1. Frontend — React, TypeScript and Vite.
2. Backend — API Gateway and independent Node.js/Express microservices.
3. Database — PostgreSQL, with a schema owned by each service.

## Request flow

~~~mermaid
flowchart TD
  Browser[React Frontend] --> Gateway[API Gateway :4000]
  Gateway --> User[User Service :4001]
  Gateway --> Product[Product Service :4002]
  Gateway --> Order[Order Service :4003]
  Gateway --> Payment[Payment Service :4004]
  Gateway --> Inventory[Inventory Service :4005]
  Gateway --> Notify[Notification Service :4006]
  User --> DB[(PostgreSQL :5432)]
  Product --> DB
  Order --> DB
  Payment --> DB
  Inventory --> DB
  Notify --> DB
  Order -. HTTP .-> User
  Order -. HTTP .-> Product
  Order -. internal HTTP .-> Inventory
  Order -. internal HTTP .-> Payment
  Order -. internal HTTP .-> Notify
~~~

## Service responsibilities
| Service | Responsibility |
|---|---|
| API Gateway | Single browser entry point, CORS, rate limits and routing |
| User Service | Customers, bcrypt password hashes, server sessions and saved addresses |
| Product Service | Product catalogue, categories, images and prices |
| Order Service | Customer orders, item/address snapshots and order history |
| Payment Service | Demo payment attempts and provider integration boundary |
| Inventory Service | Stock quantities and transactional reservations |
| Notification Service | In-app notifications and read status |

## Checkout flow
1. Browser submits saved address ID, product IDs and quantities to the Gateway.
2. Order Service verifies the session with User Service and checks address ownership.
3. Order Service obtains authoritative product prices from Product Service and calculates delivery fees.
4. Order Service asks Inventory Service to reserve stock.
5. Order Service asks Payment Service to record a demo payment attempt. No payment provider is contacted.
6. Order Service stores the order and immutable line/address snapshots in its own schema.
7. Inventory reservation is committed and Notification Service records an in-app order notification.
8. Customer retrieves order history through the authenticated Order Service API.

## Database boundaries
- PostgreSQL is the only database technology in this initial version.
- Each service creates and owns its schema and tables.
- The browser never connects to PostgreSQL.
- Services do not query tables owned by another service; they use its HTTP API.
- A single PostgreSQL server keeps local development simple.

## Local ports
| Component | Port |
|---|---:|
| Frontend | 5173 |
| API Gateway | 4000 |
| User Service | 4001 |
| Product Service | 4002 |
| Order Service | 4003 |
| Payment Service | 4004 |
| Inventory Service | 4005 |
| Notification Service | 4006 |
| PostgreSQL | 5432 |

## Security boundaries
- Browser traffic goes through the Gateway.
- User authentication uses PostgreSQL-backed HTTP-only sessions; JWT is not used.
- Order and Notification endpoints verify sessions through User Service.
- Internal write operations require SERVICE_AUTH_TOKEN; use a private secret in deployment.
- The demo payment service deliberately does not collect or process card or banking credentials.
