# Supabase setup

## E-commerce foundation

Apply migrations in order from `supabase/migrations` to the Supabase project.

The migration creates an isolated `ecommerce` schema. It does not alter the existing `public` or `support` tables.

After applying the migration:

1. Open **Project Settings → API → Exposed schemas** in the Supabase Dashboard.
2. Add `ecommerce` to the exposed schemas and save.
3. Keep the existing `public` and `support` schema configuration unchanged.
4. Ensure the frontend uses the public anon/publishable key only. Never expose a service-role key in the browser.

The initial catalog policies allow anonymous visitors to read active categories, active products, and their images. Only accounts present in `public.admins` can manage catalog and storefront content. Customers can read their own profile and orders; order creation and payment workflows are intentionally not enabled by this foundation migration.

## Shared customer identity

`ecommerce.customer_profiles.auth_user_id` references the same Supabase Auth user used by the CRM. Its optional `support_customer_id` references the existing `support.customers` record.

The CRM customer API currently authorizes ticket access by looking up `support.customers.auth_user_id`. Therefore, a customer must be provisioned and linked in that existing CRM table before ticket endpoints will authorize them. This migration deliberately does not write to or change the existing `support` schema; the trusted customer-onboarding/linking flow is a separate integration task.
