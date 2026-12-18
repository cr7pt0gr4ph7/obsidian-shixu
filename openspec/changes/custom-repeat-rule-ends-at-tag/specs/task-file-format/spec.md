## MODIFIED Requirements

### Requirement: Repeat rule syntax

A repeat rule of the standard form `every [N] day|weekday|week|month|year[s]` SHALL be read
case-insensitively and stored in lower case. Any other text after `🔁` SHALL be kept verbatim as
a custom rule, up to the next attribute marker (`➕`, `🛫`, `📅`, `⏳`, `⏰`, `✅`, `❌`, `⏫`, `🔺`,
`[`) or tag (a `#` that starts a tag, see "Tag recognition").

#### Scenario: Standard rule
- **WHEN** the plugin reads `- [ ] a 🔁 Every 2 Weeks`
- **THEN** the repeat rule is `every 2 weeks`

#### Scenario: Custom rule ends at the next marker
- **WHEN** the plugin reads `- [ ] a 🔁 每天 ⏳ 2026-12-05`
- **THEN** the repeat rule is `每天` and the date is 2026-12-05

#### Scenario: Custom rule ends at a tag or priority
- **WHEN** the plugin reads `- [ ] a 🔁 每天 #work ⏫`
- **THEN** the repeat rule is `每天`, the task has the tag `work` and is important

#### Scenario: Upper-case single-period rule
- **WHEN** the plugin reads `- [ ] a 🔁 EVERY WEEKDAY`
- **THEN** the repeat rule is `every weekday`

#### Scenario: Interval in days
- **WHEN** the plugin reads `- [ ] a 🔁 every 3 days`
- **THEN** the repeat rule is `every 3 days`

#### Scenario: Tag at the end of the line
- **WHEN** the plugin reads `- [ ] a 🔁 每天 #work`
- **THEN** the repeat rule is `每天` and the task has the tag `work`
- **AND** the next save writes `- [ ] a #work 🔁 每天`

#### Scenario: Text after a tag that ends a custom rule
- **WHEN** the plugin reads `- [ ] a 🔁 每天 #work 晚上`
- **THEN** the repeat rule is `每天`, the task has the tag `work` and its title is `a 晚上`

#### Scenario: `#` that does not start a tag
- **WHEN** the plugin reads `- [ ] a 🔁 每周 C# 课 #3`
- **THEN** the repeat rule is `每周 C# 课 #3` and the task has no tags
