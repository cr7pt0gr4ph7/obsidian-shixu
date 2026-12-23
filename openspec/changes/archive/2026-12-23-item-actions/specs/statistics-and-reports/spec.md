## MODIFIED Requirements

### Requirement: Weekly report

The weekly report of a week SHALL be Markdown headed `## Weekly report · <monday> ~ <sunday>` with a
summary, the tasks completed in that week grouped by list with their completion dates, and the open
tasks dated in the week after it (`- [ ] [<list>] <title> (<date>)`). It SHALL be copied from "My week"
for the shown week, and from "Statistics" and by the command for the current week.

#### Scenario: Next week's plan
- **GIVEN** an open task dated next Tuesday
- **THEN** it is listed under next week's plan in the weekly report

#### Scenario: Report contents
- **GIVEN** the interface is English, today is Friday 2026-12-18, `Review` in `Work` was completed on 2026-12-15 and `Plan Q1` in `Work` is open and dated 2026-12-22
- **THEN** the weekly report reads
  ```
  ## Weekly report · 2026-12-14 ~ 2026-12-20

  - **Done this week**: 1 | **Scheduled next week**: 1

  ### ✅ Done this week
  - **Work** (1)
    - [x] Review (2026-12-15)

  ### 📅 Next week's plan
  - [ ] [Work] Plan Q1 (2026-12-22)
  ```

#### Scenario: Not in next week
- **GIVEN** today is Friday 2026-12-18 and open tasks dated 2026-12-19 and 2026-12-28
- **THEN** neither is listed under next week's plan

#### Scenario: Report of an earlier week
- **GIVEN** today is Friday 2026-12-18, `Draft` was completed on 2026-12-09, `Review` on 2026-12-15 and `Plan` is open and dated 2026-12-16
- **WHEN** the user copies the report of the week of 2026-12-07 to 2026-12-13 from "My week"
- **THEN** it lists `Draft` as done and `Plan` in the next week's plan, and not `Review`
