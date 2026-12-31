## MODIFIED Requirements

### Requirement: Writing blocked-by links

The plugin SHALL write a task's blockers after `[order::N]` and the goal fields and before the waiting fields and the
completion date: with emoji shorthands on as one `⛔[[…]]` per blocker, separated
by spaces, and with them off as one `[blockedBy::…]` field with the links separated by
`, `, using the configured field name. A task without blockers SHALL get neither.

#### Scenario: Written as a field
- **GIVEN** emoji shorthands are off
- **WHEN** the plugin reads and writes `- [ ] b ⛔[[Work#^inv1]] ⛔[[Home#^key]] 📅 2026-12-07`
- **THEN** the written line is `- [ ] b 📅 2026-12-07 [blockedBy::[[Work#^inv1]], [[Home#^key]]]`

#### Scenario: Written as emojis
- **GIVEN** emoji shorthands are on
- **WHEN** the plugin reads and writes `- [ ] b [blockedBy::[[Work#^inv1]], [[Home#^key]]] 📅 2026-12-07`
- **THEN** the written line is `- [ ] b 📅 2026-12-07 ⛔[[Work#^inv1]] ⛔[[Home#^key]]`

#### Scenario: Position on the line
- **GIVEN** emoji shorthands are off and today is 2026-12-05
- **WHEN** the user completes `- [ ] b [blockedBy::[[Work#^inv1]]] [order::2] ^b1`
- **THEN** the line becomes `- [x] b [order::2] [blockedBy::[[Work#^inv1]]] ✅ 2026-12-05 ^b1`
