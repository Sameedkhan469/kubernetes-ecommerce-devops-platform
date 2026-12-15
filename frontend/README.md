# SameedOps Storefront

React + TypeScript + Vite storefront for the SameedOps E-Commerce Microservices Platform.

## Local development

    npm install
    npm run dev

Open the URL printed by Vite (usually http://localhost:5173).

## Production build

    npm run build
    npm run preview

## Current capabilities

- Responsive premium electronics storefront
- Product search, category filtering and sorting
- Product quick-view modal
- Cart drawer with quantity updates and subtotal
- Wishlist toggles
- Newsletter demo interaction
- INR display formatting
- Hosted demonstration product imagery

## Not yet connected

Catalogue, cart and wishlist are frontend demonstration state only. User accounts, inventory, orders, notifications and payment processing require backend services. Checkout intentionally does not collect card numbers, CVVs or banking credentials and does not claim that payment has been completed.

## Configuration

See frontend/.env.example for the future API Gateway URL setting. No backend API is required to run the current storefront.
