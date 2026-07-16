# Deployment Guide

## Frontend

1. Configure production environment variables.
2. Run `npm run build`.
3. Deploy the `dist` output to a static host.
4. Configure SPA fallback to `index.html`.

## Supabase

1. Apply migrations in order.
2. Enable and review RLS.
3. Configure Auth redirect URLs.
4. Configure Storage buckets and policies before enabling candidate photos or event banners.
5. Keep service-role keys only in secure server environments or Supabase Edge Functions.

## Post-Deployment Checks

- Login works.
- Inactive users are denied.
- Attendance encoder cannot access admin-only modules.
- Anonymous users cannot query employee, attendance, vote, or credential data.
