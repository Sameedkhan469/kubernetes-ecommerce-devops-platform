# SameedOps Frontend

React + TypeScript + Vite storefront for the SameedOps e-commerce microservices project.

## Features
- Responsive storefront with product cards, details, categories, search, filters, sorting, cart and wishlist.
- Product catalogue loads from Product Service through the API Gateway. A bundled catalogue remains available as a fallback when the backend is offline.
- Customer registration/login, profile and saved addresses use the User Service and PostgreSQL-backed server sessions.
- Checkout submits product IDs, quantities and a saved address to Order Service. The backend rechecks product prices, reserves inventory, saves order history and creates an in-app notification.
- Order history is retrieved from Order Service and persists in PostgreSQL.

## Local development
Copy .env.example to .env.local if you need a non-default API Gateway URL. Then:

~~~bash
npm install
npm run dev
~~~

Open http://localhost:5173. By default the frontend calls http://localhost:4000/api.

## Important boundaries
- Payment options are demo records only. No real payment is processed and no card, banking or UPI credentials are collected.
- Notifications are stored in-app; email and SMS delivery are not configured.
- The admin preview is not a production admin console.