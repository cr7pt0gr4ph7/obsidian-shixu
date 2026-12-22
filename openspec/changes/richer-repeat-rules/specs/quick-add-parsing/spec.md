## MODIFIED Requirements

### Requirement: Weekly repeat on a weekday

`每周一` … `每周日` (also `每周天`, `每星期一` … `每星期日`/`每星期天`) and, with English enabled,
`every monday` … `every sunday` SHALL set the repeat rule `every week on <weekday>` and the date to
the next such weekday (today if it is that weekday).

#### Scenario: Every Monday in Chinese
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user enters `每周一 例会`
- **THEN** the title is `例会`, the repeat rule is `every week on Monday` and the date is 2026-12-07

#### Scenario: Every Friday in English
- **GIVEN** today is Saturday 2026-12-05 and English is enabled
- **WHEN** the user enters `Team lunch every friday`
- **THEN** the title is `Team lunch`, the repeat rule is `every week on Friday` and the date is 2026-12-11

#### Scenario: Today is that weekday
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user enters `每周六 打扫`
- **THEN** the title is `打扫`, the repeat rule is `every week on Saturday` and the date is 2026-12-05

#### Scenario: Preview of a weekly repeat
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user types `每周一 例会` in the "New task" dialog
- **THEN** the live preview shows the chips `📅 In 2 days` and `🔁 Weekly on Mon`

#### Scenario: Listed in the keyword help
- **THEN** the description of the Chinese toggle under "Quick add parsing" lists `每周一` and that of the English toggle lists `every monday`

## ADDED Requirements

### Requirement: Repeat on several weekdays

With Chinese enabled, `每周` or `每星期` followed by several weekdays (`一` … `日`/`天`, each optionally
repeated with `周` or `星期`, separated by nothing, `、`, `，`, `,` or `和`), and `每N周` followed by
optional `的` and one or more weekdays, SHALL set a weekly rule on those weekdays. With English
enabled, `every` followed by several weekdays (full names or three-letter abbreviations separated by
`,`, `and` or `&`) and `every N weeks on` followed by one or more weekdays SHALL do the same. The date
SHALL be set to the next of those weekdays (today included).

#### Scenario: Monday, Wednesday and Friday in Chinese
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user enters `每周一三五 跑步`
- **THEN** the title is `跑步`, the repeat rule is `every week on Monday, Wednesday, Friday` and the date is 2026-12-07

#### Scenario: Separated weekdays in Chinese
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user enters `每周二、周四 练琴`
- **THEN** the title is `练琴`, the repeat rule is `every week on Tuesday, Thursday` and the date is 2026-12-08

#### Scenario: Weekdays in English
- **GIVEN** today is Saturday 2026-12-05 and English is enabled
- **WHEN** the user enters `Gym every mon and thu`
- **THEN** the title is `Gym`, the repeat rule is `every week on Monday, Thursday` and the date is 2026-12-07

#### Scenario: Every two weeks on a weekday
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user enters `每2周的周五 复盘`
- **THEN** the title is `复盘`, the repeat rule is `every 2 weeks on Friday` and the date is 2026-12-11

#### Scenario: Every two weeks on a weekday in English
- **GIVEN** today is Saturday 2026-12-05 and English is enabled
- **WHEN** the user enters `Review every 2 weeks on friday`
- **THEN** the title is `Review`, the repeat rule is `every 2 weeks on Friday` and the date is 2026-12-11

### Requirement: Repeat on a day of the month

With Chinese enabled, `每月D号` / `每月D日` (D from 1 to 31), `每月最后一天` / `每月底` / `每月末`,
`每月第n个周X` / `每月第n个星期X` (n from 1 to 4, also as `一` … `四`) and `每月最后一个周X`, each
also as `每N个月…` (with optional `的`), SHALL set a monthly rule on that day. With English enabled,
`every month on the Dth` / `monthly on the Dth` / `every Dth`, `every month on the last day` /
`every last day of the month`, `every month on the nth <weekday>` / `every nth <weekday>` (n as
`1st` … `4th` or `first` … `fourth`), `every month on the last <weekday>` / `every last <weekday>` and
`every N months on the …` SHALL do the same. The date SHALL be set to the first such day on or after
today.

#### Scenario: Day of the month in Chinese
- **GIVEN** today is 2026-12-05
- **WHEN** the user enters `交房租 每月15号`
- **THEN** the title is `交房租`, the repeat rule is `every month on the 15th` and the date is 2026-12-15

#### Scenario: Day already passed this month
- **GIVEN** today is 2026-12-05 and English is enabled
- **WHEN** the user enters `Pay rent every month on the 1st`
- **THEN** the title is `Pay rent`, the repeat rule is `every month on the 1st` and the date is 2027-01-01

#### Scenario: Last day of the month
- **GIVEN** today is 2026-12-05
- **WHEN** the user enters `每月最后一天 对账` or `每月底 对账`
- **THEN** the title is `对账`, the repeat rule is `every month on the last` and the date is 2026-12-31

#### Scenario: Ordinal weekday in Chinese
- **GIVEN** today is 2026-12-05
- **WHEN** the user enters `每月第二个星期二 读书会`
- **THEN** the title is `读书会`, the repeat rule is `every month on the 2nd Tuesday` and the date is 2026-12-08

#### Scenario: Ordinal weekday in English
- **GIVEN** today is 2026-12-05 and English is enabled
- **WHEN** the user enters `Book club every 2nd tuesday`
- **THEN** the title is `Book club`, the repeat rule is `every month on the 2nd Tuesday` and the date is 2026-12-08

#### Scenario: Last weekday
- **GIVEN** today is 2026-12-05
- **WHEN** the user enters `每月最后一个周五 发工资`
- **THEN** the title is `发工资`, the repeat rule is `every month on the last Friday` and the date is 2026-12-25

#### Scenario: Interval of months
- **GIVEN** today is 2026-12-05
- **WHEN** the user enters `每3个月的1号 换滤芯`
- **THEN** the title is `换滤芯`, the repeat rule is `every 3 months on the 1st` and the date is 2027-01-01

### Requirement: Repeat on a day of the year

With Chinese enabled, `每年M月D日` / `每年M月D号` SHALL set the rule `every <Month> on the <D>th`; with
English enabled, `every <month> on the <D>th`, `every <month> <D>` and `every <D>th of <month>` SHALL do
the same. The date SHALL be set to the next such day (today included).

#### Scenario: Birthday in Chinese
- **GIVEN** today is 2026-12-05
- **WHEN** the user enters `妈妈生日 每年3月11日`
- **THEN** the title is `妈妈生日`, the repeat rule is `every March on the 11th` and the date is 2027-03-11

#### Scenario: Day of the year in English
- **GIVEN** today is 2026-12-05 and English is enabled
- **WHEN** the user enters `Renew passport every december 20`
- **THEN** the title is `Renew passport`, the repeat rule is `every December on the 20th` and the date is 2026-12-20

### Requirement: Repeat from completion words

`when done` or `after done` (English) right after a repeat rule, and `完成后` (Chinese) right before
or after a repeat rule, SHALL add `when done` to the rule. Without a repeat rule, these words SHALL
stay in the title.

#### Scenario: Chinese before the rule
- **WHEN** the user enters `浇花 完成后每10天`
- **THEN** the title is `浇花` and the repeat rule is `every 10 days when done`

#### Scenario: Chinese after the rule
- **WHEN** the user enters `浇花 每10天完成后`
- **THEN** the title is `浇花` and the repeat rule is `every 10 days when done`

#### Scenario: English
- **GIVEN** English is enabled
- **WHEN** the user enters `Water plants every 10 days when done`
- **THEN** the title is `Water plants` and the repeat rule is `every 10 days when done`

#### Scenario: No rule
- **WHEN** the user enters `检查完成后的报告`
- **THEN** the title is `检查完成后的报告` and the task has no repeat rule

### Requirement: Series end words

Together with a repeat rule, `until <date>` (English) and `直到<date>` (Chinese), with a date in any
form quick add understands, SHALL add `until <Month D, YYYY>` to the rule; `<N> times` /
`for <N> times` (English) and `共N次` / `重复N次` (Chinese) SHALL add `for N times` to the rule and
set `[repeatLeft::N]`. Without a repeat rule they
SHALL not be recognized: the date is read as the task's date and the words stay in the title.

#### Scenario: Until a date in Chinese
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user enters `游泳课 每周六 直到2027-01-30`
- **THEN** the title is `游泳课`, the repeat rule is `every week on Saturday until January 30, 2027` and the date is 2026-12-05

#### Scenario: Number of times in English
- **GIVEN** today is Saturday 2026-12-05 and English is enabled
- **WHEN** the user enters `Physio every monday 10 times`
- **THEN** the title is `Physio`, the repeat rule is `every week on Monday for 10 times`, the date is 2026-12-07 and 10 occurrences are left

#### Scenario: Number of times in Chinese
- **WHEN** the user enters `康复训练 每2天 共8次`
- **THEN** the title is `康复训练`, the repeat rule is `every 2 days for 8 times` and 8 occurrences are left

#### Scenario: Until without a rule
- **GIVEN** English is enabled
- **WHEN** the user enters `Read until 2027-01-31`
- **THEN** the title is `Read until`, the date is 2027-01-31 and the task has no repeat rule
