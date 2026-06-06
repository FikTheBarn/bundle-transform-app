# Bundle Transform App — Shopify Cart Transform Function

A custom Shopify Cart Transform Function that restructures multi-pack product bundles at checkout. Built for stores with large SKU catalogues where customers select bundle options on the storefront and the cart needs to reflect the correct component products at checkout.

## What it does
- Intercepts the cart at checkout using Shopify's Cart Transform API
- Expands or restructures bundle line items into their component products
- Ensures warehouse receives accurate pick-and-pack information per order
- Serverless — runs entirely inside Shopify's Function runtime with no backend

## Tech stack
- Shopify Functions (cart.transform.run)
- JavaScript
- Shopify CLI

## How it works
Shopify invokes the Cart Transform Function before checkout is finalised. The Function receives the current cart, identifies bundle line items, and returns a transformed cart with the correct component breakdown. No external API calls are made — all logic runs inside Shopify's WASM runtime.

## Setup
1. Clone the repo
2. Copy `.env.example` to `.env` and fill in your values
3. Run `shopify app dev` to start local development
4. Deploy with `shopify app deploy`

## Environment variables
See `.env.example` for required configuration.
