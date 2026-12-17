## ADDED Requirements

### Requirement: Weekly repeat on a weekday

`每周一` … `每周日` (also `每周天`, `每星期一` … `每星期日`/`每星期天`) and, with English enabled,
`every monday` … `every sunday` SHALL set the repeat rule `every week` and the date to the next such
weekday (today if it is that weekday).

#### Scenario: Every Monday in Chinese
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user enters `每周一 例会`
- **THEN** the title is `例会`, the repeat rule is `every week` and the date is 2026-12-07

#### Scenario: Every Friday in English
- **GIVEN** today is Saturday 2026-12-05 and English is enabled
- **WHEN** the user enters `Team lunch every friday`
- **THEN** the title is `Team lunch`, the repeat rule is `every week` and the date is 2026-12-11

#### Scenario: Today is that weekday
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user enters `每周六 打扫`
- **THEN** the title is `打扫`, the repeat rule is `every week` and the date is 2026-12-05
