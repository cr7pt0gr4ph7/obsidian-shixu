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
| `next weekend` | `下周末`, `下个周末` | the same as `next saturday`: Saturday of the next calendar week (Monday to Sunday) |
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
- **THEN** `next weekend`, `下周末`, `coming weekend` and `weekend` give 2026-12-12, the Saturday of the next calendar week

#### Scenario: End of month in Chinese
- **GIVEN** today is 2026-12-05
- **THEN** `end of month` and `月底` give 2026-12-31

### Requirement: Weekday dates

The plugin SHALL recognize these weekday dates:

| English | Chinese | Date |
| --- | --- | --- |
| `monday` … `sunday`, `this friday` | `周一`/`星期一` … `周日`/`周天`/`星期日`/`星期天`, `本周五` | the next such weekday (today if it is that weekday) |
| `coming monday` … | | the next such weekday after today (1–7 days ahead, never today) |
| `next monday` … | `下周一` … | that weekday in the next calendar week; weeks run from Monday to Sunday |

#### Scenario: Weekdays
- **GIVEN** today is Saturday 2026-12-05
- **THEN** `周五` gives 2026-12-11, `下周一` gives 2026-12-07 and `monday` gives 2026-12-07

#### Scenario: Today's weekday
- **GIVEN** today is Saturday 2026-12-05
- **THEN** `saturday` and `周六` give 2026-12-05, while `next saturday`, `下周六` and `coming saturday` give 2026-12-12

#### Scenario: This and Chinese variants
- **GIVEN** today is Saturday 2026-12-05
- **THEN** `this friday`, `friday` and `本周五` give 2026-12-11, and `星期天`, `周天` and `周日` give 2026-12-06

#### Scenario: Next weekday in the middle of the week
- **GIVEN** today is Wednesday 2026-12-09
- **THEN** `next friday` and `下周五` give 2026-12-18 and `next monday` and `下周一` give 2026-12-14, while `friday`, `this friday` and `coming friday` give 2026-12-11

#### Scenario: Next weekday on a Sunday
- **GIVEN** today is Sunday 2026-12-06
- **THEN** `next monday` and `下周一` give 2026-12-07 and `next sunday` gives 2026-12-13

#### Scenario: Coming weekday on that weekday
- **GIVEN** today is Friday 2026-12-11
- **THEN** `coming friday` gives 2026-12-18, while `friday` and `this friday` give 2026-12-11

### Requirement: Keyword help in the settings

Each language's toggle under "Quick add parsing" SHALL list the dates, weekdays, repeat and
priority keywords that language recognizes and examples of combined forms and times, generated from
the same keyword table the parser uses.

#### Scenario: English description
- **WHEN** the user opens the settings
- **THEN** the English toggle's description lists e.g. `tomorrow`, `tmr`, `next friday`, `this friday`, `coming friday`, `every 3 weeks`, `important` and `3pm`

#### Scenario: Chinese description
- **WHEN** the user opens the settings
- **THEN** the Chinese toggle's description lists e.g. `明天`, `下周五`, `每3周`, `重要` and `下午3点半`

#### Scenario: German description
- **WHEN** the user opens the settings
- **THEN** the German toggle's description lists e.g. `morgen`, `nächsten freitag`, `diesen freitag`, `kommenden freitag`, `alle 3 wochen`, `wichtig` and `15 uhr`

#### Scenario: Help follows the keyword table
- **GIVEN** a keyword is recognized by the parser, e.g. `eom`
- **THEN** it is listed in the description of its language's toggle

### Requirement: German keywords and formats

With German enabled, the plugin SHALL recognize these German keywords with the same meaning as
their English counterparts. Umlauts MAY also be written as `ae`, `oe`, `ue` (e.g. `uebermorgen`).

| Meaning | German |
| --- | --- |
| today, tomorrow, +2 days, +3 days | `heute`, `morgen`, `übermorgen`, `in 3 tagen` |
| weekend, this weekend, coming weekend, next weekend | `wochenende`/`am wochenende`, `dieses wochenende`, `kommendes wochenende`, `nächstes wochenende` |
| end of month | `monatsende`, `ende des monats` |
| weekdays | `montag` … `samstag`/`sonnabend`, `sonntag`; prefixes `diesen`/`dieser`/`diese`/`am` (this), `kommenden`/`kommender`/`kommende` (coming) and `nächsten`/`nächster`/`nächste` (next) |
| repeat | `täglich`/`jeden tag`, `werktags`/`jeden werktag`/`an werktagen`, `wöchentlich`/`jede woche`, `monatlich`/`jeden monat`, `jährlich`/`jedes jahr` |
| intervals | `alle`/`jeden`/`jede`/`jedes` + N + `tage`/`wochen`/`monate`/`jahre` (also singular and dative forms) |
| weekly on a weekday | `jeden montag` … `jeden sonntag` |
| priority | `wichtig`, `dringend`, `wichtig und dringend`, `dringend und wichtig` |

It SHALL also recognize the times `H Uhr`, `H:MM Uhr` and `H.MM Uhr` (24-hour, optionally preceded
by `um`) and the dates `D.M.` and `D.M.YYYY`. `D.M.` SHALL follow the same year rule as `M/D`.
Out-of-range or invalid values SHALL be left in the title.

#### Scenario: German sentence
- **GIVEN** German is enabled and today is Saturday 2026-12-05
- **WHEN** the user enters `Bericht morgen um 15 Uhr wichtig #arbeit`
- **THEN** the task is titled `Bericht`, dated 2026-12-06, timed 15:00, important and tagged `arbeit`

#### Scenario: German weekdays
- **GIVEN** German is enabled and today is Wednesday 2026-12-09
- **THEN** `freitag`, `diesen freitag`, `am freitag` and `kommenden freitag` give 2026-12-11, and `nächsten freitag` and `nächster freitag` give 2026-12-18

#### Scenario: German repeat
- **GIVEN** German is enabled and today is Saturday 2026-12-05
- **THEN** `täglich` gives `every day`, `alle 2 wochen` gives `every 2 weeks`, and `jeden montag` gives `every week` dated 2026-12-07

#### Scenario: German times and dates
- **GIVEN** German is enabled and today is 2026-12-05
- **THEN** `9:30 uhr` gives 09:30, `9.30 uhr` gives 09:30, `9.12.` gives 2026-12-09 and `1.2.2027` gives 2027-02-01

#### Scenario: Spelling without umlauts
- **GIVEN** German is enabled and today is Saturday 2026-12-05
- **THEN** `uebermorgen` and `übermorgen` give 2026-12-07

#### Scenario: German ignored when German is disabled
- **GIVEN** only English and Chinese are enabled
- **WHEN** the user enters `Bericht morgen 15 Uhr 9.12.`
- **THEN** the title is `Bericht morgen 15 Uhr 9.12.` and no date or time is set
