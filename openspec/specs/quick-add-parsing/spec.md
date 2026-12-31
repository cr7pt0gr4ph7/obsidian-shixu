# quick-add-parsing Specification

## Purpose

Defines the natural-language parsing of a new task's text: tags, dates, times, repeat rules and
priority are recognized in English, Chinese and/or German, removed from the title and applied to the
task. The same parser drives the live preview in the "New task" dialog.

## Requirements

### Requirement: Recognized languages

The plugin SHALL recognize the keywords of the languages enabled under Settings → "General"
→ "Quick add languages" (any combination of English, Chinese and German; English and Chinese by default). `#tags`, times such as `15:30` and dates such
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
- **GIVEN** the setting "Quick add languages" was never changed and today is Saturday 2026-12-05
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
- **GIVEN** the setting "Quick add languages" was never changed
- **WHEN** the user enters `Bericht morgen`
- **THEN** the title is `Bericht morgen` and no date is set

### Requirement: Whole-word keywords

Keywords SHALL only be recognized as whole, whitespace-separated words (multi-word keywords may
contain any whitespace). A keyword ending in a Chinese character at the very start of the text MAY
be directly followed by more text. Repeat keywords SHALL only be split off in that way when they
start with `每`, and a keyword SHALL NOT be split off if it is the start of a longer date word.

#### Scenario: Chinese prefix without spaces
- **GIVEN** today is 2026-12-05
- **WHEN** the user enters `明天下午3点评审`
- **THEN** the title is `评审`, the date 2026-12-06 and the time 15:00

#### Scenario: Keyword inside a word
- **WHEN** the user enters `工作日志`
- **THEN** no repeat rule is set and the title is unchanged

#### Scenario: English keyword inside a word
- **GIVEN** English is enabled
- **WHEN** the user enters `Todays plan`
- **THEN** no date is set

#### Scenario: Multi-word keyword with any whitespace
- **GIVEN** English is enabled and today is 2026-12-05
- **WHEN** the user enters `x day   after` followed by a tab and `tomorrow`
- **THEN** the title is `x` and the date 2026-12-07

#### Scenario: Chinese repeat prefix
- **WHEN** the user enters `每天跑步`
- **THEN** the title is `跑步` and the repeat rule is `every day`

#### Scenario: Chinese date prefix
- **GIVEN** today is 2026-12-05
- **WHEN** the user enters `后天见`
- **THEN** the title is `见` and the date 2026-12-07

#### Scenario: Chinese keyword not at the start
- **WHEN** the user enters `开会明天`
- **THEN** no date is set and the title is `开会明天`

### Requirement: Dates

The plugin SHALL recognize these dates relative to today:

| English | Chinese | Date |
| --- | --- | --- |
| `today` | `今天` | today |
| `tomorrow`, `tmr` | `明天` | +1 day |
| `day after tomorrow` | `后天` | +2 days |
| | `大后天` | +3 days |
| `in N days`, `in 1 day` | `N天后`, `N天之后` | +N days, N from 1 to 365 |
| `weekend` | `周末` | the coming Saturday (today if Saturday) |
| `this weekend` | `本周末`, `这周末` | today on a Saturday or Sunday, otherwise the coming Saturday |
| `coming weekend` | | the next Saturday after today (1–7 days ahead) |
| `next weekend` | `下周末`, `下个周末` | the same as `next saturday`: Saturday of the next calendar week (Monday to Sunday) |
| `end of month`, `eom` | `月底` | last day of the month |

Another number of days SHALL be left in the title.

#### Scenario: End of month
- **GIVEN** today is 2026-12-05
- **WHEN** the user enters `Pay bills eom`
- **THEN** the date is 2026-12-31

#### Scenario: Relative dates
- **GIVEN** today is Saturday 2026-12-05
- **THEN** `today` and `今天` give 2026-12-05, `tomorrow`, `tmr` and `明天` give 2026-12-06, `day after tomorrow` and `后天` give 2026-12-07, and `in 3 days` and `大后天` give 2026-12-08

#### Scenario: Any number of days
- **GIVEN** today is Saturday 2026-12-05
- **THEN** `in 1 day` and `1天后` give 2026-12-06, `in 5 days`, `5天后`, `5 天后` and `5天之后` give 2026-12-10, `in 30 days` gives 2027-01-04 and `in 365 days` gives 2027-12-05

#### Scenario: Number of days out of range
- **WHEN** the user enters `Call Bob in 0 days` or `Call Bob in 366 days`
- **THEN** no date is set and the text stays the title

#### Scenario: Chinese number of days before the text
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user enters `5天后交报告`
- **THEN** the title is `交报告` and the date 2026-12-10, while `3天后端开发` sets no date, as `后端` is a word of its own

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

### Requirement: Numeric dates

The plugin SHALL also recognize `YYYY-MM-DD`, `M/D` and (Chinese) `M月D日` / `M月D号`. `M/D` and `M月D日`
SHALL mean the current year, or the next year if that date is more than 180 days in the past.
Invalid dates (e.g. `2/30`) SHALL be left in the title.

#### Scenario: Month/day in the past
- **GIVEN** today is 2026-12-05
- **WHEN** the user enters `Plan 1/10`
- **THEN** the date is 2027-01-10

#### Scenario: Numeric forms
- **GIVEN** today is 2026-12-05
- **THEN** `2026-12-09`, `12/9`, `12月9日` and `12月9号` all give 2026-12-09

#### Scenario: Recent past stays in the current year
- **GIVEN** today is 2026-12-05
- **WHEN** the user enters `Plan 7/1`
- **THEN** the date is 2026-07-01

#### Scenario: More than 180 days ago
- **GIVEN** today is 2026-12-05
- **WHEN** the user enters `Plan 6/1`
- **THEN** the date is 2027-06-01

#### Scenario: Invalid date
- **WHEN** the user enters `x 2/30` or `x 2026-02-30`
- **THEN** no date is set and the text stays in the title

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

### Requirement: Repeat rules

The plugin SHALL recognize `daily` / `every day` / `每天`, `every weekday` / `weekdays` /
`每个工作日` / `工作日`, `weekly` / `every week` / `每周`, `monthly` / `every month` / `每月`,
`yearly` / `every year` / `每年`, and intervals `every N days|weeks|months|years` / `每N天|周|个月|年`.
An interval of 1 SHALL give the single-period rule (`every week`); larger intervals SHALL give
`every N <unit>s`.

#### Scenario: Interval
- **WHEN** the user enters `每2周 复盘`
- **THEN** the title is `复盘` and the repeat rule is `every 2 weeks`

#### Scenario: Single-period keywords
- **THEN** `daily` and `every day` give `every day`; `weekdays`, `every weekday`, `工作日` and `每个工作日` give `every weekday`; `weekly` gives `every week`; `monthly` gives `every month`; `yearly` and `每年` give `every year`

#### Scenario: English intervals
- **THEN** `every 3 days` gives `every 3 days`, `every 2 years` gives `every 2 years` and `每3个月` gives `every 3 months`

#### Scenario: Interval of one
- **WHEN** the user enters `x every 1 week` or `x 每1周`
- **THEN** the repeat rule is `every week`

### Requirement: Priority

The plugin SHALL recognize `important` / `重要` (important), `urgent` / `紧急` (urgent), and
`important and urgent`, `urgent and important`, `重要且紧急`, `紧急且重要` and `!!` (both). Priority
keywords SHALL only be recognized as separate words.

#### Scenario: Both flags
- **WHEN** the user enters `Fix outage !!`
- **THEN** the task is important and urgent and titled `Fix outage`

#### Scenario: Single flags
- **THEN** `important` and `重要` make the task important, and `urgent` and `紧急` make it urgent

#### Scenario: Combined keywords
- **THEN** `important and urgent`, `urgent and important`, `重要且紧急` and `紧急且重要` make the task important and urgent

#### Scenario: Not inside a word
- **WHEN** the user enters `importantly x` or `x!!`
- **THEN** the task is neither important nor urgent and the text stays in the title

### Requirement: Title fallback

If nothing but keywords was entered, the whole input SHALL be used as the title.

#### Scenario: Only a keyword
- **WHEN** the user enters `tomorrow`
- **THEN** the task is titled `tomorrow` and dated tomorrow

#### Scenario: Only keywords
- **GIVEN** today is 2026-12-05
- **WHEN** the user enters `tomorrow 3pm`
- **THEN** the task is titled `tomorrow 3pm`, dated 2026-12-06 and timed 15:00

#### Scenario: Only a tag
- **WHEN** the user enters `#work`
- **THEN** the task is titled `#work` and tagged `work`

#### Scenario: Only fields
- **WHEN** the user enters `waiting for Alice`
- **THEN** the task is titled `waiting for Alice` and waits for Alice

### Requirement: Editing a title

When an existing title is edited with quick add, `#tags` SHALL be read anywhere in the new title, and everything else
(dates, deadlines, times, repeat rules, priority, estimate, people, blockers and links) only in the text after the last
word kept from the old title. Words SHALL be compared without regard to case and to
punctuation at their end; a link, an inline field, a placeholder and
a Chinese character SHALL each count as one word, and text written directly after a kept word belongs to it. When no
word of the old title is kept, the new title SHALL be read as a whole, like a new task's.

#### Scenario: Typo next to a keyword
- **WHEN** the title `Pln today panel` is changed to `Plan today panel`
- **THEN** the title is `Plan today panel` and no date is recognized

#### Scenario: Keyword added at the end
- **WHEN** the title `Pln today panel` is changed to `Plan today panel tomorrow !!`
- **THEN** the title is `Plan today panel`, and tomorrow's date, important and urgent are recognized

#### Scenario: Keyword added elsewhere
- **WHEN** the title `Call Anna` is changed to `Call tomorrow Anna`
- **THEN** the title is `Call tomorrow Anna` and no date is recognized

#### Scenario: Tag anywhere
- **WHEN** the title `Call Anna` is changed to `#phone Call Anna`
- **THEN** the title is `Call Anna` and the tag `phone` is recognized

#### Scenario: Title replaced
- **WHEN** the title `Call Anna` is changed to `Tomorrow buy milk`
- **THEN** the title is `buy milk` and tomorrow's date is recognized

### Requirement: Parts switched off

A text SHALL be readable with some of its parts switched off: the date, deadline, time, repeat rule, priority, estimate
or the people waited for, each as a whole, and each single tag, blocker and link. A part that is off SHALL NOT be used,
and its words SHALL stay in the title where they were typed; the other parts SHALL be read as if nothing was off. Words
that several parts are read from SHALL stay when one of them is off. What would make the words an attribute again when
the task's line is read SHALL be left out: the `#` of a tag, the emoji in front of a value, and the name and brackets of
an inline field, whose value then stands at the end of the title.

#### Scenario: Date switched off
- **WHEN** `Call Anna tomorrow 3pm` is read with the date off
- **THEN** the title is `Call Anna tomorrow`, the time is 15:00 and there is no date

#### Scenario: One of several tags
- **WHEN** `Fix #Sharp bug #work` is read with the tag `Sharp` off
- **THEN** the title is `Fix Sharp bug` and the only tag is `work`

#### Scenario: Words read as two parts
- **WHEN** `Water plants every monday` is read with the repeat rule off
- **THEN** the title is `Water plants every monday`, the date is the next Monday and the task does not repeat

#### Scenario: Written form switched off
- **WHEN** `Report [estimate::2h]` is read with the estimate off
- **THEN** the title is `Report 2h` and there is no estimate

### Requirement: Live preview

While the user types a title in the "New task" dialog, the plugin SHALL show chips for the
recognized date (with the selected date emoji and a relative date), time, repeat rule, priority,
tags, estimate, people waited for, blockers and links. The preview SHALL be hidden when nothing is recognized.

#### Scenario: Preview chips
- **WHEN** the user types `Report tomorrow 3pm #work`
- **THEN** chips for tomorrow's date, ⏰ 15:00 and `#work` are shown below the title

#### Scenario: Selected date emoji
- **GIVEN** the selected date emoji is `⏳`
- **WHEN** the user types `Report tomorrow`
- **THEN** the date chip reads `⏳ Tomorrow`

#### Scenario: Repeat and priority chips
- **WHEN** the user types `Standup daily important`
- **THEN** chips for `🔁 Daily` and "Important" are shown

#### Scenario: Nothing recognized
- **WHEN** the user types `Buy bread`
- **THEN** no preview is shown

### Requirement: Switching chips off

Each chip of the live preview SHALL have an "x", and a click anywhere on the chip SHALL switch it off: it stays in its
place with its text struck through, and what it stands for is not used (see "Parts switched off"). When the pointer comes
back to a chip that is off, its "x" SHALL turn into a checkmark, and a click SHALL switch it on again; without a pointer
that hovers, a chip that is off SHALL always show the checkmark. A tooltip SHALL say what a click does ("Keep as text",
"Use again"). Clicks on chips SHALL leave the focus in the field.

What is off SHALL be remembered while the text changes, also while the chip is gone from it, until the task is saved or
the text is discarded: by kind for the date, deadline, time, repeat rule, priority, estimate and people, and by value for
tags, blockers and links. This SHALL apply wherever the preview is shown.

#### Scenario: Chip switched off and on again
- **GIVEN** the field holds `Call Anna tomorrow #phone`
- **WHEN** the user clicks the chip "Tomorrow", moves the pointer away and back, and clicks it again
- **THEN** the chip is struck through after the first click, shows a checkmark when the pointer is back, and is on again after the second click

#### Scenario: Saved without the chip
- **GIVEN** the title `Call Anna` was changed to `Call Anna tomorrow #phone` and the chip "Tomorrow" is off
- **WHEN** the user presses Enter
- **THEN** the task is titled `Call Anna tomorrow`, tagged `phone` and has no date

#### Scenario: Remembered while typing
- **GIVEN** the chips "Tomorrow" and `#phone` were switched off
- **WHEN** the user changes `tomorrow` to `today`, and removes and types `#phone` again
- **THEN** the chips "Today" and `#phone` are off

### Requirement: Keyword help in the settings

Each language's toggle under "Quick add languages" SHALL list the dates, weekdays, repeat and
priority keywords that language recognizes and examples of combined forms and times, generated from
the same keyword table the parser uses.

#### Scenario: English description
- **WHEN** the user opens the settings
- **THEN** the English toggle's description lists e.g. `tomorrow`, `tmr`, `in 5 days`, `next friday`, `this friday`, `coming friday`, `every 3 weeks`, `important` and `3pm`

#### Scenario: Chinese description
- **WHEN** the user opens the settings
- **THEN** the Chinese toggle's description lists e.g. `明天`, `下周五`, `每3周`, `重要` and `下午3点半`

#### Scenario: German description
- **WHEN** the user opens the settings
- **THEN** the German toggle's description lists e.g. `morgen`, `nächsten freitag`, `diesen freitag`, `kommenden freitag`, `alle 3 wochen`, `wichtig` and `15 uhr`

#### Scenario: Help follows the keyword table
- **GIVEN** a keyword is recognized by the parser, e.g. `eom`
- **THEN** it is listed in the description of its language's toggle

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

#### Scenario: Preview of a weekly repeat
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user types `每周一 例会` in the "New task" dialog
- **THEN** the live preview shows the chips `📅 In 2 days` and `🔁 Weekly`

#### Scenario: Listed in the keyword help
- **THEN** the description of the Chinese toggle under "Quick add languages" lists `每周一` and that of the English toggle lists `every monday`

### Requirement: German keywords and formats

With German enabled, the plugin SHALL recognize these German keywords with the same meaning as
their English counterparts. Umlauts MAY also be written as `ae`, `oe`, `ue` (e.g. `uebermorgen`).

| Meaning | German |
| --- | --- |
| today, tomorrow, +2 days, +N days | `heute`, `morgen`, `übermorgen`, `in N tagen`/`in 1 tag` |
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

#### Scenario: German number of days
- **GIVEN** German is enabled and today is Saturday 2026-12-05
- **THEN** `in 1 tag` gives 2026-12-06 and `in 10 tagen` gives 2026-12-15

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

### Requirement: Deadlines

The plugin SHALL recognize a deadline keyword together with a date in any form the enabled languages
recognize (relative dates, weekday dates, numeric dates), set that date as the task's deadline and
remove both from the title:

| Language | Before the date | After the date |
| --- | --- | --- |
| English | `due`, `by`, `deadline` | |
| Chinese | `截止` | `截止`, `前`, `之前` |
| German | `bis`, `fällig`, `fällig am`, `frist` | |

A deadline keyword without a date directly next to it SHALL stay in the title. A date without a
deadline keyword SHALL be the task's date as before, so one text MAY give both. A text with only a
deadline SHALL give a task with that deadline and no date of its own; where the task is created with
a default date (see main-view "Context defaults for new tasks": the shown day, a day card, an hour slot), it
keeps that date. A time SHALL belong to the task, not to the deadline. The live preview SHALL show
a chip `🗓️` with the relative date for a recognized deadline, and each language's keyword help in the
settings SHALL list its deadline keywords.

#### Scenario: Date and deadline in English
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user enters `Report monday due next friday`
- **THEN** the task is titled `Report`, dated 2026-12-07, with the deadline 2026-12-11

#### Scenario: English keywords
- **GIVEN** today is Saturday 2026-12-05
- **THEN** `Report due friday`, `Report by friday` and `Report deadline 12/11` each give the title `Report`, no date and the deadline 2026-12-11

#### Scenario: Chinese keywords
- **GIVEN** today is Saturday 2026-12-05
- **THEN** `交报告 截止周五`, `交报告 周五截止`, `交报告 周五前` and `交报告 周五之前` each give the title `交报告`, no date and the deadline 2026-12-11

#### Scenario: Date and deadline in Chinese
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user enters `明天 写报告 周五前`
- **THEN** the task is titled `写报告`, dated 2026-12-06, with the deadline 2026-12-11

#### Scenario: German keywords
- **GIVEN** German is enabled and today is Saturday 2026-12-05
- **THEN** `Bericht bis freitag`, `Bericht fällig am freitag`, `Bericht faellig freitag` and `Bericht frist 11.12.` each give the title `Bericht`, no date and the deadline 2026-12-11

#### Scenario: Keyword without a date
- **WHEN** the user enters `Stand by the door` or `Pay membership dues`
- **THEN** the title is unchanged and the task has no deadline

#### Scenario: Keyword not next to the date
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user enters `Reply by email friday`
- **THEN** the title is `Reply by email`, the date is 2026-12-11 and the task has no deadline

#### Scenario: Time belongs to the task
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user enters `Report tomorrow 3pm due friday`
- **THEN** the task is dated 2026-12-06 at 15:00 with the deadline 2026-12-11

#### Scenario: Deadline on a day card
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user enters `Report due friday` in the add row of the card of 2026-12-07 in "My week"
- **THEN** the task is dated 2026-12-07 with the deadline 2026-12-11

#### Scenario: Preview chip
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user types `Report tomorrow due friday` in the "New task" dialog
- **THEN** chips for tomorrow's date and `🗓️ Fri` are shown below the title

#### Scenario: Keyword help
- **WHEN** the user opens the settings
- **THEN** the English toggle's description lists `due friday` and `by friday`, the Chinese one `截止周五` and `周五前`, and the German one `bis freitag`

### Requirement: Estimate, people, blockers and links

The plugin SHALL recognize an estimate, the people a task waits for, its blockers and its links, give
them to the new task and remove them with their keyword from the title. In every language setting it
SHALL read them as written in a task line (see task-file-format): `[estimate::2h]`, `[waiting::…]` with
`[since::…]`, `[blockedBy::…]`, `⛔[[…]]`, `[link::…]`, `🔗[[…]]` and the source link forms. A text that
is nothing else SHALL be left as it is. In the enabled languages it SHALL read them after a keyword, which
MAY be followed by a colon:

| Language | Estimate | People | Blockers | Links (colon needed) |
| --- | --- | --- | --- | --- |
| English | `estimate`, `est`, `takes` | `waiting for`, `waiting on` | `blocked by` | `link:` |
| Chinese | `预计`, `预估` | `等待` | `受阻于` | `链接：` |
| German | `dauert`, `dauer`, `schätzung` | `warten auf`, `warte auf`, `wartet auf` | `blockiert durch`, `blockiert von` | `link:` |

- An estimate SHALL be a duration with its unit directly after the keyword (`2h`, `1h30m`, `1.5 hours`,
  `30 min`, `2小时`, `1个半小时`, `半小时`, `2 std`) or hours and minutes (`1:30`). A number alone SHALL stay in
  the title.
- People SHALL be wikilinks anywhere in the text, or plain names at its end once dates, times, priority,
  tags and the other fields are taken out: in English and German one or more words with a capital first
  letter, in Chinese one word after a space or colon. In German, where every noun has a
  capital letter, plain names SHALL NOT count if one of their words is a common thing to wait for, such as
  `Antwort`, `Rückmeldung`, `Freigabe` or `Lieferung`, its plural or a compound ending in it
  (`Baugenehmigung`); other nouns do count. The task SHALL wait since today unless `[since::…]` says otherwise.
- Blockers SHALL be wikilinks; links SHALL be wikilinks, Markdown links to web pages and web addresses.
- Several people, blockers or links SHALL be separated by commas (`,`, `，` or `、`).

A keyword without such a value SHALL stay in the title. This SHALL work wherever quick add does: in the
"New task" dialog and its subtasks, a card's "Add task" line, subtasks typed in the details, list items
captured from a note and the plugin API's `addTask(text)`. The live preview SHALL show a chip for each:
"Estimate 1h30m", "Waiting for Alice, Bob", `⛔` with the blocker's title and `🔗` with the link's text. Each
language's keyword help in the settings SHALL list examples of all four.

#### Scenario: Estimate in English
- **WHEN** the user enters `Report est 90m`, `Report takes 1h30m`, `Report est 1.5 hours` or `Report est 1:30`
- **THEN** the task is titled `Report` and estimated at 1h30m

#### Scenario: Estimate in Chinese
- **WHEN** the user enters `写报告 预计1.5小时`, `写报告 预计1个半小时` or `写报告 预计 90分钟`
- **THEN** the task is titled `写报告` and estimated at 1h30m

#### Scenario: Keyword without a duration
- **WHEN** the user enters `It takes two`, `Report est 90` or `Send the estimate`
- **THEN** the title is the whole text and the task has no estimate

#### Scenario: Estimate next to a date and time
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user enters `Report tomorrow 15:00 est 1:30`
- **THEN** the task is titled `Report`, dated 2026-12-06, timed 15:00 and estimated at 1h30m

#### Scenario: People in English
- **WHEN** the user enters `Report waiting for Alice tomorrow`
- **THEN** the task is titled `Report`, dated tomorrow and waits for Alice

#### Scenario: People in Chinese
- **WHEN** the user enters `写报告 等待 张三 明天` or `写报告 等待[[张三]]、[[李四]]`
- **THEN** the first task is dated tomorrow and waits for 张三, the second waits for `[[张三]]` and `[[李四]]`

#### Scenario: Waiting for something else
- **WHEN** the user enters `Read while waiting for the bus` or `Waiting for Bob to reply`
- **THEN** the title is the whole text and the task waits for nobody

#### Scenario: Blockers and links
- **WHEN** the user enters `Send [[Offer]] blocked by [[Work#^abc123]]` or `Report link: [[Note]], https://example.com/a`
- **THEN** the first task is titled `Send [[Offer]]` and blocked by `[[Work#^abc123]]`, the second is titled `Report` and has both links

#### Scenario: Keyword without a link
- **WHEN** the user enters `Blocked by traffic` or `Fix the link [[Note]]`
- **THEN** the title is the whole text and the task has no blocker and no link

#### Scenario: Written as in a task line
- **GIVEN** no quick-add language is enabled
- **WHEN** the user enters `Report [estimate::2h] ⛔[[Work#^abc123]]`
- **THEN** the task is titled `Report`, estimated at 2h and blocked by `[[Work#^abc123]]`

#### Scenario: Everything at once
- **WHEN** the user enters `Send [[Offer]] friday est 2h waiting for Alice blocked by [[Plan]] link: [[Note]] #work !!`
- **THEN** the task is titled `Send [[Offer]]` and has the date, the estimate, the person, the blocker, the link, the tag and both priorities

#### Scenario: German
- **GIVEN** only German is enabled
- **WHEN** the user enters `Bericht dauert 1 stunde 30 min` or `Bericht warten auf [[Anna]] blockiert durch [[Plan]]`
- **THEN** both tasks are titled `Bericht`, the first is estimated at 1h30m, the second waits for `[[Anna]]` and is blocked by `[[Plan]]`

#### Scenario: People in German
- **GIVEN** only German is enabled
- **WHEN** the user enters `Bericht wartet auf Anna morgen` or `Bericht warten auf Jörg Müller, [[Ben]]`
- **THEN** the first task is titled `Bericht`, dated tomorrow and waits for Anna, the second waits for Jörg Müller and `[[Ben]]`

#### Scenario: German words that are no people
- **GIVEN** only German is enabled
- **WHEN** the user enters `Angebot warten auf Antwort`, `Bau wartet auf Baugenehmigung` or `Antrag warten auf Anna, Unterlagen`
- **THEN** the title is the whole text and the task waits for nobody

#### Scenario: Waiting for something else in German
- **GIVEN** only German is enabled
- **WHEN** the user enters `Lesen beim Warten auf den Bus` or `Warten auf Antwort von Anna`
- **THEN** the title is the whole text and the task waits for nobody

#### Scenario: Preview chips of the fields
- **WHEN** the user types `Report est 90m waiting for Alice, [[People/Bob|Bob]] link: [[Notes/Plan]]` in the "New task" dialog
- **THEN** the chips "Estimate 1h30m", "Waiting for Alice, Bob" and `🔗 Notes/Plan` are shown, and the created task has all three

#### Scenario: Add row and subtasks
- **WHEN** the user adds `Call waiting for Bob` in a card's "Add task" line, and a task with the subtask `Draft est 30m`
- **THEN** the first task is titled `Call` and waits for Bob since today, and the subtask is titled `Draft` and estimated at 30m

#### Scenario: Keyword help of the fields
- **WHEN** the user opens the settings
- **THEN** the English toggle's description lists e.g. `est 2h`, `waiting for Alice`, `blocked by [[Task]]` and `link: [[Note]]`

### Requirement: Blockers by title

A blocker given in quick add as a wikilink without a block id SHALL name an open top-level task by its
title, ignoring case: the first task with exactly this title, looking in the new task's list first, else
the only task whose title contains the text. The task that will hold the new subtask SHALL NOT be taken.
The task found SHALL become the blocker as if chosen in the details (see task-dependencies "Choosing
blockers"): it gets a block id if it has none, in the same undo step as the new task. If no task, or
more than one, matches, the link SHALL be kept as written. The live preview SHALL show the title of the
task found, or the text with "Not found".

#### Scenario: Blocker by its title
- **GIVEN** the list "Work" has the open task "Plan slides" without a block id
- **WHEN** the user adds `Hold talk blocked by [[plan slides]]` to "Home"
- **THEN** the preview shows `⛔ Plan slides`, "Hold talk" is blocked by that task, and one undo removes "Hold talk" and the block id

#### Scenario: Part of a title
- **GIVEN** the open tasks "Plan slides" and "Plan trip" and the completed task "Book flight"
- **WHEN** the user types `Talk blocked by [[slides]], [[Plan]], [[Book flight]]`
- **THEN** the preview shows `⛔ Plan slides`, `⛔ Plan (Not found)` and `⛔ Book flight (Not found)`

#### Scenario: Own list first
- **GIVEN** the lists "Work" and "Home" both have an open task "Plan"
- **WHEN** the user adds `Talk blocked by [[Plan]]` to "Home"
- **THEN** the task is blocked by "Plan" in "Home"

#### Scenario: Captured list items
- **GIVEN** the list "Work" has the open task "Book room"
- **WHEN** the user adds the list items `Send invites blocked by [[Book room]]` and `Order cake est 30m waiting for Alice` of a note to "Home"
- **THEN** "Send invites" is blocked by "Book room", "Order cake" is estimated at 30m and waits for Alice, and one undo takes all of it back

### Requirement: Links in the text

Except for the people, blockers and links it recognizes (see "Estimate, people, blockers and links"), the
plugin SHALL leave links in the text as they are, and it SHALL NOT recognize anything inside them:
wikilinks (`[[Note]]`, `[[Note#Heading|alias]]`), Markdown links (`[text](target)`, whatever the
target) and addresses with a scheme (`https://…`, `obsidian://…`). The text before, between and
after links SHALL be parsed as usual. A deadline keyword SHALL NOT take a date from inside a link.
Text that is not a complete link, such as an unclosed `[[`, SHALL be parsed as usual.

#### Scenario: Date inside a wikilink
- **GIVEN** English is enabled
- **WHEN** the user enters `Call [[Plan 12/9 review|plan]]`
- **THEN** the title is `Call [[Plan 12/9 review|plan]]` and no date is set

#### Scenario: Keywords around a wikilink
- **GIVEN** English is enabled and today is 2026-12-05
- **WHEN** the user enters `Call [[Plan 12/9 review|plan]] tomorrow 3pm #work`
- **THEN** the title is `Call [[Plan 12/9 review|plan]]`, the date 2026-12-06, the time 15:00 and the tag `work`

#### Scenario: Markdown link
- **GIVEN** English is enabled and today is 2026-12-05
- **WHEN** the user enters `Read [the urgent 12/9 report](https://example.com/a) tomorrow`
- **THEN** the title is `Read [the urgent 12/9 report](https://example.com/a)`, the date 2026-12-06 and the task is not urgent

#### Scenario: Web address
- **GIVEN** English is enabled and today is 2026-12-05
- **WHEN** the user enters `Read https://example.com/2026-12-09/#today tomorrow`
- **THEN** the title is `Read https://example.com/2026-12-09/#today`, the date 2026-12-06 and there are no tags

#### Scenario: Tag inside a link
- **WHEN** the user enters `Read [[Notes #work|the notes]] #home`
- **THEN** the title is `Read [[Notes #work|the notes]]` and the only tag is `home`

#### Scenario: Deadline keyword next to a link
- **GIVEN** English is enabled and today is 2026-12-05
- **WHEN** the user enters `Finish by [[12/9 notes]] by friday`
- **THEN** the title is `Finish by [[12/9 notes]]` and the deadline 2026-12-11

#### Scenario: Unclosed wikilink
- **GIVEN** today is 2026-12-05
- **WHEN** the user enters `Call [[Plan 12/9 review`
- **THEN** the title is `Call [[Plan review` and the date 2026-12-09

### Requirement: Inline fields in the text

Except for the fields of an estimate, people, blockers and links that it reads (see "Estimate, people,
blockers and links"), the plugin SHALL leave inline fields `[name::value]` in the text as they are, and
SHALL NOT recognize a keyword, date, time, repeat rule, priority or tag inside them. The text before,
between and after fields SHALL be parsed as usual. A deadline keyword SHALL NOT take a date from inside a
field. Brackets inside the value count in pairs; a field without its closing bracket SHALL be parsed as
usual text.

#### Scenario: Keywords inside a field
- **GIVEN** English is enabled
- **WHEN** the user enters `Call [slot:: tomorrow 9:00]` or `Call [level:: !! ]`
- **THEN** the title is the text as typed and nothing is recognized

#### Scenario: Keywords around a field
- **GIVEN** English is enabled and today is 2026-12-23
- **WHEN** the user enters `Call [slot::2h] tomorrow`
- **THEN** the title is `Call [slot::2h]` and the date 2026-12-24

#### Scenario: Link inside a field
- **GIVEN** English is enabled
- **WHEN** the user enters `Call [ref:: [[Plan 12/9|plan]] tomorrow ] #home`
- **THEN** the title is `Call [ref:: [[Plan 12/9|plan]] tomorrow ]`, no date is set and the only tag is `home`

#### Scenario: Deadline keyword inside a field
- **GIVEN** English is enabled and today is 2026-12-23
- **WHEN** the user enters `Report [x:: due friday ] by friday`
- **THEN** the title is `Report [x:: due friday ]` and the deadline 2026-12-25

#### Scenario: Unclosed field
- **GIVEN** English is enabled and today is 2026-12-23
- **WHEN** the user enters `Call [slot:: tomorrow 9:00`
- **THEN** the title is `Call [slot::`, the date 2026-12-24 and the time 09:00

### Requirement: Template placeholders in the text

The plugin SHALL leave template placeholders `{{…}}` in the text as they are and SHALL NOT recognize
anything inside them. The text around them SHALL be parsed as usual. A placeholder after an emoji or in a
field stays in the title as typed; it is read as the attribute's value from the written task line. A `{{`
without `}}` on the same line SHALL be parsed as usual text.

#### Scenario: Keywords inside a placeholder
- **GIVEN** English is enabled
- **WHEN** the user enters `Call {{ tomorrow 9:00 !! #home }}`
- **THEN** the title is the text as typed and nothing is recognized

#### Scenario: Keywords around a placeholder
- **GIVEN** English is enabled and today is 2026-12-23
- **WHEN** the user enters `Call {{ name }} tomorrow 3pm #work`
- **THEN** the title is `Call {{ name }}`, the date 2026-12-24, the time 15:00 and the tag `work`

#### Scenario: Unclosed placeholder
- **GIVEN** English is enabled and today is 2026-12-23
- **WHEN** the user enters `Call {{ tomorrow b`
- **THEN** the title is `Call {{ b` and the date 2026-12-24
