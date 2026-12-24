## ADDED Requirements

### Requirement: Working on and waiting in reports

In the daily and the weekly report, open tasks whose status has the type In progress SHALL be listed
under "Working on" and open tasks that are waiting (a status of the type Waiting/Blocked, or a
waiting field) under "Waiting", before the other open tasks and written with their box. A group
without tasks SHALL be left out. The numbers of the reports and of the statistics SHALL be as
before: these tasks are open tasks.

#### Scenario: Daily report
- **GIVEN** today is 2026-12-10 and the list `Work` with `- [/] Draft 📅 2026-12-10`, `- [&] Offer 📅 2026-12-10` and `- [ ] Call 📅 2026-12-10`
- **WHEN** the user copies the daily report
- **THEN** it lists `- [/] [Work] Draft` under "Working on", then `- [&] [Work] Offer` under "Waiting", then `- [ ] [Work] Call` among the open tasks

#### Scenario: No group without tasks
- **GIVEN** no task is in progress or waiting
- **THEN** the daily report has neither "Working on" nor "Waiting"
