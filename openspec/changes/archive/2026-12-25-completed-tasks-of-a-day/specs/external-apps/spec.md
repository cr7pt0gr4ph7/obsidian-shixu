## MODIFIED Requirements

### Requirement: Views for apps

`GET /v1/views/today` SHALL give the open tasks that today's card of the Today panel holds, in its order
(see today-panel "Today panel content"), with the overdue ones; `/v1/views/overdue` SHALL give the overdue
ones among them; `/v1/views/list` SHALL give the open tasks of one list in the order of the list's
section. With `completed=true` the first SHALL also give the closed tasks of today, those planned for
it and those closed on it, and the last those of the list. Every view SHALL be narrowed by the context chosen in Obsidian, and name it, but not by the search
and the filters of the Quiet Tasks view. Every view SHALL give the plugin's current day and today's progress as
the Today panel counts it. Which tasks are open, closed or overdue SHALL follow from the type of their status
(see task-statuses "Status types").

#### Scenario: Today with an overdue task
- **GIVEN** today is 2026-12-24 and the open tasks `a 📅 2026-12-24`, `b 📅 2026-12-20` and `c 📅 2026-12-25`
- **WHEN** an app requests the view `today`
- **THEN** it holds `a` and `b` in the order of the Today panel, and only `b` has `overdue: true`

#### Scenario: Overdue tasks only
- **GIVEN** the same tasks
- **WHEN** an app requests the view `overdue`
- **THEN** it holds only `b`

#### Scenario: Chosen context
- **GIVEN** the context `Work` with the tag `#work` is chosen, today is 2026-12-24, and the tasks `- [ ] a #work 📅 2026-12-24` and `- [ ] b #home 📅 2026-12-24`
- **WHEN** an app requests the view `today`
- **THEN** it holds only `a` and has `context: "Work"`

#### Scenario: Closed tasks
- **GIVEN** today is 2026-12-24 and `- [x] a 📅 2026-12-24 ✅ 2026-12-24`
- **WHEN** an app requests the view `today` with `completed=true`
- **THEN** `a` is in `completed` and not in `tasks`

#### Scenario: Overdue task closed today
- **GIVEN** today is 2026-12-24 and `- [x] a 📅 2026-12-20 ✅ 2026-12-24`
- **WHEN** an app requests the view `today` with `completed=true`
- **THEN** `a` is in `completed`, and the progress counts it as done

#### Scenario: Statuses in views
- **GIVEN** today's tasks `- [/] a`, `- [&] b`, `- [!] c` and `- [-] d`, and the user's status `review` of the type In progress on `- [r] e`
- **WHEN** an app requests the view `today` with `completed=true`
- **THEN** `a`, `b`, `c` and `e` are in `tasks` with the kinds `in-progress`, `waiting`, `unknown` and `in-progress`, and `e` has the status `review`
- **AND** `d` is in `completed` with the kind `failed`

#### Scenario: List of a view
- **WHEN** an app requests the view of the list `Wrok`, which does not exist
- **THEN** the answer is `unknown-list`
