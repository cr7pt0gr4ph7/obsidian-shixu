## ADDED Requirements

### Requirement: German keywords and formats

With German enabled, the plugin SHALL recognize these German keywords with the same meaning as
their English counterparts. Umlauts MAY also be written as `ae`, `oe`, `ue` (e.g. `uebermorgen`).

| Meaning | German |
| --- | --- |
| today, tomorrow, +2 days, +3 days | `heute`, `morgen`, `übermorgen`, `in 3 tagen` |
| weekend, this weekend, coming weekend, next weekend | `wochenende`/`am wochenende`, `dieses wochenende`, `kommendes wochenende`, `nächstes wochenende` |
| end of month | `monatsende`, `ende des monats` |
| weekdays | `montag` … `samstag`/`sonnabend`, `sonntag`; prefixes `diesen`/`dieser`/`diese`/`am` (this) and `nächsten`/`nächster`/`nächste` (next) |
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
- **GIVEN** German is enabled and today is Saturday 2026-12-05
- **THEN** `freitag`, `diesen freitag` and `am freitag` give 2026-12-11, and `nächsten montag` gives 2026-12-14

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

## MODIFIED Requirements

### Requirement: Recognized languages

The plugin SHALL recognize the keywords of the languages enabled under Settings → "Quick add
parsing" (any combination of English, Chinese and German; English and Chinese by default). `#tags`, times such as `15:30` and dates such
as `12/9` and `2026-12-09` SHALL always be recognized, even with no language enabled. Keywords SHALL
be matched case-insensitively.

#### Scenario: English only
- **GIVEN** only English is enabled and today is Saturday 2026-12-05
- **WHEN** the user enters `Report tomorrow 3pm important #work`
- **THEN** the task is titled `Report`, dated 2026-12-06, timed 15:00, important and tagged `work`

#### Scenario: Chinese keywords ignored when Chinese is disabled
- **GIVEN** only English is enabled
- **WHEN** the user enters `周报 明天`
- **THEN** the title is `周报 明天` and no date is set

#### Scenario: No language enabled
- **GIVEN** no language is enabled
- **WHEN** the user enters `Plan 12/9 15:30 tomorrow`
- **THEN** the date is December 9 and the time 15:30, and `tomorrow` stays in the title

#### Scenario: Both languages by default
- **GIVEN** the setting "Quick add parsing" was never changed and today is Saturday 2026-12-05
- **WHEN** the user enters `Report tomorrow 下午3点`
- **THEN** the task is titled `Report`, dated 2026-12-06 and timed 15:00

#### Scenario: English keywords ignored when English is disabled
- **GIVEN** only Chinese is enabled and today is Saturday 2026-12-05
- **WHEN** the user enters `x tomorrow 明天`
- **THEN** the title is `x tomorrow` and the date is 2026-12-06

#### Scenario: Always recognized without a language
- **GIVEN** no language is enabled and today is 2026-12-05
- **WHEN** the user enters `Plan 2026-12-09 #work`
- **THEN** the title is `Plan`, the date 2026-12-09 and the tag `work`

#### Scenario: Language-specific times need their language
- **GIVEN** no language is enabled
- **WHEN** the user enters `x 9:30am 下午3点`
- **THEN** no time is set and the title is `x 9:30am 下午3点`

#### Scenario: Case-insensitive keywords
- **GIVEN** English is enabled and today is 2026-12-05
- **WHEN** the user enters `Call TOMORROW`
- **THEN** the title is `Call` and the date 2026-12-06

#### Scenario: German off by default
- **GIVEN** the setting "Quick add parsing" was never changed
- **WHEN** the user enters `Bericht morgen`
- **THEN** the title is `Bericht morgen` and no date is set

### Requirement: Keyword help in the settings

Each language's toggle under "Quick add parsing" SHALL list the dates, weekdays, repeat and
priority keywords that language recognizes and examples of combined forms and times, generated from
the same keyword table the parser uses.

#### Scenario: English description
- **WHEN** the user opens the settings
- **THEN** the English toggle's description lists e.g. `tomorrow`, `tmr`, `next friday`, `every 2 weeks`, `important` and `3pm`

#### Scenario: Chinese description
- **WHEN** the user opens the settings
- **THEN** the Chinese toggle's description lists e.g. `明天`, `下周五`, `每3周`, `重要` and `下午3点半`

#### Scenario: German description
- **WHEN** the user opens the settings
- **THEN** the German toggle's description lists e.g. `morgen`, `nächsten freitag`, `alle 3 wochen`, `wichtig` and `15 uhr`

#### Scenario: Help follows the keyword table
- **GIVEN** a keyword is recognized by the parser, e.g. `eom`
- **THEN** it is listed in the description of its language's toggle
