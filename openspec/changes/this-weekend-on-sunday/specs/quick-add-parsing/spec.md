## MODIFIED Requirements

### Requirement: Dates

The plugin SHALL recognize these dates relative to today:

| English | Chinese | Date |
| --- | --- | --- |
| `today` | `今天` | today |
| `tomorrow`, `tmr` | `明天` | +1 day |
| `day after tomorrow` | `后天` | +2 days |
| `in 3 days` | `大后天` | +3 days |
| `weekend` | `周末` | the coming Saturday (today if Saturday) |
| `this weekend` | `本周末`, `这周末` | today on a Saturday or Sunday, otherwise the coming Saturday |
| `coming weekend` | | the next Saturday after today (1–7 days ahead) |
| `next weekend` | `下周末`, `下个周末` | the same as `next saturday`: Saturday of the following week (7–13 days ahead) |
| `end of month`, `eom` | `月底` | last day of the month |

#### Scenario: End of month
- **GIVEN** today is 2026-12-05
- **WHEN** the user enters `Pay bills eom`
- **THEN** the date is 2026-12-31

#### Scenario: Relative dates
- **GIVEN** today is Saturday 2026-12-05
- **THEN** `today` and `今天` give 2026-12-05, `tomorrow`, `tmr` and `明天` give 2026-12-06, `day after tomorrow` and `后天` give 2026-12-07, and `in 3 days` and `大后天` give 2026-12-08

#### Scenario: Weekend on a Saturday
- **GIVEN** today is Saturday 2026-12-05
- **THEN** `weekend`, `this weekend`, `周末`, `本周末` and `这周末` give 2026-12-05

#### Scenario: This weekend on a Sunday
- **GIVEN** today is Sunday 2026-12-06
- **THEN** `this weekend`, `本周末` and `这周末` give 2026-12-06, while `weekend` and `周末` give 2026-12-12

#### Scenario: This weekend on a weekday
- **GIVEN** today is Wednesday 2026-12-09
- **THEN** `this weekend`, `本周末` and `这周末` give 2026-12-12, the same as `weekend`

#### Scenario: Weekend on a weekday
- **GIVEN** today is Wednesday 2026-12-09
- **THEN** `weekend` gives Saturday 2026-12-12

#### Scenario: Next and coming weekend on a Saturday
- **GIVEN** today is Saturday 2026-12-05
- **THEN** `next weekend`, `下周末`, `下个周末` and `coming weekend` give 2026-12-12, the same as `next saturday`

#### Scenario: Next and coming weekend on a weekday
- **GIVEN** today is Wednesday 2026-12-09
- **THEN** `next weekend`, `下周末` and `下个周末` give 2026-12-19, the same as `next saturday`, while `coming weekend` gives 2026-12-12

#### Scenario: Next and coming weekend on a Sunday
- **GIVEN** today is Sunday 2026-12-06
- **THEN** `next weekend` and `下周末` give 2026-12-19, while `coming weekend` and `weekend` give 2026-12-12

#### Scenario: End of month in Chinese
- **GIVEN** today is 2026-12-05
- **THEN** `end of month` and `月底` give 2026-12-31
