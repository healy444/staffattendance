# Database Schema

The schema is implemented in `supabase/migrations/0001_initial_schema.sql`.

## Core Entities

- `profiles`: application users linked to `auth.users`
- `employees`: employee masterlist with unique `id_number`
- `employee_import_batches` and `employee_import_errors`: Excel import history and rejected rows
- `events`: organizational events with attendance and voting windows
- `event_eligible_branches`: optional branch restrictions per event
- `event_user_assignments`: event-level encoder assignments
- `attendance_sessions`: event attendance forms
- `attendance_session_user_assignments`: session-level encoder assignments
- `attendance_records`: auditable attendance entries
- `attendance_record_history`: correction and void history
- `voting_categories`: event voting categories
- `voting_category_candidates`: eligible present employees listed as candidates
- `voter_credentials`: hashed event voting credentials
- `voting_participation`: voter completion records separated from choices
- `votes`: selected candidate records linked to a voting token
- `voting_result_overrides`: authorized result corrections or tie decisions
- `audit_logs`: sensitive action audit trail
- `system_settings`: configurable system behavior

## Relationship Summary

- One `profile` may link to one `employee`.
- One `event` has many attendance sessions and voting categories.
- One attendance session has many attendance records.
- One employee can have one active attendance record per event/session.
- One voting category has many candidates.
- One employee can complete one participation record per voting category.
- One participation record can produce one or more votes depending on category settings.

## Business-Time Handling

Timestamps are stored as `timestamptz`. Business display timezone is Asia/Manila. Final time-window validation uses database server time through PostgreSQL functions.
