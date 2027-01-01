## ADDED Requirements

### Requirement: Time ranges

The plugin SHALL recognize a time range as the time of its start and the estimate of the minutes to its end: two times
as in "Times" joined by `-` or `–` (with or without spaces), with English enabled also by ` to `, with German enabled also by ` bis `, and with Chinese enabled
also by `到` or `至`. In English a range whose start has no `am`/`pm` SHALL take the end's if that gives a start before
the end (`3-4:30pm`); in Chinese the period word of the start SHALL also apply to an end without one (`下午3点到4点`).
An end before the start SHALL mean the next day. A range SHALL win over an estimate keyword in the same text. It SHALL
be switched off together with the time (see "Parts switched off"), and the preview SHALL show it as
`<start>–<end>` with "Estimate <length>".

#### Scenario: English range
- **GIVEN** English is enabled
- **WHEN** the user enters `Review 3pm-4:30pm`
- **THEN** the title is `Review`, the time 15:00 and the estimate 1h30m

#### Scenario: Shared pm
- **GIVEN** English is enabled
- **WHEN** the user enters `Call 3-4:30pm`
- **THEN** the time is 15:00 and the estimate 1h30m

#### Scenario: 24-hour range
- **WHEN** the user enters `Workshop 15:00 - 16:30`
- **THEN** the time is 15:00 and the estimate 1h30m

#### Scenario: English range with to
- **GIVEN** English is enabled
- **WHEN** the user enters `Lunch 12pm to 1pm`
- **THEN** the time is 12:00 and the estimate 1h

#### Scenario: Chinese range
- **GIVEN** Chinese is enabled
- **WHEN** the user enters `开会 下午3点到4点` or `开会 3点到4点半`
- **THEN** the first gives the time 15:00 and the estimate 1h, the second the time 03:00 and the estimate 1h30m

#### Scenario: Preview of a range
- **WHEN** the user types `Review 15:00-16:30` in the quick add input
- **THEN** the preview shows `15:00–16:30` and "Estimate 1h30m"

#### Scenario: Range and estimate keyword
- **GIVEN** English is enabled
- **WHEN** the user enters `Review 3pm-4pm est 2h`
- **THEN** the estimate is 1h and the title is `Review est 2h`
