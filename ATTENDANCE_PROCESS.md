# Attendance Process

1. Admin creates an event.
2. Admin creates one or more attendance sessions.
3. Admin assigns attendance encoders.
4. Session opens manually or by schedule.
5. Encoder searches employee by ID number, name, or branch.
6. Encoder marks employee as present, late, excused, or absent.
7. Database rejects duplicates, unassigned encoders, inactive employees, closed sessions, and invalid time windows.
8. Corrections are stored in `attendance_record_history`.
9. Attendance dashboards and reports use SQL views/RPCs, not browser-only totals.

The authoritative submission path is `mark_employee_attendance`. The frontend attendance logging screen calls this RPC rather than inserting attendance rows directly.

Attendance reports use database RPCs:

- `get_event_attendance_summary`
- `get_event_attendance_by_branch`
