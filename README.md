# Padmaja Aqua — Feeds & Needs

Responsive aquaculture e-commerce storefront built with Next.js, Supabase and Vercel.

## Features
- Product catalogue with categories, search, specifications, INR pricing and live inventory.
- Dedicated Supabase email/password sign-in and account creation, with email-confirmation resend.
- Customer delivery addresses and order history.
- Separate order-history and package-tracking pages, with a clearly labeled one-minute simulated delivery timeline for demos.
- Database-side checkout with server-validated prices, stock checks and atomic inventory decrement.
- Cash-on-delivery orders.
- Admin product creation and order-status management (requires an admin role).
- Row Level Security on all exposed application tables.

## Stack
- Next.js 16 / React 19 / TypeScript
- Supabase Postgres, Auth and RLS
- Vercel Git deployments

## Local development
1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and fill in values from the existing Vercel and Razorpay test configuration.
3. Run `npm run dev` and open `http://localhost:3000`.

## Environment
Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` using the existing Supabase project URL and publishable key. Never expose a service-role key in browser code.

## First administrator
1. Create an account through the storefront.
2. In Supabase SQL editor, promote the intended account by its exact email after verifying it:

```sql
update public.profiles p
set role = 'admin'
from auth.users u
where p.id = u.id and u.email = 'YOUR_VERIFIED_ADMIN_EMAIL';
```

Do not expose admin role assignment to the public client.

## Payments
Cash on delivery and Razorpay test checkout are implemented. Set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` to the existing test credentials in local or Vercel environment settings. The secret is server-only: never use a `NEXT_PUBLIC_*` name or commit its value. This project must remain in Razorpay test mode.

## Demo catalogue
The catalogue content and prices are illustrative references. Confirm product names, feed specifications, pack sizes, stock and prices with Padmaja Aqua before accepting real customer orders. The hero uses a text-only layout. Product-card and product-detail photos are illustrative aquaculture imagery, not Padmaja product packaging.

## Product photo credits
- [Herman Gunawan — shrimp pond with aerator](https://commons.wikimedia.org/wiki/File:Shrimp_pond_with_aerator.jpg), CC BY-SA 3.0.
- [Narek75 — fish feed pellets](https://commons.wikimedia.org/wiki/File:Fish_Feed_Pellets.jpg) and [fish-farm water sampling](https://commons.wikimedia.org/wiki/File:Taking_Water_Samples_from_the_Fish_Farm.jpg), CC BY-SA 4.0.
