# Sadik Exchange — starter project

This is the first visual prototype for Sadik Exchange. It includes:
- Responsive customer landing page and buy/sell order preview
- Asset list: USDT, BTC, ETH, PI, ITL, MEC
- NGN and USD currency choices
- Admin dashboard preview
- Initial Supabase database schema

## Important status
This is a **front-end prototype**, not a live exchange. The current order form does not save or submit orders. The admin preview has no real login and must not be treated as secure. Do not collect identity documents, deposits, wallet keys, or customer funds with this version.

## Run locally
Open `index.html` in a browser, or serve this folder with any static web server.

## Next implementation steps
1. Create a Supabase project and configure Auth.
2. Add a server-side admin role table and strict RLS policies.
3. Deploy a Cloudflare Worker for order creation and admin-only rate/status updates.
4. Enforce KYC approval on the server before enabling trades.
5. Calculate the 0.5% fee server-side; never trust totals supplied by the browser.
6. Add audited payment and wallet settlement procedures before handling real funds.
7. Configure the domain and HTTPS.

## Suggested deployment
- Frontend: Cloudflare Pages
- API: Cloudflare Workers
- Database/Auth: Supabase
- Source control: GitHub

The SQL file is a starting schema and requires a security review before production use.
