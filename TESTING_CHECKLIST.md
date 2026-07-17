# Testing Checklist

## Authentication

- Correct login
- Incorrect login
- Inactive user
- Unauthorized route access
- Password reset

## Employee Import

- Valid Excel file
- Missing required column
- Duplicate ID Number within file
- Duplicate ID Number in database
- Blank rows
- Update existing employees
- Import new employees only
- Download rejected rows
- Recent import history updates after import

## Attendance

- Event creation
- Event schedule validation
- Event editing
- Event duplicate flow
- Event archiving
- Attendance session creation
- Attendance session editing
- Attendance session cancellation
- Open session submission
- Closed session submission
- Submission before opening time
- Submission after closing time
- Duplicate attendance
- Unassigned encoder
- Correction history
- Voiding history
- Attendance report summary loads
- Attendance by branch chart loads
- Attendance CSV export

## Voting

- Present employee can vote
- Absent employee cannot vote
- Present employee can be candidate
- Absent employee cannot be candidate
- Duplicate voting rejected
- Self-voting restriction
- Voting before opening rejected
- Voting after closing rejected
- Multiple-choice limit enforced
- Tie handling and override audit

## Security

- RLS prevents unauthorized reads
- RLS prevents unauthorized writes
- Public users cannot access employee data
- Public users cannot access raw voting data
- Attendance encoders cannot access administrator modules
