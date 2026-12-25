# Padmaja Aqua — Feeds & Needs

Responsive aquaculture e-commerce storefront built with Next.js, Supabase and Vercel.

## Features
- Product catalogue with categories, search, specifications, INR pricing and live inventory.
- Supabase email/password authentication and customer profiles.
- Customer delivery addresses and order history.
- Database-side checkout with server-validated prices, stock checks and atomic inventory decrement.
- Cash-on-delivery orders.
- Admin product creation and order-status management (requires an admin role).
- Row Level Security on all exposed application tables.

## Stack
- Next.js 16 / React 19 / TypeScript
- Supabase Postgres, Auth and RLS
- Vercel Git deployments

## Environment
Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` using the Supabase project URL and publishable key. Never expose a service-role key in browser code.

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
Cash on delivery is enabled. Razorpay checkout is intentionally not represented as live until merchant credentials are provided and a server-side order creation + signature verification webhook flow is deployed. Never place the Razorpay secret in a `NEXT_PUBLIC_*` variable.

## Demo catalogue
The initial product rows are demonstration catalogue content and prices. Confirm actual product names, feed specifications, pack sizes, stock and prices with Padmaja Aqua before accepting real customer orders.
