## MODIFIED Requirements

### Requirement: Mobile overflow menu

The `⋯` button SHALL open a menu that starts with "What now?" (see what-now "Opening What now"),
followed by the section's secondary actions: date navigation (previous /
back to today, this week or this month / next), the day span and daily report ("My day"), "Board
layout" or "List layout" ("My day" and "My week"; see planning-boards "Planning board layouts"), "Completed
only" and the monthly report ("My month"), "Hide/Show completed", the sort mode, batch mode, "Hide
tags" / "Show tags", "Hide lists" / "Show lists" ("My day", "My week" and "My month"), "Show
deadline-only tasks" / "Hide deadline-only tasks" ("Unscheduled"), "Show
groups" / "Hide groups" ("All", single lists, "Unscheduled", "Recurring", "My day", "My week" and
"My month"), "Fit my day", "Re-fit" or "Re-fit from now" as on the board's button ("Schedule", see
planning-boards "Fit my day button"), "Paste" where tasks can be pasted (see task-clipboard "Clipboard
controls") and undo; right after "What now?", while a focus session exists, its entries (see
"Focus timer on phones"). In the board layout of "My day" and "My week" the menu SHALL offer neither
batch mode nor the groups entry.

#### Scenario: Daily report on a phone
- **WHEN** the user opens `⋯` in "My day" and chooses "Copy daily report"
- **THEN** the report is copied

#### Scenario: Menu in My day
- **WHEN** the user opens `⋯` in "My day" on a phone
- **THEN** the menu offers "Previous day", "Back to today", "Next day", the day spans, "Board layout", "Copy daily report", "Hide completed" or "Show completed", "Change sort (current: …)", "Batch edit", "Hide tags" or "Show tags", "Hide lists" or "Show lists", "Show groups" or "Hide groups" and, while undo is possible, "Undo: …"

#### Scenario: Menu in My week
- **WHEN** the user opens `⋯` in "My week" on a phone
- **THEN** the menu offers "Previous week", "Back to this week", "Next week" and "Board layout"

#### Scenario: Menu in My month
- **WHEN** the user opens `⋯` in "My month" on a phone
- **THEN** the menu offers "Previous month", "Back to this month", "Next month", "Completed only" and "Copy monthly report"

#### Scenario: Batch mode from the menu
- **GIVEN** "All" is shown on a phone
- **WHEN** the user chooses "Batch edit" in `⋯`
- **THEN** batch mode starts, and the menu then offers "Exit batch mode"

#### Scenario: Groups from the menu
- **GIVEN** "All" is shown on a phone
- **WHEN** the user chooses "Show groups" in `⋯`
- **THEN** group headers are shown, and the menu then offers "Hide groups"

#### Scenario: Fit my day from the menu
- **GIVEN** "Schedule" shows today on a phone, with an open task without a time
- **WHEN** the user chooses "Fit my day" in `⋯`
- **THEN** the timetable preview opens

#### Scenario: Fit my day unavailable
- **GIVEN** "Schedule" shows a day before today on a phone
- **WHEN** the user opens `⋯`
- **THEN** "Fit my day" is disabled

#### Scenario: Board layout from the menu
- **GIVEN** "My week" is shown in the list layout on a phone
- **WHEN** the user chooses "Board layout" in `⋯`
- **THEN** the timeline is shown, and the menu then offers "List layout" and neither "Batch edit" nor "Show groups" or "Hide groups"

#### Scenario: Deadline-only tasks from the menu
- **GIVEN** "Unscheduled" is shown on a phone and the list `Home` holds `- [ ] a 🗓️ 2026-12-31`
- **WHEN** the user chooses "Show deadline-only tasks" in `⋯`
- **THEN** `a` is shown, and the menu then offers "Hide deadline-only tasks"

#### Scenario: What now from the menu
- **GIVEN** "Matrix" is shown on a phone
- **WHEN** the user opens `⋯`
- **THEN** the first entry is "What now?", and choosing it shows the "What now?" screen
