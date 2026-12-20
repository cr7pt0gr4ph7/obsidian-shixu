## MODIFIED Requirements

### Requirement: Times

The plugin SHALL recognize `H:MM` / `HH:MM` (24-hour), with English enabled `3pm`, `9:30am`,
`3:30 pm`, `12 pm`, `3 p.m.`, and with Chinese enabled `9点`, `9点半`, `9点15分` with an optional period word:
`下午`, `傍晚` and `晚上` add 12 hours to hours 1–11, `中午` adds 12 hours to hours 1–5, and `凌晨`,
`早上`, `上午` keep the hour. Out-of-range values SHALL be left in the title, and version-like text
such as `1.2.3` SHALL NOT be read as a time.

#### Scenario: Chinese evening time
- **WHEN** the user enters `跑步 晚上8点15分`
- **THEN** the time is 20:15

#### Scenario: Noon and midnight in English
- **WHEN** the user enters `12 pm` or `12am`
- **THEN** `12 pm` gives 12:00 and `12am` gives 00:00

#### Scenario: 24-hour times
- **WHEN** the user enters `x 7:05`
- **THEN** the time is 07:05

#### Scenario: English times
- **GIVEN** English is enabled
- **THEN** `9:30am` gives 09:30 and `3 p.m.` and `3pm` give 15:00

#### Scenario: English time with a space before pm
- **GIVEN** English is enabled
- **WHEN** the user enters `Call Bob 3:30 pm`
- **THEN** the title is `Call Bob` and the time 15:30

#### Scenario: Chinese times
- **GIVEN** Chinese is enabled
- **THEN** `9点` gives 09:00, `9点半` gives 09:30 and `9点15分` gives 09:15

#### Scenario: Period words
- **GIVEN** Chinese is enabled
- **THEN** `下午3点` gives 15:00, `傍晚6点` gives 18:00, `中午1点` gives 13:00, `中午12点` gives 12:00, `中午6点` gives 06:00, `凌晨2点` gives 02:00 and `上午9点` gives 09:00

#### Scenario: Out-of-range time
- **WHEN** the user enters `x 25:00`
- **THEN** no time is set and the title is `x 25:00`

#### Scenario: Version number
- **WHEN** the user enters `Release 1.2.3`
- **THEN** no time is set and the title is `Release 1.2.3`
