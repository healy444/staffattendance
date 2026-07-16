# Voting Process

1. Admin configures voting categories for an event.
2. Candidate lists are generated from employees counted as present for the event.
3. Admin generates hashed voter credentials.
4. Employee opens `/vote/:eventCode`.
5. Employee enters ID number and PIN/access code.
6. Database verifies active employee status, event presence, voting window, and category availability.
7. Employee submits one or more choices within category limits.
8. Vote submission creates participation and vote records in one transaction.
9. Results dashboard aggregates votes without exposing normal voter-to-candidate mapping.

The authoritative submission path is `submit_vote`.
