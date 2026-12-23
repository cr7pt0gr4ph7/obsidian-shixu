## MODIFIED Requirements

### Requirement: Matrix filters

The matrix SHALL have its own filter bar with: a list selector ("All lists" or one list), a tag
selector ("All tags" or a tag with its open count; shared with the tag filter), date pills "All",
"Today" (on today, including multi-day tasks covering it; an overdue task is not on today), "Overdue"
(open tasks whose date or deadline is before today), "This week" (overlapping the current Monday–Sunday week, or
overdue and open), "This month" (overlapping the current month), "Postponed" (open and postponed or
overdue), "Dated" and "No date", and a date input that shows the tasks on a chosen day. While one of them is
active, the bar SHALL show how many tasks the quadrants show.

#### Scenario: Only one list
- **WHEN** the user picks the list `Work`
- **THEN** the quadrants only show tasks of `Work`

#### Scenario: Number of matching tasks
- **GIVEN** the list `Work` has the tasks `work plan` and `Report`, and the list selector is on `Work`
- **WHEN** the user searches for `work`
- **THEN** the quadrants show both tasks, `Report` by its list's name, and the filter bar says that 2 tasks match
- **WHEN** the user searches for `plan`
- **THEN** the quadrants show `work plan` only and the filter bar says that 1 task matches

#### Scenario: Tag selector
- **GIVEN** three open tasks tagged `#work`
- **WHEN** the user opens the tag selector
- **THEN** it offers "All tags" and `#work (3)`
- **WHEN** the user picks `#work (3)`
- **THEN** the quadrants show only tasks tagged `#work`, and the tag filter of the other boards is `#work` too

#### Scenario: Today pill
- **GIVEN** today is 2026-12-18, an open task dated 2026-12-18, an open task dated 2026-12-15, a completed task dated 2026-12-15 and an open task dated 2026-12-19
- **WHEN** the user picks "Today"
- **THEN** only the task dated 2026-12-18 is shown

#### Scenario: Overdue pill
- **GIVEN** today is 2026-12-18, the open tasks `a 📅 2026-12-18`, `b 📅 2026-12-15`, `c 📅 2026-12-20 🗓️ 2026-12-16` and `d 📅 2026-12-20 [postponed::2]`, and a completed task dated 2026-12-15
- **WHEN** the user picks "Overdue"
- **THEN** only `b` and `c` are shown

#### Scenario: This week pill
- **GIVEN** today is Friday 2026-12-18, open tasks dated 2026-12-14, 2026-12-20, 2026-12-21 and 2026-12-10, and a completed task dated 2026-12-10
- **WHEN** the user picks "This week"
- **THEN** the tasks dated 2026-12-14, 2026-12-20 and the open task dated 2026-12-10 are shown

#### Scenario: This month pill
- **GIVEN** today is 2026-12-18, a task dated 2026-12-02, a task `🛫 2026-11-28 📅 2026-12-03` and a task dated 2026-11-20
- **WHEN** the user picks "This month"
- **THEN** only the first two tasks are shown

#### Scenario: Postponed pill
- **WHEN** the user picks "Postponed"
- **THEN** only open tasks that were postponed or are overdue are shown

#### Scenario: Dated and No date pills
- **GIVEN** a task with a date and a task without a date
- **WHEN** the user picks "Dated"
- **THEN** only the task with a date is shown
- **WHEN** the user picks "No date"
- **THEN** only the task without a date is shown

#### Scenario: All pill
- **GIVEN** the date pill "Today" is active
- **WHEN** the user picks "All"
- **THEN** the tasks are no longer filtered by date
