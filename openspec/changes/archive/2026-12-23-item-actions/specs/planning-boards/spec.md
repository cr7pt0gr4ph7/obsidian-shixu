## ADDED Requirements

### Requirement: Week report

The header of "My week" SHALL have a "Report" button that copies the weekly report of the shown week, in both layouts
(see statistics-and-reports "Weekly report"). On phones the `⋯` menu SHALL offer it as "Copy weekly report".

#### Scenario: Report of the shown week
- **GIVEN** today is Friday 2026-12-18 and "My week" shows Monday 2026-12-07 to Sunday 2026-12-13
- **WHEN** the user clicks "Report"
- **THEN** the clipboard holds the report headed `## Weekly report · 2026-12-07 ~ 2026-12-13` and the notice "Weekly report copied to clipboard" is shown
