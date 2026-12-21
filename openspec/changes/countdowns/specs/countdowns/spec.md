## ADDED Requirements

### Requirement: Countdown file

The plugin SHALL keep all countdown entries in one Markdown file, the countdown file (setting
"Countdowns file", see "Countdown settings"). The file SHALL be created when the first entry is
saved, with a level-1 heading of the file's name, an empty line and the entry. Frontmatter, headings
and every line that is not an entry SHALL be kept unchanged and in place when the plugin writes the
file. A missing file SHALL mean that there are no entries.

#### Scenario: File created with the first entry
- **GIVEN** the countdown file is `Shixu/Countdowns.md` and does not exist
- **WHEN** the user creates the one-time entry `Launch` for 2027-01-29
- **THEN** `Shixu/Countdowns.md` is created with the content `# Countdowns`, an empty line and `- Launch 📅 2027-01-29`

#### Scenario: No file
- **GIVEN** the countdown file does not exist
- **WHEN** "Countdowns" is shown
- **THEN** no entry is shown and no file is created

#### Scenario: Other lines are kept
- **GIVEN** a countdown file with frontmatter, the heading `# Countdowns`, the paragraph `Family dates`, the entry `- Launch 📅 2027-01-29` and the heading `## Later`
- **WHEN** the user renames `Launch` to `Release`
- **THEN** only the entry's line changes, to `- Release 📅 2027-01-29`

#### Scenario: New entry at the end of the entries
- **GIVEN** a countdown file with the entries `A` and `B` followed by an empty line and the paragraph `Notes`
- **WHEN** the user creates the entry `C`
- **THEN** the line of `C` is written directly after the line of `B`

### Requirement: Countdown lines

An entry SHALL be a top-level list item of the countdown file (`-`, `*` or `+`) without a checkbox
that has a date written as `📅 YYYY-MM-DD` or `⏳ YYYY-MM-DD`. The plugin SHALL read these
attributes, in any order: `🔁 every year` (the entry comes back every year), `[type::birthday]`,
`[lunar::yes]`, `[icon::<name>]`, `[color::<color>]` and `[pinned::yes]`. The rest of the line SHALL
be the entry's name. The field names and `yes` SHALL be these English words whatever the interface
language and the configured task field names. List items with a checkbox, indented list items and
list items without a date SHALL NOT be entries.

#### Scenario: One-time entry
- **GIVEN** the line `- Launch 📅 2027-01-29`
- **THEN** there is a one-time entry `Launch` on 2027-01-29

#### Scenario: Birthday by the lunar calendar
- **GIVEN** the line `- Mom's birthday 📅 1967-03-11 🔁 every year [type::birthday] [lunar::yes] [icon::cake] [color::rose] [pinned::yes]`
- **THEN** there is a pinned birthday `Mom's birthday`, repeating by the lunar calendar, with the cake icon in rose

#### Scenario: Attributes in any order
- **GIVEN** the line `* [color::teal] Together ⏳ 2023-08-03`
- **THEN** there is a one-time entry `Together` on 2023-08-03 in teal

#### Scenario: Task lines are not entries
- **GIVEN** the countdown file contains `- [ ] Buy a present 📅 2027-03-01`
- **THEN** no entry `Buy a present` is shown, and the line is kept when the plugin writes the file

#### Scenario: Lines without a date are not entries
- **GIVEN** the countdown file contains `- Ideas for next year` and, indented below an entry, `  - Launch party 📅 2027-01-30`
- **THEN** neither is an entry, and both lines are kept when the plugin writes the file

#### Scenario: English field names in a Chinese interface
- **GIVEN** the interface is Chinese and the task field for "important" is `重要` with the yes word `是`
- **WHEN** the user pins the entry `Launch`
- **THEN** its line ends with `[pinned::yes]`

#### Scenario: Other repeat rules
- **GIVEN** the line `- Rent 📅 2027-01-01 🔁 every month`
- **THEN** `Rent` is shown as a one-time entry on 2027-01-01, and `🔁 every month` is kept when the plugin writes the line

### Requirement: Dates without a year

A date whose year is `9999` or `0000` SHALL mean that the year is not specified. Such a date SHALL
be accepted with any month from 01 to 12 and any day that month can have in some year (`02-29`),
and, for an entry with `[lunar::yes]`, any day from 01 to 30. The plugin SHALL write a date without
a year with the year `9999`. An entry without a year and without `🔁 every year` SHALL be treated as
an anniversary.

#### Scenario: Year 9999
- **GIVEN** the line `- Grandpa 📅 9999-05-04 🔁 every year [type::birthday]`
- **THEN** `Grandpa` is a birthday on May 4 without a year

#### Scenario: Year 0000
- **GIVEN** the line `- Grandpa 📅 0000-05-04 🔁 every year [type::birthday]`
- **WHEN** the user changes its color to teal
- **THEN** the line is written as `- Grandpa 📅 9999-05-04 🔁 every year [type::birthday] [color::teal]`

#### Scenario: February 29 without a year
- **GIVEN** the line `- Leap day 📅 9999-02-29 🔁 every year`
- **THEN** `Leap day` is an anniversary on February 29 without a year

#### Scenario: Lunar day 30 without a year
- **GIVEN** the line `- Aunt 📅 9999-02-30 🔁 every year [type::birthday] [lunar::yes]`
- **THEN** `Aunt` is a birthday on the 30th day of the 2nd lunar month

#### Scenario: No year and no repeat rule
- **GIVEN** the line `- Open day 📅 9999-06-01`
- **THEN** `Open day` comes back every year on June 1, and the line is unchanged until the user edits the entry

### Requirement: Writing countdown lines

The plugin SHALL write an entry as `- `, the name, ` 📅 ` and the date, followed by those of
` 🔁 every year`, ` [type::birthday]`, ` [lunar::yes]`, ` [icon::<name>]`, ` [color::<color>]` and
` [pinned::yes]` that apply, in this order. A line SHALL only be rewritten when the user changes its
entry in the plugin. Entries SHALL stay in their order in the file.

#### Scenario: Canonical order
- **GIVEN** the line `* [pinned::yes] Launch [color::teal] ⏳ 2027-01-29`
- **WHEN** the user renames the entry to `Release`
- **THEN** the line is written as `- Release 📅 2027-01-29 [color::teal] [pinned::yes]`

#### Scenario: Untouched lines stay as written
- **GIVEN** the lines `* Launch ⏳ 2027-01-29` and `- Exam 📅 2027-02-10`
- **WHEN** the user renames `Exam` to `Finals`
- **THEN** the line of `Launch` is unchanged

#### Scenario: Unpin
- **GIVEN** the line `- Launch 📅 2027-01-29 [pinned::yes]`
- **WHEN** the user unpins the entry
- **THEN** the line is written as `- Launch 📅 2027-01-29`

#### Scenario: Delete
- **GIVEN** the lines `- Launch 📅 2027-01-29` and `- Exam 📅 2027-02-10`
- **WHEN** the user deletes `Launch`
- **THEN** its line is removed and the rest of the file is unchanged

### Requirement: Entry types

An entry SHALL have one of three types: "One-time" (no `🔁 every year`), "Anniversary"
(`🔁 every year`) and "Birthday" (`🔁 every year` with `[type::birthday]`). A one-time entry SHALL
count down to its date while the date is today or ahead, and count the days since its date
afterwards. Birthdays and anniversaries SHALL count down to their next occurrence. `[type::birthday]`
and `[lunar::yes]` SHALL have no effect on a one-time entry.

#### Scenario: One-time entry ahead
- **GIVEN** today is 2026-12-21 and the line `- Launch 📅 2027-01-29`
- **THEN** `Launch` counts down to 2027-01-29

#### Scenario: One-time entry passed
- **GIVEN** today is 2026-12-21 and the line `- Together 📅 2023-08-03`
- **THEN** `Together` counts the days since 2023-08-03

#### Scenario: Direction changes after the day
- **GIVEN** the line `- Exam 📅 2026-12-21`
- **WHEN** today is 2026-12-21
- **THEN** `Exam` is shown as "Today"
- **WHEN** today is 2026-12-22
- **THEN** `Exam` is shown as "1 day", since 2026-12-21

#### Scenario: Anniversary
- **GIVEN** today is 2026-12-21 and the line `- Wedding 📅 2016-05-07 🔁 every year`
- **THEN** `Wedding` is an anniversary and counts down to 2027-05-07

#### Scenario: Birthday field without a repeat rule
- **GIVEN** the line `- Party 📅 2027-01-29 [type::birthday] [lunar::yes]`
- **THEN** `Party` is a one-time entry on 2027-01-29

### Requirement: Yearly occurrences

A birthday or anniversary by the solar calendar SHALL occur every year on the month and day of its
date, from the year of its date on (every year if it has no year). February 29 SHALL fall on
February 28 in years without it. The next occurrence SHALL be the first occurrence on or after
today.

#### Scenario: Later this year
- **GIVEN** today is 2026-12-21 and the line `- Dad 📅 1965-12-28 🔁 every year [type::birthday]`
- **THEN** the next occurrence of `Dad` is 2026-12-28

#### Scenario: Already passed this year
- **GIVEN** today is 2026-12-21 and the line `- Mom 📅 1967-03-11 🔁 every year [type::birthday]`
- **THEN** the next occurrence of `Mom` is 2027-03-11

#### Scenario: On the day
- **GIVEN** today is 2026-12-21 and the line `- Sam 📅 1990-12-21 🔁 every year [type::birthday]`
- **THEN** the next occurrence of `Sam` is today

#### Scenario: Leap day
- **GIVEN** today is 2026-12-21 and the line `- Leap day 📅 2024-02-29 🔁 every year`
- **THEN** the next occurrence of `Leap day` is 2027-02-28

#### Scenario: Leap day in a leap year
- **GIVEN** today is 2027-12-21 and the line `- Leap day 📅 2024-02-29 🔁 every year`
- **THEN** the next occurrence of `Leap day` is 2028-02-29

#### Scenario: First occurrence still ahead
- **GIVEN** today is 2026-12-21 and the line `- Wedding 📅 2027-05-07 🔁 every year`
- **THEN** the next occurrence of `Wedding` is 2027-05-07, and it does not occur in 2026

### Requirement: Lunar occurrences

A birthday or anniversary with `[lunar::yes]` SHALL occur once in every lunar year, on its lunar
month and day. With a year, its date SHALL be the calendar date of the original event, and the lunar
month and day SHALL be those of that date. Without a year, the month and day of its date SHALL be
the lunar month and day themselves. The 30th day SHALL fall on the 29th in a lunar month with 29
days. An event in a lunar leap month SHALL occur in the regular month of the same number. When the
date or the next occurrence lies outside 1901–2099, the entry SHALL be counted by the solar
calendar.

#### Scenario: Lunar date from the calendar date
- **GIVEN** today is 2026-12-21 and the line `- Mom 📅 1967-03-11 🔁 every year [type::birthday] [lunar::yes]`
- **THEN** `Mom` is on the 1st day of the 2nd lunar month and her next occurrence is 2027-03-08

#### Scenario: Lunar date without a year
- **GIVEN** today is 2026-12-21 and the line `- Grandma 📅 9999-02-01 🔁 every year [type::birthday] [lunar::yes]`
- **THEN** `Grandma` is on the 1st day of the 2nd lunar month and her next occurrence is 2027-03-08

#### Scenario: Thirtieth day in a short month
- **GIVEN** today is 2032-01-01 and the line `- Aunt 📅 1990-03-26 🔁 every year [type::birthday] [lunar::yes]` (the 30th day of the 2nd lunar month)
- **THEN** her next occurrence is 2032-04-09, the 29th and last day of the 2nd lunar month of that year

#### Scenario: Leap month
- **GIVEN** today is 2026-12-21 and the line `- Niece 📅 2020-06-01 🔁 every year [type::birthday] [lunar::yes]` (the 10th day of the leap 4th lunar month)
- **THEN** her next occurrence is 2027-05-15, the 10th day of the 4th lunar month

#### Scenario: Late in the lunar year
- **GIVEN** today is 2026-12-21 and the line `- Uncle 📅 1967-01-02 🔁 every year [type::birthday] [lunar::yes]` (the 22nd day of the 11th lunar month)
- **THEN** his next occurrence is 2026-12-30, and the one after it is 2027-12-19

#### Scenario: Outside the lunar tables
- **GIVEN** today is 2026-12-21 and the line `- Founder 📅 1880-04-10 🔁 every year [lunar::yes]`
- **THEN** the next occurrence of `Founder` is 2027-04-10

### Requirement: Counting days

The plugin SHALL count whole calendar days between today and an entry's day, the day itself being
day 0. A day ahead SHALL read "Today", "Tomorrow" or "in N days" ("就是今天", "明天", "还有 N 天" in
Chinese). A passed one-time entry SHALL read "N days" ("1 day" for one; "已经 N 天" in Chinese)
together with "since" and its date. Numbers from 1,000 SHALL have thousands separators in English.

#### Scenario: Days ahead
- **GIVEN** today is 2026-12-21, the interface is English and the line `- Launch 📅 2027-01-29`
- **THEN** `Launch` reads "in 39 days"

#### Scenario: Days ahead in Chinese
- **GIVEN** today is 2026-12-21, the interface is Chinese and the line `- 发布 📅 2027-01-29`
- **THEN** `发布` reads "还有 39 天"

#### Scenario: Today and tomorrow
- **GIVEN** today is 2026-12-21, the interface is English and the lines `- A 📅 2026-12-21` and `- B 📅 2026-12-22`
- **THEN** `A` reads "Today" and `B` reads "Tomorrow"

#### Scenario: Today and tomorrow in Chinese
- **GIVEN** today is 2026-12-21, the interface is Chinese and the lines `- A 📅 2026-12-21` and `- B 📅 2026-12-22`
- **THEN** `A` reads "就是今天" and `B` reads "明天"

#### Scenario: Days since
- **GIVEN** today is 2026-12-21, the interface is English and the line `- Together 📅 2023-08-03`
- **THEN** `Together` reads "1,236 days" and "since Aug 3, 2023"

#### Scenario: Days since in Chinese
- **GIVEN** today is 2026-12-21, the interface is Chinese and the line `- 在一起 📅 2023-08-03`
- **THEN** `在一起` reads "已经 1236 天"

#### Scenario: Yearly entry on its day
- **GIVEN** today is 2026-12-21, the interface is English and the line `- Sam 📅 1990-12-21 🔁 every year [type::birthday]`
- **THEN** `Sam` reads "Today"

### Requirement: Ages and ordinals

For a birthday with a year, the plugin SHALL show the age reached at the next occurrence as
"turns N" ("N 岁" in Chinese); for an anniversary with a year, the number of years as
"Nth anniversary" ("N 周年"). The number SHALL be the year of the occurrence minus the year of the
entry's date, counted in lunar years for an entry with `[lunar::yes]`. No number SHALL be shown for
entries without a year, for the occurrence in the year of the date itself and for one-time entries.

#### Scenario: Age at the next birthday
- **GIVEN** today is 2026-12-21, the interface is English and the line `- Mom 📅 1967-03-11 🔁 every year [type::birthday]`
- **THEN** `Mom` reads "in 80 days" and "turns 60"

#### Scenario: Age in Chinese
- **GIVEN** today is 2026-12-21, the interface is Chinese and the line `- 妈妈 📅 1967-03-11 🔁 every year [type::birthday]`
- **THEN** `妈妈` reads "还有 80 天" and "60 岁"

#### Scenario: Anniversary ordinal
- **GIVEN** today is 2026-12-21 and the line `- Wedding 📅 2016-05-07 🔁 every year`
- **THEN** `Wedding` reads "11th anniversary" with an English interface and "11 周年" with a Chinese interface

#### Scenario: Ordinal endings
- **GIVEN** today is 2026-12-21, the interface is English and anniversaries dated 2026-05-07, 2025-05-07, 2024-05-07 and 2006-05-07
- **THEN** they read "1st anniversary", "2nd anniversary", "3rd anniversary" and "21st anniversary"

#### Scenario: Lunar years
- **GIVEN** today is 2026-12-21 and the line `- Uncle 📅 1967-01-02 🔁 every year [type::birthday] [lunar::yes]` (born in the lunar year 1966)
- **THEN** `Uncle`, whose next occurrence is 2026-12-30, reads "turns 60"

#### Scenario: No year
- **GIVEN** the line `- Grandpa 📅 9999-05-04 🔁 every year [type::birthday]`
- **THEN** `Grandpa` shows no age

#### Scenario: The event itself
- **GIVEN** today is 2026-12-21 and the line `- Wedding 📅 2027-05-07 🔁 every year`
- **THEN** `Wedding` reads "in 137 days" and shows no ordinal

### Requirement: Countdowns section

The section "Countdowns" SHALL show a card for every entry of the countdown file: first the entries
with a day today or ahead (one-time entries ahead, birthdays and anniversaries by their next
occurrence), nearest first, then the passed one-time entries, most recent first. Entries on the same
day SHALL keep their order in the file. The header SHALL show the section's title, a search box that
filters the cards by name and a `+` button that opens "New countdown". Without entries the section
SHALL show the hint "No countdowns yet" and a "New countdown" button. The cards SHALL be updated when
the day changes while the view is open.

#### Scenario: Order of the cards
- **GIVEN** today is 2026-12-21 and the entries `Together` (2023-08-03, one-time), `Exam` (2026-11-30, one-time), `Mom` (1967-03-11, birthday) and `Launch` (2027-01-29, one-time)
- **THEN** the cards are shown in the order `Launch`, `Mom`, `Exam`, `Together`

#### Scenario: Same day keeps the file order
- **GIVEN** the file lists `B` and then `A`, both one-time entries on 2027-01-29
- **THEN** the card of `B` is shown before the card of `A`

#### Scenario: Search by name
- **GIVEN** the entries `Launch` and `Mom's birthday`
- **WHEN** the user types `birth` in the search box
- **THEN** only the card of `Mom's birthday` is shown

#### Scenario: Plus opens New countdown
- **WHEN** the user clicks `+` in the header of "Countdowns"
- **THEN** the "New countdown" dialog opens

#### Scenario: No entries
- **GIVEN** the countdown file has no entries
- **THEN** "Countdowns" shows "No countdowns yet" and a "New countdown" button

#### Scenario: Day change
- **GIVEN** "Countdowns" is shown on 2026-12-21 with `Launch` reading "in 39 days"
- **WHEN** the day changes to 2026-12-22 while the view is open
- **THEN** `Launch` reads "in 38 days"

### Requirement: Countdown cards

A card SHALL show the entry's icon in its color, its name, the day count (see "Counting days") as
its largest text, the age or ordinal where one applies, and a date line: the day counted to, with
its weekday (for a passed one-time entry "since" and its date). For an entry with `[lunar::yes]` the
date line SHALL start with the lunar date: "Lunar M/D" in English, the Chinese lunar name (e.g.
"农历二月初一") in Chinese, with "闰" or "leap" for an event in a leap month. A pinned entry SHALL
show a pin mark. Clicking a card SHALL open "Edit countdown"; each card SHALL have a `⋯` menu button
(see "Countdown menu").

#### Scenario: Card of a one-time entry
- **GIVEN** today is 2026-12-21, the interface is English and the line `- Launch 📅 2027-01-29 [icon::rocket] [color::blue]`
- **THEN** its card shows a blue rocket icon, "Launch", "in 39 days" and "Jan 29, 2027 Fri"

#### Scenario: Card of a lunar birthday
- **GIVEN** today is 2026-12-21, the interface is English and the line `- Mom 📅 1967-03-11 🔁 every year [type::birthday] [lunar::yes]`
- **THEN** her card shows "in 77 days", "turns 60" and "Lunar 2/1 · Mar 8, 2027 Mon"

#### Scenario: Lunar date in Chinese
- **GIVEN** today is 2026-12-21, the interface is Chinese and the line `- 妈妈 📅 1967-03-11 🔁 every year [type::birthday] [lunar::yes]`
- **THEN** her card shows "还有 77 天", "60 岁" and "农历二月初一 · 2027年3月8日 周一"

#### Scenario: Leap month on the card
- **GIVEN** the interface is Chinese and the line `- 侄女 📅 2020-06-01 🔁 every year [type::birthday] [lunar::yes]`
- **THEN** her card's date line starts with "农历闰四月初十"

#### Scenario: Pin mark
- **GIVEN** the line `- Launch 📅 2027-01-29 [pinned::yes]`
- **THEN** the card of `Launch` shows a pin mark

#### Scenario: Click opens the dialog
- **WHEN** the user clicks the card of `Launch`
- **THEN** "Edit countdown" opens for `Launch`

### Requirement: Countdown dialog

The "New countdown" and "Edit countdown" dialogs SHALL have a name field, the type choices
"One-time", "Birthday" and "Anniversary", a date input, and for birthdays and anniversaries a
"No year" checkbox and a "Lunar calendar" switch, the color and icon picker (see "Countdown color
and icon"), a "Pin to My day" switch, and "Save" and "Cancel"; "Edit countdown" SHALL also have
"Delete". With "No year" checked, the date input SHALL be replaced by a month and a day selector.
"Save" SHALL be refused with a hint while the name is empty or the date is missing or does not
exist. A new entry SHALL start as "One-time" with today's date. Changing the type to "One-time" SHALL
clear "No year" and "Lunar calendar". Enter in the name field SHALL save; Escape SHALL close the
dialog without saving.

#### Scenario: Create a one-time entry
- **WHEN** the user opens "New countdown", enters `Launch`, picks 2027-01-29 and clicks "Save"
- **THEN** the countdown file gets the line `- Launch 📅 2027-01-29` and the card of `Launch` is shown

#### Scenario: Create a birthday
- **WHEN** the user enters `Mom`, chooses "Birthday", picks 1967-03-11 and clicks "Save"
- **THEN** the countdown file gets the line `- Mom 📅 1967-03-11 🔁 every year [type::birthday]`

#### Scenario: Create an anniversary without a year
- **WHEN** the user enters `Name day`, chooses "Anniversary", checks "No year", selects May and 4 and clicks "Save"
- **THEN** the countdown file gets the line `- Name day 📅 9999-05-04 🔁 every year`

#### Scenario: Options of a one-time entry
- **WHEN** the user opens "New countdown"
- **THEN** "One-time" is chosen, the date is today, and neither "No year" nor "Lunar calendar" is offered

#### Scenario: Back to one-time
- **GIVEN** the dialog shows a birthday with "No year" checked, May 4 selected and "Lunar calendar" on
- **WHEN** the user chooses "One-time"
- **THEN** the date input is shown again without a date, and "Save" is refused until a date is picked

#### Scenario: Empty name
- **WHEN** the user clicks "Save" with an empty name
- **THEN** nothing is saved and the name field shows a hint

#### Scenario: Day that does not exist
- **WHEN** the user checks "No year" and selects April and 31
- **THEN** "Save" is refused with a hint

#### Scenario: Edit an entry
- **GIVEN** the line `- Launch 📅 2027-01-29`
- **WHEN** the user opens "Edit countdown" for `Launch`, changes the date to 2027-02-05 and clicks "Save"
- **THEN** the line is written as `- Launch 📅 2027-02-05`

#### Scenario: Delete from the dialog
- **WHEN** the user clicks "Delete" in "Edit countdown" of `Launch` and confirms "Delete the countdown "Launch"?"
- **THEN** the line of `Launch` is removed from the countdown file

#### Scenario: Cancel
- **WHEN** the user changes the name in "Edit countdown" and presses Escape
- **THEN** the entry keeps its name

### Requirement: Lunar dates in the dialog

With "Lunar calendar" on and a year, the dialog SHALL keep the normal date input and show below it
the lunar date of the picked date and the next occurrence. With "Lunar calendar" on and "No year"
checked, the selectors SHALL be labeled "Lunar month" and "Lunar day" and offer the months 1 to 12
and the days 1 to 30, and the dialog SHALL show the next occurrence. A date outside 1901–2099 SHALL
be refused with a hint while "Lunar calendar" is on.

#### Scenario: Preview with a year
- **GIVEN** today is 2026-12-21 and the interface is English
- **WHEN** the user chooses "Birthday", picks 1967-03-11 and turns "Lunar calendar" on
- **THEN** the dialog shows "Lunar 2/1 · next: Mar 8, 2027"

#### Scenario: Preview in Chinese
- **GIVEN** today is 2026-12-21 and the interface is Chinese
- **WHEN** the user chooses the birthday type, picks 1967-03-11 and turns the lunar switch on
- **THEN** the dialog shows "农历二月初一" and the next occurrence "2027年3月8日"

#### Scenario: Save a lunar birthday with a year
- **WHEN** the user enters `Mom`, chooses "Birthday", picks 1967-03-11, turns "Lunar calendar" on and clicks "Save"
- **THEN** the countdown file gets the line `- Mom 📅 1967-03-11 🔁 every year [type::birthday] [lunar::yes]`

#### Scenario: Lunar month and day without a year
- **GIVEN** today is 2026-12-21
- **WHEN** the user enters `Grandma`, chooses "Birthday", checks "No year", turns "Lunar calendar" on and selects the lunar month 2 and the lunar day 1
- **THEN** the dialog shows the next occurrence Mar 8, 2027, and "Save" writes `- Grandma 📅 9999-02-01 🔁 every year [type::birthday] [lunar::yes]`

#### Scenario: Thirtieth lunar day
- **WHEN** the user checks "No year", turns "Lunar calendar" on and selects the lunar month 2 and the lunar day 30
- **THEN** "Save" is accepted and writes the date `9999-02-30`

#### Scenario: Year outside the lunar tables
- **WHEN** the user picks 1880-04-10 for an anniversary and turns "Lunar calendar" on
- **THEN** "Save" is refused with a hint that lunar dates are available from 1901 to 2099

### Requirement: Countdown color and icon

An entry's color SHALL be one of the theme colors or a custom hex color of a list's "List
appearance", and its icon one of the list icons or `cake`, `gift` or `hourglass`; the dialog SHALL
offer them in the same picker. An entry without `[color::…]` SHALL be shown in blue. An entry
without `[icon::…]` SHALL be shown with `cake` (birthday), `heart` (anniversary) or `hourglass`
(one-time). In the dialog, a new entry SHALL start with these defaults selected, the icon following the type
until the user picks one; only a color or icon the user picked SHALL be written to the line. Unknown colors and icons SHALL be shown as the defaults and kept
in the line until the user picks another.

#### Scenario: Defaults by type
- **GIVEN** the lines `- A 📅 2027-01-29`, `- B 📅 2016-05-07 🔁 every year` and `- C 📅 1967-03-11 🔁 every year [type::birthday]`
- **THEN** `A` shows a blue hourglass, `B` a blue heart and `C` a blue cake

#### Scenario: Pick color and icon
- **WHEN** the user picks rose and the gift icon in "Edit countdown" of `Mom` and saves
- **THEN** the line of `Mom` contains `[icon::gift] [color::rose]` and her card shows a rose gift icon

#### Scenario: Custom color
- **WHEN** the user picks the custom color `#ff8800` for `Launch` and saves
- **THEN** the line of `Launch` contains `[color::#ff8800]`

#### Scenario: Icon follows the type
- **GIVEN** the user opened "New countdown" and picked no icon
- **WHEN** the user chooses "Birthday"
- **THEN** the cake icon is selected

#### Scenario: Picked icon stays
- **GIVEN** the user picked the rocket icon in "New countdown"
- **WHEN** the user chooses "Birthday"
- **THEN** the rocket icon stays selected

#### Scenario: Defaults are not written
- **WHEN** the user creates the birthday `Mom` for 1967-03-11 without picking a color or an icon
- **THEN** its line is `- Mom 📅 1967-03-11 🔁 every year [type::birthday]` and its card shows a blue cake

#### Scenario: Unknown icon
- **GIVEN** the line `- Launch 📅 2027-01-29 [icon::spaceship]`
- **THEN** the card of `Launch` shows an hourglass
- **WHEN** the user pins the entry
- **THEN** the line still contains `[icon::spaceship]`

### Requirement: Countdown menu

Right-clicking a card or clicking its `⋯` button SHALL open a menu with "Edit", "Pin to My day" (or
"Unpin from My day" for a pinned entry), "Create reminder task…" and "Delete". "Delete" SHALL ask
"Delete the countdown "<name>"?" and remove the entry's line on confirmation.

#### Scenario: Menu items
- **WHEN** the user clicks `⋯` on the card of the unpinned entry `Launch`
- **THEN** the menu offers "Edit", "Pin to My day", "Create reminder task…" and "Delete"

#### Scenario: Pin from the menu
- **WHEN** the user chooses "Pin to My day" for `Launch`
- **THEN** the line of `Launch` ends with `[pinned::yes]` and its menu offers "Unpin from My day"

#### Scenario: Delete from the menu
- **WHEN** the user chooses "Delete" for `Launch` and confirms
- **THEN** the line of `Launch` is removed from the countdown file

#### Scenario: Cancel deleting
- **WHEN** the user chooses "Delete" for `Launch` and cancels the confirmation
- **THEN** the entry is kept

### Requirement: Reminder task

"Create reminder task…" SHALL open the "New task" dialog with the entry's name as the title and a
date 7 days before the entry's day ahead (the next occurrence of a birthday or anniversary), or
today if that date has passed. The task SHALL be an ordinary task, saved only when the user confirms
the dialog; the countdown file SHALL NOT change. A passed one-time entry SHALL NOT offer the menu
item.

#### Scenario: Seven days before
- **GIVEN** today is 2026-12-21 and the line `- Mom 📅 1967-03-11 🔁 every year [type::birthday]`
- **WHEN** the user chooses "Create reminder task…" for `Mom`
- **THEN** "New task" opens with the title `Mom` and the date 2027-03-04

#### Scenario: Less than seven days ahead
- **GIVEN** today is 2026-12-21 and the line `- Dad 📅 1965-12-28 🔁 every year [type::birthday]`
- **WHEN** the user chooses "Create reminder task…" for `Dad`
- **THEN** "New task" opens with the date 2026-12-21

#### Scenario: Lunar entry
- **GIVEN** today is 2026-12-21 and the line `- Mom 📅 1967-03-11 🔁 every year [type::birthday] [lunar::yes]`
- **WHEN** the user chooses "Create reminder task…" for `Mom`
- **THEN** "New task" opens with the date 2027-03-01

#### Scenario: Dialog cancelled
- **WHEN** the user chooses "Create reminder task…" and closes "New task" without saving
- **THEN** no task is created

#### Scenario: Passed one-time entry
- **GIVEN** today is 2026-12-21 and the line `- Together 📅 2023-08-03`
- **THEN** the menu of `Together` has no "Create reminder task…"

### Requirement: Countdown strip in My day

While the setting "Show countdowns in My day" is on, "My day" SHALL show a strip of chips above its
first day card: the pinned entries and the entries whose day ahead is within the next 7 days (today
included), nearest first, with the pinned passed one-time entries last. Each chip SHALL show the
entry's icon in its color, its name and its day count. The strip SHALL be counted from today
whatever days the cards show, and SHALL be hidden when it has no chip. Clicking a chip SHALL show
"Countdowns".

#### Scenario: Pinned and near entries
- **GIVEN** today is 2026-12-21 and the entries `Dad` (birthday, 1965-12-28), `Launch` (one-time, 2027-01-29, pinned), `Mom` (birthday, 1967-03-11) and `Together` (one-time, 2023-08-03, pinned)
- **THEN** the strip shows the chips "Dad · in 7 days", "Launch · in 39 days" and "Together · 1,236 days", in this order

#### Scenario: Eight days ahead
- **GIVEN** today is 2026-12-21 and the unpinned entry `Trip` (one-time, 2026-12-29)
- **THEN** the strip has no chip for `Trip`

#### Scenario: No chips
- **GIVEN** no entry is pinned and none is within the next 7 days
- **THEN** "My day" shows no strip

#### Scenario: Strip while showing other days
- **GIVEN** today is 2026-12-21 and the pinned entry `Launch` (2027-01-29)
- **WHEN** the user clicks › in "My day"
- **THEN** the strip still shows "Launch · in 39 days"

#### Scenario: Chip opens Countdowns
- **WHEN** the user clicks the chip of `Launch`
- **THEN** "Countdowns" is shown

#### Scenario: Strip turned off
- **GIVEN** the setting "Show countdowns in My day" is off and the entry `Launch` is pinned
- **THEN** "My day" shows no strip

### Requirement: Countdowns on day cards

The day cards of "My day", "My week" and the day stream of "My month" SHALL show, between the card's
header and its tasks, a chip for every entry whose day is that day: the date of a one-time entry and
every occurrence of a birthday or anniversary. A chip SHALL show the entry's icon in its color, its
name and the age or ordinal of that occurrence where one applies. Clicking it SHALL open "Edit
countdown". Chips SHALL be shown whatever the filters, the search, "Hide completed", "Completed
only" and the chosen context are. The day stream of "My month" SHALL also include the days of the
month that have an entry.

#### Scenario: Chip on its day
- **GIVEN** today is 2026-12-21 and the line `- Dad 📅 1965-12-28 🔁 every year [type::birthday]`
- **WHEN** "My week" shows the week of 2026-12-28
- **THEN** the card of Monday 2026-12-28 shows the chip "Dad · turns 61"

#### Scenario: One-time entry in the past
- **GIVEN** the line `- Exam 📅 2026-11-30`
- **WHEN** "My month" shows November 2026
- **THEN** the day stream has a card for November 30 with the chip "Exam"

#### Scenario: Occurrence of another year
- **GIVEN** the line `- Mom 📅 1967-03-11 🔁 every year [type::birthday] [lunar::yes]`
- **WHEN** "My month" shows February 2028
- **THEN** the card of 2028-02-25 shows the chip "Mom · turns 61"

#### Scenario: Day with only a countdown
- **GIVEN** December 2026 has no tasks, December 5 is selected and the line `- Dad 📅 1965-12-28 🔁 every year [type::birthday]`
- **THEN** the day stream shows the cards of December 4, 5, 6 and 28, and the card of December 28 reads "Free"

#### Scenario: Chips ignore filters
- **GIVEN** the context `Work` is chosen, the tag filter `#urgent` is active and the entry `Launch` is on 2027-01-29
- **WHEN** "My day" shows 2027-01-29
- **THEN** the card of that day shows the chip "Launch"

#### Scenario: Click a chip
- **WHEN** the user clicks the chip "Launch" on a day card
- **THEN** "Edit countdown" opens for `Launch`

### Requirement: Countdown marks in My month

The calendar of "My month" SHALL mark every day that has an entry (as in "Countdowns on day cards")
with the icon of its first entry in that entry's color, in addition to the shading and the dot for
open tasks. The day's tooltip SHALL end with the names of its entries, separated by commas, after
" · ".

#### Scenario: Marked day
- **GIVEN** the line `- Dad 📅 1965-12-28 🔁 every year [type::birthday] [color::teal]`
- **WHEN** "My month" shows December 2026
- **THEN** December 28 shows a teal cake mark and its tooltip reads "2026-12-28: 0 done, 0 open · Dad"

#### Scenario: Two entries on a day
- **GIVEN** the lines `- Launch 📅 2026-12-28 [color::blue]` and `- Dad 📅 1965-12-28 🔁 every year [type::birthday]`
- **THEN** December 28, 2026 shows a blue hourglass mark and its tooltip ends with " · Launch, Dad"

#### Scenario: Day without an entry
- **WHEN** an open task is dated December 22, 2026 and no entry falls on that day
- **THEN** the tooltip of December 22 reads "2026-12-22: 0 done, 1 open" and the day shows no countdown mark

#### Scenario: Shading is unchanged
- **GIVEN** no task was completed on 2026-12-28 and an entry falls on that day
- **THEN** December 28 is shown at level 0

### Requirement: Countdowns are not tasks

Entries SHALL NOT be shown as task rows and SHALL have no checkbox, drag handle or batch selection.
They SHALL NOT be counted in sidebar badges, day card counts, day progress, the heatmap and its
month summary, statistics or reports, SHALL NOT appear in "All", "Matrix", "Schedule",
"Unscheduled", "Recurring", single lists, search results or "Matches in other views", and SHALL NOT
be postponed automatically. A chosen context SHALL NOT hide them. Changes to entries SHALL NOT be
added to the undo history.

#### Scenario: Not counted in My day
- **GIVEN** today is 2026-12-21, one open task dated today and the line `- Exam 📅 2026-12-21`
- **THEN** the badge of "My day" and the count of today's card show 1

#### Scenario: Not postponed
- **GIVEN** "Auto-postpone overdue tasks" is on and the line `- Exam 📅 2026-11-30`
- **WHEN** the view is opened on 2026-12-21
- **THEN** the line of `Exam` is unchanged

#### Scenario: Not in All or in the search
- **GIVEN** the line `- Launch 📅 2027-01-29`
- **WHEN** the user searches for `Launch` in "All"
- **THEN** neither the board nor "Matches in other views" lists it

#### Scenario: Not in the statistics or reports
- **GIVEN** today is 2026-12-21, no tasks and the line `- Exam 📅 2026-12-21`
- **THEN** the open tasks card of "Statistics" shows 0 and the daily report lists no task

#### Scenario: Month summary
- **GIVEN** December 2026 has no completed tasks and three entries
- **THEN** "My month" shows "0 done this month" and "0 active days"

#### Scenario: Not undoable
- **GIVEN** the user completed the task `a` and then deleted the entry `Launch`
- **WHEN** the user presses Ctrl+Z
- **THEN** `a` is open again and `Launch` stays deleted

### Requirement: Countdown settings

The settings tab SHALL have a heading "Countdowns" with "Countdowns file" (the path of the countdown
file in the vault) and "Show countdowns in My day" (on by default). The file input SHALL save when
it is left or Enter is pressed; `.md` SHALL be added to a path without it, the characters
`\ : * ? " < > |` SHALL be replaced by `_`, and an empty input SHALL mean the default of the
interface language (`Shixu/Countdowns.md` in English, `时序/倒数日.md` in Chinese). After a change the
entries SHALL be read from the new file; the old file SHALL NOT be moved, changed or deleted, and
the new file SHALL only be created when an entry is saved. "Countdowns" SHALL be offered in "Default
view".

#### Scenario: Settings heading
- **WHEN** the user opens the plugin's settings tab
- **THEN** the heading "Countdowns" offers "Countdowns file" and "Show countdowns in My day", which is on in a new installation

#### Scenario: Change the file
- **GIVEN** `Shixu/Countdowns.md` has two entries and `Family/Dates.md` does not exist
- **WHEN** the user types `Family/Dates` in "Countdowns file" and presses Enter
- **THEN** the setting is saved as `Family/Dates.md`, "Countdowns" shows no entry, `Shixu/Countdowns.md` is unchanged and `Family/Dates.md` is not created

#### Scenario: Half-typed path is not used
- **WHEN** the user types `Fam` in "Countdowns file" without leaving the field
- **THEN** the entries are still read from the previous file

#### Scenario: Empty means the default
- **GIVEN** the interface is English
- **WHEN** the user clears "Countdowns file" and leaves the field
- **THEN** the entries are read from `Shixu/Countdowns.md`

#### Scenario: Characters are cleaned
- **WHEN** the user enters `Dates: 2027?` in "Countdowns file" and leaves the field
- **THEN** the setting is saved as `Dates_ 2027_.md`

#### Scenario: Default view
- **WHEN** the user sets "Default view" to "Countdowns" and reopens the view
- **THEN** "Countdowns" is shown

#### Scenario: Turn the strip off
- **GIVEN** "My day" shows the countdown strip
- **WHEN** the user turns "Show countdowns in My day" off
- **THEN** the open view shows no strip

### Requirement: Initial countdown file

When "Countdowns file" has no saved value at the start of the plugin, its initial value SHALL be
`时序/倒数日.md` if that file exists in the vault, otherwise the default of the interface language,
and SHALL be saved right away. A saved value SHALL NOT be changed by a later change of language.

#### Scenario: New English vault
- **GIVEN** Obsidian is in English and there is no settings file
- **WHEN** the plugin starts
- **THEN** "Countdowns file" is saved as `Shixu/Countdowns.md`

#### Scenario: New Chinese vault
- **GIVEN** Obsidian is in Chinese and there is no settings file
- **WHEN** the plugin starts
- **THEN** "Countdowns file" is saved as `时序/倒数日.md`

#### Scenario: Existing Chinese file in an English vault
- **GIVEN** Obsidian is in English, the settings have no countdown file and the vault contains `时序/倒数日.md`
- **WHEN** the plugin starts
- **THEN** "Countdowns file" is saved as `时序/倒数日.md`

#### Scenario: Saved value is kept
- **GIVEN** "Countdowns file" is saved as `Shixu/Countdowns.md`
- **WHEN** the user sets "Language" to "中文"
- **THEN** "Countdowns file" is still `Shixu/Countdowns.md`

### Requirement: Countdown file changed outside the plugin

When the countdown file is created, modified, deleted or renamed outside the plugin, the plugin
SHALL read the entries again and refresh the section, the strip, the chips and the marks. The
plugin's own writes SHALL NOT trigger a re-read. A renamed file SHALL no longer be the countdown
file.

#### Scenario: Line added in the editor
- **GIVEN** "Countdowns" is shown
- **WHEN** the user adds `- Trip 📅 2027-04-02` to the countdown file in the Markdown editor
- **THEN** the card of `Trip` appears shortly after

#### Scenario: File deleted
- **GIVEN** "Countdowns" shows two cards
- **WHEN** the user deletes the countdown file in the file explorer
- **THEN** "Countdowns" shows "No countdowns yet"

#### Scenario: File renamed
- **GIVEN** the countdown file is `Shixu/Countdowns.md`
- **WHEN** the user renames it to `Shixu/Dates.md` in the file explorer
- **THEN** "Countdowns" shows no entry, and "Countdowns file" is still `Shixu/Countdowns.md`

#### Scenario: Own writes are ignored
- **WHEN** the user pins an entry in the view
- **THEN** the plugin's own write of the countdown file does not cause a re-read

### Requirement: Countdowns on phones

At widths up to 760 pixels "Countdowns" SHALL show its cards in one column, and the countdown strip
of "My day" SHALL stay on one line that scrolls sideways. The `⋯` button of a card SHALL always be
shown on touch devices. The countdown dialog SHALL fit the screen and scroll when the keyboard
covers it.

#### Scenario: One column
- **GIVEN** the view is 400 pixels wide
- **WHEN** "Countdowns" is shown with three entries
- **THEN** the three cards are stacked in one column, each with a visible `⋯` button

#### Scenario: Wide window
- **GIVEN** the view is 1000 pixels wide
- **WHEN** "Countdowns" is shown with three entries
- **THEN** the cards are shown side by side

#### Scenario: Strip scrolls sideways
- **GIVEN** the view is 400 pixels wide and the strip has six chips
- **THEN** the chips stay on one line and the strip scrolls sideways without scrolling the page

#### Scenario: Dialog on a phone
- **GIVEN** the view is 400 pixels wide
- **WHEN** the user opens "New countdown"
- **THEN** every field and the "Save" button can be reached by scrolling the dialog
