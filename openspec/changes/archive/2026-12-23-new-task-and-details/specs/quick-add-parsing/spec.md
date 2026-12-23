## ADDED Requirements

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
| German | `dauert`, `dauer`, `schätzung` | `warten auf`, `warte auf` | `blockiert durch`, `blockiert von` | `link:` |

- An estimate SHALL be a duration with its unit directly after the keyword (`2h`, `1h30m`, `1.5 hours`,
  `30 min`, `2小时`, `1个半小时`, `半小时`, `2 std`) or hours and minutes (`1:30`). A number alone SHALL stay in
  the title.
- People SHALL be wikilinks anywhere in the text, or plain names at its end once dates, times, priority,
  tags and the other fields are taken out: in English one or more words with a capital first letter, in
  Chinese one word after a space or colon. In German, where every noun has a capital letter, only
  wikilinks SHALL count. The task SHALL wait since today unless `[since::…]` says otherwise.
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
- **WHEN** the user enters `Bericht dauert 1 stunde 30 min` or `Warten auf Antwort`
- **THEN** the first task is titled `Bericht` and estimated at 1h30m, the second keeps its title and waits for nobody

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

## MODIFIED Requirements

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
