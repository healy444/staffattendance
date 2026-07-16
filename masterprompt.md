# MASTER PROMPT: BMPC Employee Attendance and Event Voting System

Act as a senior full-stack software engineer, system architect, database designer, and UI/UX developer.

Build a production-ready web application called:

# BMPC Employee Attendance and Event Voting System

The system will be used by **Barbaza Multi-Purpose Cooperative** to manage employee attendance during meetings, seminars, assemblies, cooperative activities, celebrations, and other organizational events.

The application must also support event-based employee voting, such as:

* Best Dressed
* Eye-Catcher
* Best in Theme
* Best Performer
* People’s Choice
* Other administrator-defined voting categories

Only employees marked as present during an event may participate in voting and may be included as voting candidates.

---

# 1. Required Technology Stack

Use the following technologies:

## Frontend

* React
* Vite
* TypeScript
* Ant Design
* React Router
* TanStack Query
* React Hook Form
* Zod
* Day.js
* SheetJS or ExcelJS for Excel file parsing
* Recharts or Ant Design Charts for dashboard visualizations

## Backend

* Supabase
* Supabase PostgreSQL
* Supabase Authentication
* Supabase Row Level Security
* Supabase Storage
* Supabase Realtime when useful
* Supabase Edge Functions only for sensitive server-side processes

Do not use Firebase.

Do not expose the Supabase service-role key in the frontend.

---

# 2. Main System Modules

Create the following modules:

1. Authentication and User Management
2. Employee Masterlist
3. Excel Employee Import
4. Event Management
5. Attendance Form Management
6. Attendance Logging
7. Attendance Dashboard and Reports
8. Event Voting and Nomination
9. Voting Results Dashboard
10. Audit Logs
11. System Settings

Use a modular, maintainable project structure.

---

# 3. User Roles

The system must support at least these roles:

## 3.1 Super Admin

The Super Admin can:

* Access all system modules
* Create and manage users
* Assign user roles
* Import employees from Excel
* Add, edit, archive, and restore employees
* Create, edit, open, close, cancel, and archive events
* Configure event attendance periods
* Configure voting categories
* View all attendance records
* View voting results
* Reopen attendance or voting when authorized
* Export reports
* View audit logs
* Manage system settings

## 3.2 Admin

The Admin can:

* Manage employee records
* Upload employee Excel files
* Create and manage events
* Open and close attendance forms
* Assign attendance encoders
* Create voting categories
* View dashboards and reports
* Export attendance and voting reports

The Admin must not be allowed to change sensitive Super Admin settings unless permission is granted.

## 3.3 Attendance Encoder/User

The Attendance Encoder can:

* Log in to the system
* View only assigned or currently open attendance events
* Search employees
* Mark an employee as present
* Correct attendance records only while the attendance form is open
* View the attendance count for assigned events
* Access only events assigned to the user
* Not access employee import, user management, system settings, or complete voting results

Attendance Encoders must only be able to submit attendance to an attendance form that is currently open and within the configured opening and closing date and time.

## 3.4 Employee Voter

Employees may vote through an event-specific voting page.

Only employees marked as present for that event may:

* Access the voting form
* Submit a vote
* Be included as eligible voting candidates

An employee may vote only once per voting category unless the category configuration explicitly allows multiple selections.

---

# 4. Authentication

Use Supabase Authentication.

Support:

* Email and password login for administrators and attendance encoders
* Forgot password
* Reset password
* Force password change for newly created users
* Account activation and deactivation
* Session expiration handling
* Protected routes
* Role-based route guards
* Permission-based UI controls

Create a `profiles` table linked to `auth.users`.

Suggested profile fields:

* id
* employee_id, nullable
* full_name
* email
* role
* assigned_branch
* is_active
* must_change_password
* created_at
* updated_at

Use an enum or validated text values for roles:

* super_admin
* admin
* attendance_encoder

Do not rely only on frontend role checks. Enforce permissions through Supabase Row Level Security.

---

# 5. Employee Masterlist

Create an Employee Masterlist module.

Employee information must include:

* Internal database UUID
* ID Number
* Name
* Position
* BU Branch
* Employment status
* Active or inactive status
* Date imported
* Import batch
* Created at
* Updated at

The required Excel columns are:

* ID Number
* Name
* Position
* BU Branch

The employee ID Number must be unique.

The employee masterlist page must provide:

* Search by name or ID Number
* Filter by BU Branch
* Filter by position
* Filter by employee status
* Sortable columns
* Pagination
* Add employee manually
* Edit employee
* Archive employee
* Restore employee
* View employee event attendance history
* View employee voting participation history
* Export filtered employee list

Do not permanently delete employees who already have attendance or voting records.

Use soft deletion or employee archiving.

---

# 6. Excel Employee Import

Create a reliable Excel import workflow.

Accept:

* `.xlsx`
* `.xls`
* Optionally `.csv`

The import flow must be:

1. Select file
2. Parse file
3. Preview records
4. Detect and map columns
5. Validate records
6. Show errors and warnings
7. Confirm import
8. Import valid records
9. Display import summary

Required Excel headers:

* ID Number
* Name
* Position
* BU Branch

Support minor header variations such as:

* Employee ID
* Employee Number
* ID No.
* Full Name
* Branch
* Business Unit
* BU/Branch

Show a column-mapping interface when headers do not exactly match.

Validation rules:

* ID Number is required
* Name is required
* Position is required
* BU Branch is required
* ID Number must be unique
* Blank rows must be ignored
* Duplicate IDs within the uploaded file must be identified
* Duplicate IDs already existing in the database must be identified

Before final import, allow the administrator to choose:

* Skip duplicate employees
* Update existing employees using ID Number
* Import only new employees

Show an import result summary:

* Total rows processed
* Successfully imported
* Existing employees updated
* Duplicate records skipped
* Invalid rows
* Failed rows

Allow downloading an Excel file containing rejected rows and validation errors.

Store an import history.

---

# 7. Event Management

Administrators must be able to create multiple events.

Each event must contain:

* Event ID
* Event code
* Event title
* Event description
* Event type
* Venue
* Event date
* Event start time
* Event end time
* Attendance opening date and time
* Attendance closing date and time
* Voting opening date and time
* Voting closing date and time
* Event status
* Created by
* Created at
* Updated at

Suggested event statuses:

* draft
* scheduled
* attendance_open
* attendance_closed
* voting_open
* voting_closed
* completed
* cancelled
* archived

Event examples:

* General Assembly
* Staff Meeting
* Cooperative Anniversary
* Christmas Party
* Training
* Seminar
* Team Building
* Sports Fest
* Recognition Program
* Cultural Show

Administrators must be able to:

* Create an event
* Edit an event
* Duplicate an event
* Assign attendance encoders
* Configure eligible BU Branches
* Configure attendance opening and closing schedules
* Manually open or close attendance
* Configure voting categories
* Open and close voting
* Complete or cancel an event
* Archive an event
* View event activity logs

The system must reject invalid schedules, such as:

* Attendance closing time earlier than attendance opening time
* Voting closing time earlier than voting opening time
* End time earlier than start time

Display all date and time values using the Asia/Manila timezone.

---

# 8. Event Attendance Forms

Each event may have one or more attendance sessions.

Examples:

* Morning Attendance
* Afternoon Attendance
* Time In
* Time Out
* Day 1 Attendance
* Day 2 Attendance
* Registration
* General Attendance

Each attendance session must contain:

* Event ID
* Session name
* Session type
* Opening date and time
* Closing date and time
* Status
* Whether one or multiple attendance entries are allowed
* Assigned attendance encoders
* Eligible BU Branches
* Created by
* Created at
* Updated at

Session statuses:

* draft
* scheduled
* open
* closed
* cancelled

An attendance encoder may only access the attendance session when:

* The user is active
* The user is assigned to the event or session
* The attendance session status is open
* The current date and time are within the opening and closing period
* The event is not cancelled or archived

The frontend must hide unavailable attendance forms.

The database must also reject attendance submissions outside the permitted time period.

---

# 9. Attendance Logging Workflow

Create a fast and simple attendance interface suitable for tablets and desktop computers.

Attendance encoders must be able to:

* Search by employee ID Number
* Search by employee name
* Filter employees by BU Branch
* Select an employee from the list
* Mark the employee as present
* Optionally enter remarks
* See immediate success confirmation
* See if the employee was already marked present
* Undo or correct an entry while the form remains open

Attendance fields should include:

* Event ID
* Attendance session ID
* Employee ID
* Attendance status
* Logged by user
* Logged date and time
* Source or device information
* Remarks
* Created at
* Updated at
* Voided at
* Voided by
* Void reason

Attendance status options:

* present
* late
* excused
* absent

For the primary event attendance list, only `present` and optionally `late` should count as present, depending on system settings.

Prevent duplicate attendance entries for the same employee, event, and attendance session.

Use a database unique constraint.

When an employee has already been marked:

* Display the existing attendance status
* Display the time recorded
* Display the encoder who recorded it
* Prevent accidental duplicate submission

Corrections must be logged in the audit trail.

Do not permanently delete attendance entries. Use voiding or amendment history.

---

# 10. Optional Attendance Enhancements

Prepare the architecture for future support of:

* QR code employee attendance
* Employee ID barcode scanning
* Self-check-in
* ID card scanning
* Mobile camera scanning
* Offline attendance queue
* Attendance kiosk mode

These may be treated as future enhancements unless required for the MVP.

---

# 11. Attendance Dashboard

Create an event attendance dashboard.

The dashboard must display:

* Total employees
* Total eligible employees
* Total present
* Total absent
* Total late
* Total excused
* Attendance rate
* Number of attendance sessions
* Number of attendance encoders
* Last attendance recorded
* Attendance trend over time

Dashboard filters:

* Event
* Event date
* Attendance session
* BU Branch
* Position
* Attendance status
* Attendance encoder

Charts and visualizations:

* Present versus absent donut chart
* Attendance by BU Branch bar chart
* Attendance by position
* Attendance logging timeline
* Attendance status distribution
* Top BU Branches by attendance rate

Dashboard tables:

* Present employees
* Absent employees
* Late employees
* Attendance activity
* Duplicate or corrected records
* Attendance encoder activity

All dashboard metrics should be calculated using SQL views, database functions, or Supabase RPC functions.

Do not compute sensitive or authoritative attendance totals only in the browser.

---

# 12. Attendance Reports

Provide downloadable reports.

Support:

* Attendance masterlist
* Present employee list
* Absent employee list
* Attendance by BU Branch
* Attendance by position
* Attendance session summary
* Event attendance summary
* Attendance encoder activity
* Attendance audit report

Export formats:

* Excel
* CSV
* Print-ready PDF

Reports must include:

* BMPC name
* Event name
* Event date
* Venue
* Attendance session
* Date and time generated
* Generated by
* Applied filters
* Total counts
* Signature lines when applicable

---

# 13. Voting and Nomination Module

Each event may have multiple voting categories.

Examples:

* Best Dressed Male
* Best Dressed Female
* Eye-Catcher
* Best in Theme
* Best Performer
* People’s Choice
* Best Team
* Custom Category

Each category must contain:

* Event ID
* Category name
* Description
* Category type
* Number of allowed selections
* Whether self-voting is allowed
* Whether results are visible while voting is open
* Opening date and time
* Closing date and time
* Status
* Tie-breaking rule
* Created by
* Created at
* Updated at

Category types may include:

* single_choice
* multiple_choice
* nomination
* team_choice

Voting category statuses:

* draft
* scheduled
* open
* closed
* cancelled

---

# 14. Voting Eligibility Rules

Implement the following mandatory rules:

1. Only employees marked present for the event may vote.
2. Only employees marked present for the event may be included as voting candidates.
3. An employee may vote only once per category unless the category allows multiple selections.
4. The system must prevent duplicate voting through database constraints.
5. A closed voting category must reject new votes.
6. A vote submitted before the opening time or after the closing time must be rejected.
7. An inactive employee must not be allowed to vote.
8. Employees from excluded BU Branches must not be allowed to vote when branch restrictions are configured.
9. Self-voting must be prevented when the category disables it.
10. Voting eligibility must be validated in the database, not only in the frontend.

For voting eligibility, define which attendance session determines event presence.

Recommended options:

* Use the event’s primary attendance session
* Use any attendance session marked as an eligibility session
* Require presence in all mandatory attendance sessions

Provide an administrator setting per event.

---

# 15. Employee Voter Verification

Design a secure voter verification workflow.

For the MVP, allow employees to verify using:

* Employee ID Number
* A system-generated event voting PIN or one-time access code

Recommended process:

1. Employee enters ID Number.
2. Employee enters voting PIN or event access code.
3. System checks that the employee is active.
4. System checks that the employee is present at the event.
5. System checks that voting is currently open.
6. System displays available voting categories.
7. System hides categories already completed by the employee.
8. Employee submits a vote.
9. System displays a confirmation but does not expose sensitive results.

Do not use ID Number alone as the only verification method in production.

Create a secure mechanism for:

* Random voting PIN generation
* Hashed PIN storage
* One-time PIN use when configured
* PIN regeneration by authorized administrators
* Bulk PIN generation
* Secure voter access tokens

Do not store voting PINs as plain text.

---

# 16. Candidate Management

Candidate lists must be generated from employees marked present for the event.

Administrators must be able to:

* Automatically include all present employees
* Filter candidates by BU Branch
* Filter candidates by position
* Filter candidates by gender only if BMPC explicitly adds an authorized field
* Manually include or exclude eligible present employees
* Upload candidate photos
* Add candidate display names
* Add candidate numbers
* Add candidate descriptions
* Reorder candidates

An absent employee must not be added as a candidate.

If a present employee is later voided from attendance before voting closes:

* The system must flag the candidate
* The administrator must be notified
* New votes for that candidate must be blocked
* Existing votes must remain in the audit history
* The result handling must follow a configurable administrative policy

---

# 17. Voting Form Interface

Create a mobile-friendly voting page.

The page should display:

* Event title
* Event banner
* Voting instructions
* Voting period
* Employee voter name after verification
* Category progress
* Candidate cards
* Candidate photo
* Candidate name
* Candidate ID or number
* BU Branch
* Position, when enabled
* Selection indicator
* Confirmation dialog before submission

For single-choice categories:

* Allow only one selected candidate

For multiple-choice categories:

* Enforce the configured minimum and maximum selections

Before submission:

* Show the selected candidate or candidates
* Ask the voter to confirm
* Warn that the vote may not be changed after submission

After submission:

* Display a success message
* Mark the category as completed
* Prevent a duplicate vote
* Do not reveal who the employee voted for after the session ends unless explicitly allowed by policy

---

# 18. Voting Privacy

Design the system to support secret voting.

Separate voter participation from vote choice where practical.

Recommended database model:

* `voting_participation` records that an employee completed a category
* `votes` stores the selected candidate using a non-human-readable voting token

Administrators may view:

* Number of eligible voters
* Number of completed voters
* Voter turnout
* Category results

Administrators should not normally see an easy voter-to-candidate mapping.

Do not include voter choice in standard audit logs.

Any exceptional vote investigation must require Super Admin authorization and must be logged.

---

# 19. Voting Results Dashboard

Create a voting results dashboard.

Display:

* Event
* Voting category
* Eligible voters
* Employees who completed voting
* Employees who have not voted
* Voter turnout rate
* Total valid votes
* Invalidated votes
* Leading candidate
* Tie status
* Final winner

Charts:

* Vote count by candidate
* Vote percentage by candidate
* Voting participation by BU Branch
* Voting completion timeline

Administrators must be able to configure whether results are:

* Hidden while voting is open
* Visible only to administrators
* Visible after category closure
* Publicly displayed on a presentation screen

Create a presentation mode for displaying final results.

Presentation mode should:

* Hide administrative controls
* Use large typography
* Show candidate rankings
* Show winner information
* Support fullscreen display

---

# 20. Tie Handling

Support configurable tie-handling rules:

* Declare multiple winners
* Administrator-run tie-break voting
* Create a new runoff category
* Manual decision with required justification

Any manual winner override must require:

* Authorized administrator
* Reason
* Date and time
* Audit log entry

---

# 21. Recommended Database Tables

Create SQL migrations for at least the following tables:

* profiles
* roles or permissions
* employees
* employee_import_batches
* employee_import_errors
* events
* event_eligible_branches
* event_user_assignments
* attendance_sessions
* attendance_session_user_assignments
* attendance_records
* attendance_record_history
* voting_categories
* voting_category_candidates
* voter_credentials
* voting_participation
* votes
* voting_result_overrides
* audit_logs
* system_settings

Use UUID primary keys unless a readable event code or sequence is also needed.

Add:

* Foreign keys
* Unique constraints
* Check constraints
* Useful indexes
* Created and updated timestamps
* Soft-delete or archive fields where appropriate

---

# 22. Important Database Constraints

At minimum, enforce the following:

## Employees

* Employee ID Number must be unique.

## Attendance

Only one active attendance record should exist for:

* employee_id
* event_id
* attendance_session_id

## Voting Participation

Only one participation record should exist for:

* employee_id
* voting_category_id

## Votes

For a single-choice category, only one valid vote should exist for:

* voting participation token
* voting category

For multiple-choice categories, prevent duplicate selection of the same candidate.

## Candidates

A candidate may only appear once per voting category.

## Event Codes

Event codes must be unique.

---

# 23. Database Functions and RPCs

Create secure PostgreSQL functions or Supabase RPCs for critical operations.

Suggested functions:

* `import_employees`
* `mark_employee_attendance`
* `void_attendance_record`
* `open_attendance_session`
* `close_attendance_session`
* `get_event_attendance_summary`
* `get_event_present_employees`
* `check_voting_eligibility`
* `generate_voter_credentials`
* `verify_voter_access`
* `submit_vote`
* `close_voting_category`
* `get_voting_results`
* `create_runoff_category`

Critical functions must validate:

* User authorization
* Event status
* Session status
* Current date and time
* Employee activity status
* Employee attendance status
* Voting eligibility
* Duplicate submissions

Use database transactions for:

* Employee imports
* Attendance submission
* Vote submission
* Voting PIN generation
* Result finalization

---

# 24. Row Level Security

Enable Row Level Security on all sensitive tables.

Policies must ensure:

## Super Admin

Can access all records.

## Admin

Can manage employees, events, attendance, and voting based on assigned permissions.

## Attendance Encoder

Can:

* Read assigned open events
* Read employees eligible for assigned events
* Insert attendance records only for assigned open attendance sessions
* Update or void attendance records only while the session is open and according to permission

Cannot:

* Manage users
* View voting choices
* Modify voting results
* Modify system settings

## Public or Employee Voter

Must not have direct unrestricted access to database tables.

Voting should use secure RPC functions or Edge Functions.

Do not create an RLS policy that permits anonymous users to directly select all employee records, attendance records, votes, or voter credentials.

---

# 25. Audit Logs

Create an audit log for sensitive system actions.

Record:

* User ID
* User name
* Action
* Entity type
* Entity ID
* Old values
* New values
* Reason
* IP address when available
* User agent
* Timestamp

Audit the following actions:

* User creation
* Role change
* User activation or deactivation
* Employee import
* Employee update
* Event creation and editing
* Attendance opening and closing
* Attendance marking
* Attendance correction or voiding
* Voting category opening and closing
* Voting PIN regeneration
* Candidate inclusion or exclusion
* Voting result override
* Event cancellation
* Report export

Do not store secret vote selections in ordinary audit logs.

---

# 26. Application Routes

Create protected routes similar to:

## Public Routes

* `/login`
* `/forgot-password`
* `/reset-password`
* `/vote/:eventCode`
* `/vote/:eventCode/verify`
* `/vote/:eventCode/categories`
* `/vote/:eventCode/success`

## Protected Routes

* `/dashboard`
* `/employees`
* `/employees/import`
* `/employees/:employeeId`
* `/events`
* `/events/create`
* `/events/:eventId`
* `/events/:eventId/edit`
* `/events/:eventId/attendance`
* `/events/:eventId/attendance/:sessionId`
* `/events/:eventId/voting`
* `/events/:eventId/voting/categories`
* `/events/:eventId/voting/results`
* `/events/:eventId/reports`
* `/users`
* `/audit-logs`
* `/settings`

Use route guards based on authenticated user role and permission.

---

# 27. UI Layout

Use Ant Design components.

Create a professional cooperative-themed administrative layout with:

* Collapsible side navigation
* Top header
* User profile dropdown
* Breadcrumbs
* Notification area
* Responsive content area
* Mobile-friendly tables and forms

Suggested side navigation:

* Dashboard
* Employees
* Employee Import
* Events
* Attendance
* Voting
* Reports
* User Management
* Audit Logs
* Settings

Use Ant Design components such as:

* Layout
* Menu
* Table
* Card
* Statistic
* Form
* Input
* Select
* DatePicker
* TimePicker
* Upload
* Modal
* Drawer
* Tabs
* Steps
* Badge
* Tag
* Alert
* Result
* Progress
* Dropdown
* Popconfirm
* Skeleton
* Empty
* Descriptions
* Timeline

Use a clean, modern, responsive design.

Avoid excessive animations.

---

# 28. Suggested BMPC Design Direction

Use a professional cooperative visual identity.

Suggested theme:

* Primary color inspired by BMPC branding
* White or light neutral content background
* Clear green, blue, amber, and red status indicators
* High-contrast text
* Readable dashboard cards
* Accessible form controls
* Large touch-friendly attendance buttons

Create centralized Ant Design theme tokens.

Do not hardcode colors throughout individual components.

---

# 29. Frontend Folder Structure

Use a modular feature-based structure similar to:

```text
src/
  app/
    App.tsx
    router.tsx
    providers.tsx
  assets/
  components/
    common/
    layout/
    feedback/
  features/
    auth/
    employees/
    imports/
    events/
    attendance/
    voting/
    dashboards/
    reports/
    users/
    audit/
    settings/
  hooks/
  lib/
    supabase.ts
    queryClient.ts
    permissions.ts
    dateTime.ts
    excel.ts
  services/
  types/
  utils/
  validation/
  main.tsx
```

Each feature should contain its own:

* Components
* Pages
* Hooks
* Services
* Types
* Validation schemas

Avoid creating one oversized component.

---

# 30. State and Data Management

Use:

* TanStack Query for server state
* React Hook Form for forms
* Zod for validation
* React Context only for authentication and lightweight global UI state

Do not store all application data in a global context.

Create reusable query key factories.

Invalidate or refresh relevant queries after:

* Employee imports
* Attendance submissions
* Attendance corrections
* Event updates
* Vote submissions
* Voting category closure

Use optimistic updates only when safe.

---

# 31. Date and Time Handling

Use Asia/Manila as the business timezone.

Store timestamps in UTC in PostgreSQL.

Convert timestamps to Asia/Manila for display and business-rule evaluation.

Do not rely only on the user device time when determining whether attendance or voting is open.

Use database server time for final validation.

Display clear messages such as:

* Attendance opens on July 20, 2026 at 8:00 AM.
* Attendance closed on July 20, 2026 at 10:00 AM.
* Voting has not yet opened.
* Voting closed on July 20, 2026 at 5:00 PM.

---

# 32. Error Handling

Create centralized error handling.

Handle:

* Invalid login
* Inactive account
* Expired session
* Invalid Excel file
* Missing Excel columns
* Duplicate employee IDs
* Attendance form not open
* User not assigned to session
* Employee already marked present
* Employee not eligible to vote
* Voting category already completed
* Voting period closed
* Network interruption
* Supabase permission errors
* Database validation errors

Display user-friendly error messages.

Do not expose database stack traces or sensitive technical information to normal users.

---

# 33. Loading and Empty States

Every page must include:

* Loading state
* Empty state
* Error state
* Retry option where appropriate

Examples:

* No employees found
* No events created
* No open attendance sessions
* No present employees eligible for voting
* No voting categories configured
* No votes submitted
* No audit records found

---

# 34. Security Requirements

Implement the following:

* Supabase RLS on sensitive tables
* Secure password policies
* Protected routes
* Permission validation in the database
* Rate limiting for voter verification
* Hashed voter PINs
* Prevention of vote replay
* Prevention of duplicate attendance
* Prevention of duplicate votes
* Input validation
* File type and file size validation
* Sanitized filenames
* Secure Storage policies
* Audit logging
* Session expiration
* Account deactivation
* No service-role key in the frontend
* No sensitive employee information in public APIs

Do not trust values sent by the client for:

* User role
* Employee eligibility
* Event status
* Attendance status
* Voting eligibility
* Vote limits
* Opening and closing times

Always revalidate these values in PostgreSQL functions or Edge Functions.

---

# 35. Dashboard Metric Definitions

Use these standard definitions:

## Attendance Rate

```text
Attendance Rate =
Number of Employees Counted as Present
÷
Total Eligible Employees
× 100
```

## Absence Count

```text
Total Eligible Employees
-
Employees Counted as Present
```

## Voting Turnout

```text
Employees Who Completed the Voting Category
÷
Employees Eligible to Vote
× 100
```

## Candidate Vote Percentage

```text
Valid Votes Received by Candidate
÷
Total Valid Votes in Category
× 100
```

Make whether `late` counts as present configurable.

---

# 36. MVP Development Phases

Implement the project in phases.

## Phase 1: Foundation

* Vite React TypeScript setup
* Ant Design setup
* Supabase connection
* Authentication
* Profiles and roles
* Protected routes
* Main application layout

## Phase 2: Employee Management

* Employee table
* Manual employee creation
* Employee editing and archiving
* Excel import
* Import validation
* Import history

## Phase 3: Event and Attendance

* Event creation
* Attendance sessions
* Encoder assignments
* Attendance opening and closing
* Attendance logging
* Duplicate prevention
* Attendance dashboard
* Attendance export

## Phase 4: Voting

* Voting categories
* Present employee eligibility
* Candidate management
* Voter credentials
* Secure voter verification
* Vote submission
* Duplicate prevention
* Voting results

## Phase 5: Reporting and Security

* Audit logs
* Excel and PDF reports
* RLS review
* Database function review
* Error handling
* Performance optimization
* User acceptance testing

---

# 37. Required Deliverables

Generate the following:

1. Full React + Vite + TypeScript application
2. Ant Design theme and responsive layout
3. Supabase SQL migration files
4. Database tables and relationships
5. PostgreSQL enums, constraints, indexes, views, and functions
6. Row Level Security policies
7. Supabase Storage policies
8. Authentication and role management
9. Employee Excel import module
10. Event management module
11. Attendance management module
12. Voting management module
13. Attendance dashboard
14. Voting results dashboard
15. Reports and export functions
16. Audit log system
17. `.env.example`
18. Setup instructions
19. Seed data
20. Testing checklist
21. Deployment guide

---

# 38. Required Documentation

Create:

* `README.md`
* `DATABASE_SCHEMA.md`
* `RLS_POLICIES.md`
* `USER_ROLES.md`
* `ATTENDANCE_PROCESS.md`
* `VOTING_PROCESS.md`
* `EXCEL_IMPORT_GUIDE.md`
* `DEPLOYMENT_GUIDE.md`
* `TESTING_CHECKLIST.md`

The README must include:

* System overview
* Technology stack
* Prerequisites
* Supabase setup
* Environment variables
* SQL migration instructions
* Local development instructions
* Build instructions
* Deployment instructions
* Default roles
* Security notes

---

# 39. Testing Requirements

Create tests or a clear testing plan for:

## Authentication

* Correct login
* Incorrect login
* Inactive user
* Unauthorized route access

## Employee Import

* Valid Excel file
* Missing required column
* Duplicate ID Number
* Blank rows
* Updating existing employees
* Importing only new employees

## Attendance

* Open session submission
* Closed session submission
* Submission before opening time
* Duplicate attendance
* Unassigned encoder
* Attendance correction
* Attendance voiding

## Voting

* Present employee can vote
* Absent employee cannot vote
* Present employee can be selected as candidate
* Absent employee cannot be selected as candidate
* Duplicate voting is rejected
* Self-voting restriction works
* Voting before opening is rejected
* Voting after closing is rejected
* Multiple-choice limit is enforced
* Tie handling works

## Security

* RLS prevents unauthorized reads
* RLS prevents unauthorized writes
* Public users cannot access employee data
* Public users cannot access raw voting data
* Attendance encoders cannot access administrator modules

---

# 40. Seed Data

Create development seed data containing:

* One Super Admin
* One Admin
* Two Attendance Encoders
* At least 30 sample employees
* Multiple BU Branches
* At least two sample events
* One open attendance session
* One closed attendance session
* Sample attendance records
* Three voting categories
* Sample candidates
* Sample voting participation records

Do not use real passwords or production employee information.

---

# 41. Coding Standards

Follow these standards:

* TypeScript strict mode
* Reusable components
* Clear naming conventions
* Small focused functions
* No unnecessary `any` types
* Zod validation for forms and imports
* Environment variables for configuration
* Centralized Supabase client
* Centralized permission helpers
* Centralized date and time helpers
* Proper error boundaries
* Accessible Ant Design components
* Responsive layouts
* Clean and documented SQL migrations

Do not leave critical workflows as placeholders.

Do not use mock data after the Supabase integration is completed.

---

# 42. Important Business Rules

The final implementation must strictly follow these rules:

1. Employees are identified primarily through their unique ID Number.
2. Employee records come from the BMPC masterlist or administrator entry.
3. Multiple events may exist at the same time.
4. An event may contain multiple attendance sessions.
5. Attendance sessions have specific opening and closing periods.
6. Attendance encoders may only log attendance in open, assigned sessions.
7. Closed attendance sessions reject all new entries.
8. Duplicate attendance records are prohibited.
9. Only employees counted as present for the event may vote.
10. Only employees counted as present may become voting candidates.
11. Voting categories have independent opening and closing periods.
12. Duplicate voting is prohibited.
13. Self-voting depends on category settings.
14. Vote choices should remain private.
15. Database security rules must enforce all critical restrictions.
16. Attendance and voting corrections must be auditable.
17. Archived employees, events, and records must not be permanently deleted when transaction history exists.

---

# 43. Initial Implementation Instruction

Start by producing:

1. The proposed application architecture
2. The complete database entity relationship design
3. The SQL migration order
4. The route map
5. The user-role permission matrix
6. The attendance workflow
7. The voting workflow
8. The recommended folder structure
9. The MVP implementation plan

After that, implement the project phase by phase.

For each implementation phase:

* Show the files created or modified
* Provide complete code
* Explain required Supabase setup
* Include SQL migrations
* Include RLS policies
* Include validation
* Include test steps
* Ensure the application remains runnable before proceeding

Do not simplify or remove the attendance and voting eligibility rules.

The final system must be secure, responsive, maintainable, and ready for BMPC internal use.
