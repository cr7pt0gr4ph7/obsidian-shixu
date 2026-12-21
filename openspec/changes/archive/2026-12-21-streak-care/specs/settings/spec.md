## ADDED Requirements

### Requirement: Streak settings

The "Motivation" section of the settings tab SHALL offer, each with a description: "Rest days", one
toggle per weekday from Monday to Sunday (none chosen by default); "Allow one missed day a week"
(off by default); "Day-off tag", a text field (empty by default) with tag suggestions as for a
grouping rule's "Match"; and "Remind me in the evening when a streak is at risk" (on by default).
The description of "Rest days" SHALL say that the streak, also of past days, follows the current
choice. "Day-off tag" SHALL accept a tag with or without a leading `#` and save it without; a value
that is not a tag by Obsidian's rules SHALL be rejected with a notice and the old value restored;
an empty value SHALL mean that no task is a day-off task. Changes SHALL be saved immediately, apply
to an open view and SHALL NOT rewrite any list file.

#### Scenario: Defaults
- **WHEN** the user opens the settings tab of a new installation
- **THEN** "Motivation" offers "Rest days" with seven toggles from Monday to Sunday, all off, "Allow one missed day a week", off, an empty "Day-off tag" and "Remind me in the evening when a streak is at risk", on

#### Scenario: Choose the weekend
- **GIVEN** "Statistics" is open, today is Monday 2026-12-21 and tasks were completed on December 17, 18 and 21 only
- **WHEN** the user turns on Saturday and Sunday under "Rest days"
- **THEN** the streak card shows 3 days without reopening the view, and both are still on after a restart

#### Scenario: Set the day-off tag
- **WHEN** the user enters `#off` under "Day-off tag" and leaves the field
- **THEN** the setting is saved as `off` and the task `- [ ] Sick #off 📅 2026-12-16` makes December 16 a day off

#### Scenario: Invalid tag
- **GIVEN** "Day-off tag" is `off`
- **WHEN** the user enters `day off!` and leaves the field
- **THEN** a notice says that this is not a tag, and the field shows `off` again

#### Scenario: Clear the tag
- **GIVEN** "Day-off tag" is `off` and the task `- [ ] Sick #off 📅 2026-12-16`
- **WHEN** the user clears the field and leaves it
- **THEN** December 16 is no longer a day off, and the line in the file is unchanged

#### Scenario: Tag suggestions
- **GIVEN** tasks are tagged `#off` and `#work`
- **WHEN** the user types `o` under "Day-off tag"
- **THEN** `#off` is suggested

#### Scenario: Chinese interface
- **GIVEN** the interface is Chinese
- **THEN** the settings are named "休息日", "每周允许中断一天", "休息日标签" and "傍晚提醒连续记录即将中断"
