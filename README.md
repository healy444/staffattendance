# BMPC Employee Attendance and Event Voting System

Production-oriented web application for Barbaza Multi-Purpose Cooperative employee attendance, event attendance sessions, and secure event-based voting.

## Technology Stack

- React, Vite, TypeScript
- Ant Design, React Router, TanStack Query
- React Hook Form, Zod, Day.js
- Supabase Auth, PostgreSQL, RLS, Storage, RPC functions
- ExcelJS for Excel parsing
- Recharts for dashboards

## Current Status

This repository contains the Phase 1 foundation, employee management, event management, attendance logging, and attendance reporting slices:

- Vite React TypeScript app shell
- Ant Design theme and responsive admin layout
- Supabase client setup
- Auth provider, login, forgot password, reset password
- Protected route structure
- Initial role checks
- Public voting route stub
- Employee masterlist page with search, filters, pagination, add/edit, archive, and restore
- Excel employee import page with `.xlsx` parsing, preview, validation, duplicate detection, import modes, rejected-row CSV export, and import history
- Employee detail page with attendance and voting participation history
- Event management pages with event list, create, edit, duplicate, archive, and event detail views
- Attendance session management with create, edit, cancel, open/closed status, and eligibility flags
- Attendance logging screen using secure Supabase RPCs for mark and void operations
- Event attendance reporting dashboard with database RPC totals, branch breakdowns, charts, records table, and CSV export
- SQL migrations and seed script
- Architecture, schema, RLS, workflow, deployment, and testing documentation

The next phase is voting category and candidate management.

## Prerequisites

- Node.js 20 or newer
- npm 10 or newer
- Supabase project
- Supabase CLI for local development or migration deployment

On this machine, ensure `C:\Program Files\nodejs` is before `C:\Windows\System32` in PATH because `C:\Windows\System32\node` may shadow the real Node.js binary.

## Environment Variables

Create `.env.local` from `.env.example`:

```bash
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
VITE_APP_TIMEZONE=Asia/Manila
```

Never put the Supabase service-role key in frontend environment variables.

## Local Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Supabase Setup

1. Create a Supabase project.
2. Run the SQL files in `supabase/migrations` in filename order, or use `npx supabase db push` after linking the project.
3. Configure Auth redirect URLs:
   - `http://localhost:5173/reset-password`
   - your production reset-password URL
4. Create initial Auth users in Supabase Auth.
5. Insert matching rows in `profiles`, or adapt the seed script for your project.

## Default Roles

- `super_admin`
- `admin`
- `attendance_encoder`

## Security Notes

- RLS must remain enabled on all sensitive tables.
- Attendance and voting validations are enforced by PostgreSQL functions.
- Public voting pages must use secure RPC or Edge Functions, never direct anonymous table access.
- Voting PINs must be hashed. Plain text PIN storage is prohibited.
