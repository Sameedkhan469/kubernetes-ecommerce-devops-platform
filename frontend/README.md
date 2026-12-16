# SameedOps Storefront

React + TypeScript + Vite storefront for the SameedOps E-Commerce Microservices Platform.

## Local development

Copy `.env.example` to `.env.local` (or create it with the local API URL), then run:

```bash
npm install
npm run dev
```

Open the URL printed by Vite (usually http://localhost:5173).

The local frontend uses the backend API Gateway at `http://localhost:4000`. Browser account requests include credentials so the HTTP-only session cookie can be used across the local frontend and gateway ports.

## Production build

```bash
npm run build
npm run preview
```

## Current capabilities

- Responsive premium electronics storefront
- Product search, category filtering and sorting
- Product quick-view modal
- Cart drawer with quantity updates and subtotal
- Wishlist toggles
- Customer registration and login through the User Service
- Server-backed customer profile and saved delivery addresses
- PostgreSQL-backed server sessions through HTTP-only cookies
- Newsletter demo interaction
- INR display formatting
- Hosted demonstration product imagery

## Still demonstration-only

Product catalogue, cart and wishlist are currently frontend demonstration state. Order history, checkout, order confirmation and the admin preview remain local demonstrations until the corresponding backend microservices are implemented and connected. Checkout intentionally does not collect card numbers, CVVs or banking credentials and does not claim that payment has been completed.

## Configuration

See `.env.example` for the local API Gateway URL. For a deployed environment, set `VITE_API_GATEWAY_URL` to the deployed API Gateway origin. Configure the gateway's allowed CORS origin and secure cookies/HTTPS for production.
