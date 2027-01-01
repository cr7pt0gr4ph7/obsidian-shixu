## MODIFIED Requirements

### Requirement: Time hint

The screen SHALL offer the chips "15 min", "1 hour" and "An afternoon" (240 minutes); clicking one
SHALL choose it and clicking the chosen one SHALL clear it. No chip SHALL be chosen when the screen
opens, unless it was opened with a hint from the menu of the "What now?" button (see main-view
"Header button menus"). A task's length SHALL be its estimate as shown on its row (see task-rows "Time on rows") less
the time spent, but at least 5 minutes; without an estimate, it SHALL be unknown, whatever tags the task has. While a hint is chosen, tasks
longer than it SHALL NOT be candidates and tasks of unknown length SHALL come after those known to
fit (see "Suggested task"). Choosing a hint SHALL re-pick the suggestion at once.

#### Scenario: Too long for the hint
- **GIVEN** today is 2026-12-22 and the open tasks `- [ ] Report 📅 2026-12-22 [important::yes] [estimate::2h]` and `- [ ] Call bank 📅 2026-12-22 [estimate::10m]`
- **WHEN** the user chooses "15 min"
- **THEN** `Call bank` is suggested with "Fits 15 min" in its line, and `Report` is not suggested until the hint is cleared

#### Scenario: Unknown length after known
- **GIVEN** today is 2026-12-22, "15 min" is chosen, and the open tasks `- [ ] Slides 📅 2026-12-22 [important::yes]` and `- [ ] Call bank 📅 2026-12-22 [estimate::10m]`
- **THEN** `Call bank` is suggested, then `Slides`

#### Scenario: Tags are no length
- **GIVEN** today is 2026-12-22, "15 min" is chosen, and the open tasks `- [ ] Water plants #5min 📅 2026-12-22 [important::yes]` and `- [ ] Call bank 📅 2026-12-22 [estimate::10m]`
- **THEN** `Call bank` is suggested, then `Water plants`, whose length is unknown

#### Scenario: Remaining time
- **GIVEN** `- [ ] Report 📅 2026-12-22 [estimate::2h] [spent::1h15m]` and the hint "1 hour"
- **THEN** `Report` fits

#### Scenario: Not kept
- **GIVEN** the user chose "15 min" and closed the screen
- **WHEN** the user opens the screen again
- **THEN** no time hint is chosen
