# Excel Import Guide

Current accepted format:

- `.xlsx`

Planned formats:

- `.xls`
- `.csv`

Required logical fields:

- ID Number
- Name
- Position
- BU Branch

Supported header variants include Employee ID, Employee Number, ID No., Full Name, Branch, Business Unit, and BU/Branch.

The import workflow parses, previews, auto-maps supported header aliases, validates rows, detects duplicates, confirms import behavior, and records import history. Rejected rows are downloadable as CSV with validation errors.
