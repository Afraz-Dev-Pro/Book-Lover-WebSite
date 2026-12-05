# Deployment Guide

This app uses GitHub for source control and CI, Supabase for authentication and private data, and Vercel for hosting.

## 1. Connect GitHub

1. Push the project to `Afraz-Dev-Pro/Book-Lover-WebSite` on the `main` branch.
2. In GitHub, open **Settings → Secrets and variables → Actions** and add repository secrets named `SUPABASE_URL` and `SUPABASE_ANON_KEY`. The keep-alive workflow uses these secrets to call the Supabase RPC every three days; use the project URL and the public anon key.
3. The `CI` workflow runs on every push to `main`. Its checks install the lockfile dependencies, type-check the app, and build it.

## 2. Configure Supabase

1. Create a Supabase project and copy its **Project URL** and **anon/public key** from **Project Settings → API**.
2. Open **SQL Editor → New query** in the Supabase dashboard.
3. Copy the complete contents of [`supabase/schema.sql`](supabase/schema.sql) into the query and run it. This creates the tables, owner-scoped Row-Level Security policies, private `story-assets` bucket, and `keep_alive_ping()` RPC.
4. In Supabase Authentication settings, configure the sign-in providers and site/redirect URLs you plan to use.

## 3. Deploy with Vercel

1. In Vercel, choose **Add New → Project**, connect the GitHub account, and import `Afraz-Dev-Pro/Book-Lover-WebSite`.
2. Keep the detected Vite settings: install command `npm install`, build command `npm run build`, and output directory `dist`.
3. Add these environment variables for **Production**, **Preview**, and **Development** as needed:
   - `VITE_SUPABASE_URL` — the Supabase Project URL.
   - `VITE_SUPABASE_ANON_KEY` — the Supabase anon/public key.
4. Deploy. Vercel will build the `main` branch and deploy subsequent pushes automatically. The included `vercel.json` rewrites app routes to `index.html`.

The Supabase anon/public key is intended for browser use and must be protected by the schema's RLS policies. Never put a Supabase service-role key in a `VITE_` variable or the client app.
