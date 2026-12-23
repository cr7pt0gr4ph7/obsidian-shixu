## REMOVED Requirements

### Requirement: Day progress

**Reason**: The bar's total changes: failed tasks and open multi-day tasks that continue after the
day are left out, so the scenario "Failed tasks count toward the total" no longer holds. The
requirement is replaced by "Day progress bar".

**Migration**: Code and tests that cite `[[openspec:planning-boards#Day progress]]` cite
`[[openspec:planning-boards#Day progress bar]]` instead. The other scenarios keep their names.

## ADDED Requirements

### Requirement: Day progress bar

The first card of "My day" SHALL show a progress bar with `done/total (pct%)` of that day's tasks,
with a tooltip. `done` SHALL be the day's completed tasks. `total` SHALL be the day's tasks without
failed tasks and without open multi-day tasks whose date is after that day. Clicking the bar (or
Enter / Space on it) SHALL show or hide the list of the day's completed and failed tasks; clicking
one of them SHALL open it in the detail drawer.

#### Scenario: Expand the done list
- **GIVEN** today has 4 tasks of which 1 is completed
- **THEN** the bar reads `1/4 (25%)`
- **WHEN** the user clicks the bar
- **THEN** the completed task is listed below it

#### Scenario: Failed tasks are left out of the total
- **GIVEN** today has 4 tasks, of which 1 is completed and 1 is failed
- **THEN** the bar reads `1/3 (33%)`
- **WHEN** the user expands the bar
- **THEN** the completed and the failed task are listed below it

#### Scenario: Multi-day task that continues
- **GIVEN** today is 2026-12-21, with the completed task `- [x] a 📅 2026-12-21 ✅ 2026-12-21` and the open task `- [ ] b 🛫 2026-12-20 📅 2026-12-22`
- **THEN** the bar reads `1/1 (100%)` and `b` is still shown as a row of the card

#### Scenario: Multi-day task on its last day
- **GIVEN** today is 2026-12-22, with the completed task `- [x] a 📅 2026-12-22 ✅ 2026-12-22` and the open task `- [ ] b 🛫 2026-12-20 📅 2026-12-22`
- **THEN** the bar reads `1/2 (50%)`

#### Scenario: Tooltip
- **GIVEN** the interface is English and today has 4 tasks of which 1 is completed
- **THEN** the bar's tooltip ends with "1 out of 4 tasks completed (25%)"

#### Scenario: Keyboard toggle
- **GIVEN** the progress bar has focus
- **WHEN** the user presses Enter or Space
- **THEN** the list of completed and failed tasks is shown, and pressing it again hides it

#### Scenario: Open a done task
- **GIVEN** the list of the day's completed tasks is shown
- **WHEN** the user clicks one of them
- **THEN** it opens in the detail drawer

#### Scenario: Only on the first card
- **GIVEN** "My day" shows 3 days, each with tasks
- **THEN** only the first card shows a progress bar

### Requirement: Day complete

With the setting 'Show "Day complete"' on (see settings, "Motivation settings"), the card of today
in "My day" SHALL show the line "Day complete · N done" as the first thing in its body, in place of
the hint for a card without tasks, while today is complete. Today SHALL be complete when at least
one top-level task on today (see "Tasks on a day") is completed and none that ends today is open;
an open multi-day task whose date is after today SHALL NOT keep the day open, and neither SHALL a
failed task. N SHALL be the number of completed top-level tasks on today. Shelved tasks SHALL NOT
count. The line SHALL NOT depend on the search, the tag and list filters, the chosen context or
"Hide completed". When today becomes complete while "My day" is shown, a check mark in front of
the line SHALL be drawn once (about 600 ms); it SHALL be shown without the drawing when the view
opens on a complete day, when the day becomes complete again on the same date, and when the system
asks for reduced motion. No notice, popup or sound SHALL accompany the line, and no other card and
no other board SHALL show it.

#### Scenario: Last task of the day
- **GIVEN** today is 2026-12-21, with `- [x] a 📅 2026-12-21 ✅ 2026-12-21` and `- [ ] b 📅 2026-12-21`
- **WHEN** the user completes `b` in "My day"
- **THEN** today's card shows "Day complete · 2 done" with a check mark that is drawn once

#### Scenario: Open task left
- **GIVEN** today is 2026-12-21, with `- [x] a 📅 2026-12-21 ✅ 2026-12-21` and `- [ ] b 📅 2026-12-21`
- **THEN** today's card does not show "Day complete"

#### Scenario: Overdue task keeps the day open
- **GIVEN** today is 2026-12-21, automatic postponing is off, with `- [x] a 📅 2026-12-21 ✅ 2026-12-21` and `- [ ] b 📅 2026-12-18`
- **THEN** today's card does not show "Day complete"

#### Scenario: Nothing completed
- **GIVEN** today is 2026-12-21 and no task is dated today
- **THEN** today's card shows the hint for a card without tasks and not "Day complete"

#### Scenario: Only failed tasks
- **GIVEN** today is 2026-12-21 and the only task on today is `- [-] a 📅 2026-12-21 ❌ 2026-12-21`
- **THEN** today's card does not show "Day complete"

#### Scenario: Failed task does not keep the day open
- **GIVEN** today is 2026-12-21, with `- [x] a 📅 2026-12-21 ✅ 2026-12-21` and `- [-] b 📅 2026-12-21 ❌ 2026-12-21`
- **THEN** today's card shows "Day complete · 1 done"

#### Scenario: Running multi-day task
- **GIVEN** today is 2026-12-21, with `- [x] a 📅 2026-12-21 ✅ 2026-12-21` and `- [ ] b 🛫 2026-12-20 📅 2026-12-22`
- **THEN** today's card shows "Day complete · 1 done" above the row of `b`

#### Scenario: Multi-day task on its last day keeps the day open
- **GIVEN** today is 2026-12-22, with `- [x] a 📅 2026-12-22 ✅ 2026-12-22` and `- [ ] b 🛫 2026-12-20 📅 2026-12-22`
- **THEN** today's card does not show "Day complete"

#### Scenario: Repeating task
- **GIVEN** today is 2026-12-21 and the only open task on today is `- [ ] Review 📅 2026-12-21 🔁 every day`
- **WHEN** the user completes it
- **THEN** today's card shows "Day complete · 1 done", and the next occurrence is on the card of 2026-12-22

#### Scenario: Shelved task
- **GIVEN** today is 2026-12-21, with `- [x] a 📅 2026-12-21 ✅ 2026-12-21` and `- [ ] b 📅 2026-12-21 [shelved::yes]`
- **THEN** today's card shows "Day complete · 1 done"

#### Scenario: Subtasks do not count
- **GIVEN** today is 2026-12-21 and the only task on today is the completed task `a` with two completed subtasks
- **THEN** today's card shows "Day complete · 1 done"

#### Scenario: Filters do not complete the day
- **GIVEN** today is 2026-12-21, with `- [x] a #work 📅 2026-12-21 ✅ 2026-12-21` and `- [ ] b #home 📅 2026-12-21`
- **WHEN** the user filters by `#work`
- **THEN** the progress bar reads `1/1 (100%)` and today's card does not show "Day complete"

#### Scenario: Chosen context does not complete the day
- **GIVEN** today is 2026-12-21, the context `Work` with the tag `work`, with `- [x] a #work 📅 2026-12-21 ✅ 2026-12-21` and `- [ ] b #home 📅 2026-12-21`
- **WHEN** the user chooses `Work`
- **THEN** today's card does not show "Day complete"

#### Scenario: Hide completed
- **GIVEN** today is complete with 3 completed tasks and "Hide completed" is on
- **THEN** today's card shows "Day complete · 3 done" in place of the hint for a card without tasks

#### Scenario: New task after the day is complete
- **GIVEN** today's card shows "Day complete · 2 done"
- **WHEN** the user adds an open task dated today
- **THEN** the line is no longer shown
- **WHEN** the user completes that task
- **THEN** the line reads "Day complete · 3 done" and the check mark is not drawn again

#### Scenario: Opening the view on a complete day
- **GIVEN** today is complete
- **WHEN** the user opens the Quiet Tasks view on "My day"
- **THEN** the line is shown with its check mark, without the drawing

#### Scenario: Reduced motion
- **GIVEN** the system asks for reduced motion
- **WHEN** the user completes the last open task of today
- **THEN** the line appears with its check mark, without the drawing

#### Scenario: Only today's card
- **GIVEN** today is 2026-12-21 and "My day" shows 3 days, where the only task of 2026-12-22 is completed
- **THEN** the card of 2026-12-22 does not show "Day complete"

#### Scenario: Today as the second card
- **GIVEN** today is complete and the user clicked ‹ once in "My day"
- **THEN** the second card, today's, shows the line and the first card does not

#### Scenario: Next day
- **GIVEN** today's card shows "Day complete · 2 done" on 2026-12-21
- **WHEN** the date changes to 2026-12-22
- **THEN** within a minute the card of 2026-12-22 is today's card and shows the line only if that day is complete

#### Scenario: Phone
- **GIVEN** today is complete and the view is 400 pixels wide
- **THEN** today's card shows the line as on the desktop, and the header is unchanged

#### Scenario: Chinese interface
- **GIVEN** the interface is Chinese and today is complete with 7 completed tasks
- **THEN** the line reads "今日已完成 · 共 7 项"

#### Scenario: Setting off
- **GIVEN** 'Show "Day complete"' is off and today is complete
- **THEN** today's card does not show the line
