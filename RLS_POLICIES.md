# RLS Policies

RLS is enabled in the initial migration for all sensitive tables.

## Policy Strategy

- Super Admin can access all records through role-aware policies.
- Admin can manage employees, events, attendance, voting setup, reports, and audit views according to policies.
- Attendance Encoder can access assigned events and open attendance sessions.
- Public/anonymous users do not receive direct table access to employee, attendance, vote, or credential tables.

## Helper Functions

- `current_profile_role()`
- `is_super_admin()`
- `is_admin_or_super_admin()`
- `is_active_profile()`

These functions read the caller's profile using `auth.uid()`.

## Critical Rule

Frontend role checks are only UI controls. PostgreSQL RLS and RPC functions are authoritative for access control and business rule enforcement.
