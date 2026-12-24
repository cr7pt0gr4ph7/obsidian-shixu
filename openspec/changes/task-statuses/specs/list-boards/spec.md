## MODIFIED Requirements

### Requirement: Quick filters

The list boards SHALL show the quick filters "All", "Today" (tasks on today, including multi-day
tasks covering it; an overdue task is not on today), "Overdue" (open tasks whose date or deadline is
before today, see task-operations "Overdue by deadline"), "Postponed" (open tasks that were postponed or are overdue), "Important", "Urgent",
"Recurring", "In progress" (tasks whose status has the type In progress), "Waiting" (open tasks whose status has the type Waiting/Blocked or that wait for someone, see `waiting-for`), "Actionable" (open tasks that are neither blocked nor waiting, see "Actionable tasks" in `task-dependencies`) and — in "All" only — "Favorites" (only pinned lists; with none pinned an empty state is
shown). Quick filters SHALL apply to top-level tasks, and choosing one SHALL clear the tag filter.
The chosen quick filter SHALL stay highlighted for as long as it applies, also when a tag, list or goal
filter is added; "All" SHALL be highlighted only while neither a quick filter nor such a filter is active.

#### Scenario: Postponed filter
- **WHEN** the user picks "Postponed"
- **THEN** only open tasks that were postponed or are overdue are shown

#### Scenario: Favorites filter
- **GIVEN** the lists `Work` and `Home`, with `Work` pinned
- **WHEN** the user picks "Favorites" in "All"
- **THEN** only `Work` is shown

#### Scenario: Today filter includes multi-day tasks
- **GIVEN** today is 2026-12-18 and a task `- [ ] Trip 🛫 2026-12-17 📅 2026-12-19`
- **WHEN** the user picks "Today"
- **THEN** the task `Trip` is shown, along with the tasks dated 2026-12-18

#### Scenario: Today filter leaves out overdue tasks
- **GIVEN** today is 2026-12-18 and the open tasks `a 📅 2026-12-18` and `b 📅 2026-12-15`
- **WHEN** the user picks "Today"
- **THEN** only `a` is shown

#### Scenario: Overdue filter
- **GIVEN** today is 2026-12-18, the open tasks `a 📅 2026-12-18`, `b 📅 2026-12-15`, `c 📅 2026-12-20 🗓️ 2026-12-16` and `d 📅 2026-12-20 [postponed::2]`, and the completed task `e 📅 2026-12-15`
- **WHEN** the user picks "Overdue"
- **THEN** only `b` and `c` are shown

#### Scenario: Quick filter and tag are both highlighted
- **GIVEN** the quick filter "Today" is active
- **WHEN** the user clicks the pill `#work`
- **THEN** both "Today" and `#work` are highlighted, "All" is not, and only today's tasks tagged `#work` are shown

#### Scenario: Important, Urgent and Recurring filters
- **WHEN** the user picks "Important", "Urgent" or "Recurring"
- **THEN** only important tasks, only urgent tasks or only recurring tasks are shown, respectively

#### Scenario: All filter
- **GIVEN** the quick filter "Important" is active
- **WHEN** the user picks "All"
- **THEN** the tasks are no longer filtered by a quick filter

#### Scenario: Favorites only in All
- **WHEN** a single list is shown
- **THEN** the quick filters do not include "Favorites"

#### Scenario: Favorites with no pinned list
- **GIVEN** no list is pinned
- **WHEN** the user picks "Favorites" in "All"
- **THEN** an empty state asking to pin a list is shown instead of the lists

#### Scenario: Filters apply to top-level tasks
- **GIVEN** a task that is not important with an important subtask
- **WHEN** the user picks "Important"
- **THEN** the task is not shown

#### Scenario: Quick filter clears the tag filter
- **GIVEN** the tag filter `#work` is active
- **WHEN** the user picks "Urgent"
- **THEN** the tag filter is cleared and all urgent tasks are shown

#### Scenario: Actionable filter
- **GIVEN** the list `Work` with the open tasks `- [ ] a ^a1`, `- [ ] b [blockedBy::[[Work#^a1]]]` and `- [ ] c [waiting::[[Alice]]]`, and the completed task `- [x] d ✅ 2026-12-05`
- **WHEN** the user picks "Actionable"
- **THEN** only `a` is shown

#### Scenario: In progress filter
- **GIVEN** the tasks `- [ ] a`, `- [/] b` and `- [x] c ✅ 2026-12-05`
- **WHEN** the user picks "In progress"
- **THEN** only `b` is shown

#### Scenario: Waiting filter
- **GIVEN** the tasks `- [ ] a`, `- [&] b` and `- [ ] c [waiting::[[Alice]]]`
- **WHEN** the user picks "Waiting"
- **THEN** `b` and `c` are shown
