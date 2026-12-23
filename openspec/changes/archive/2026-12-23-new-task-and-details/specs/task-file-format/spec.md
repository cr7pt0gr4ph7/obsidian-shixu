## MODIFIED Requirements

### Requirement: Selectable date emoji

The plugin SHALL write task dates with the selected date emoji, `📅` (default, "date") or `⏳`
("scheduled date", as in the Tasks plugin). Both SHALL be recognized when reading. When a line
contains both, the selected emoji SHALL win and the other one SHALL stay in the title verbatim, with
one exception: when the selected emoji is `⏳` and the line has no `🗓️` deadline, a `📅` date next to
the `⏳` date SHALL be read as the task's deadline (the Tasks plugin rewrites `🗓️` as `📅`).

#### Scenario: Both emojis present
- **GIVEN** the selected date emoji is `📅`
- **WHEN** the plugin reads `- [ ] a 📅 2026-12-01 ⏳ 2026-12-02`
- **THEN** the date is 2026-12-01 and the title is `a ⏳ 2026-12-02`

#### Scenario: Due emoji beside the scheduled emoji
- **GIVEN** the selected date emoji is `⏳`
- **WHEN** the plugin reads and writes `- [ ] a ⏳ 2026-12-02 📅 2026-12-04`
- **THEN** the date is 2026-12-02, the deadline is 2026-12-04, and the written line is `- [ ] a ⏳ 2026-12-02 🗓️ 2026-12-04`

#### Scenario: Due emoji beside the scheduled emoji and a deadline
- **GIVEN** the selected date emoji is `⏳`
- **WHEN** the plugin reads `- [ ] a ⏳ 2026-12-02 📅 2026-12-03 🗓️ 2026-12-04`
- **THEN** the date is 2026-12-02, the deadline is 2026-12-04 and the title is `a 📅 2026-12-03`

#### Scenario: Default date emoji
- **GIVEN** a new installation
- **WHEN** a task with the date 2026-12-02 is written
- **THEN** the line contains `📅 2026-12-02`

#### Scenario: Write with the scheduled emoji
- **GIVEN** the selected date emoji is `⏳`
- **WHEN** the plugin reads and writes `- [ ] a 📅 2026-12-02`
- **THEN** the written line is `- [ ] a ⏳ 2026-12-02`
