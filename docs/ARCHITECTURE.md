# Proposed Application Architecture

## Frontend

Feature-based React application:

- `app`: providers, router, theme
- `components`: shared layout and reusable UI
- `features`: domain modules for auth, employees, imports, events, attendance, voting, dashboards, reports, users, audit, and settings
- `lib`: Supabase client, query client, date/time helpers, permission helpers, Excel helpers
- `types`: shared TypeScript contracts
- `validation`: cross-feature schemas

TanStack Query owns server state. React Context is limited to authentication and lightweight global UI concerns.

## Backend

Supabase PostgreSQL owns critical business rules:

- RLS policies enforce access.
- RPC functions enforce attendance and voting eligibility.
- Unique constraints prevent duplicate attendance and duplicate voting.
- Views/RPCs provide authoritative dashboard totals.
- Storage is reserved for candidate photos and event banners with separate policies.

## SQL Migration Order

1. Extensions, enums, helper functions
2. User profiles and employees
3. Events and attendance sessions
4. Attendance records and history
5. Voting categories, candidates, credentials, participation, votes
6. Reports, views, result overrides, audit logs, settings
7. RLS policies
8. Seed data

## Route Map

Public:

- `/login`
- `/forgot-password`
- `/reset-password`
- `/vote/:eventCode`
- `/vote/:eventCode/verify`
- `/vote/:eventCode/categories`
- `/vote/:eventCode/success`

Protected:

- `/dashboard`
- `/employees`
- `/employees/import`
- `/employees/:employeeId`
- `/events`
- `/events/create`
- `/events/:eventId`
- `/events/:eventId/edit`
- `/events/:eventId/attendance`
- `/events/:eventId/attendance/:sessionId`
- `/events/:eventId/voting`
- `/events/:eventId/voting/categories`
- `/events/:eventId/voting/results`
- `/events/:eventId/reports`
- `/users`
- `/audit-logs`
- `/settings`

## MVP Implementation Plan

Phase 1: Foundation, auth, roles, layout, protected routing, initial schema.

Phase 2: Employee masterlist, manual CRUD, archiving, Excel import, import history.

Phase 3: Events, attendance sessions, encoder assignment, attendance logging, attendance dashboard, exports.

Current Phase 3 coverage includes event list, create, edit, detail, duplicate, archive, attendance session management, attendance logging through secure RPCs, and attendance reports with database-side summary RPCs.

Phase 4: Voting categories, candidate management, voter credentials, verification, vote submission, results.

Phase 5: Audit logs, reporting, RLS hardening, Storage policies, performance checks, user acceptance testing.
