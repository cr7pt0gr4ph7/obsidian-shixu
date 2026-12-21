## Why

The planning boards ("My day", "My week", "My month", "Schedule") show only the plugin's own tasks.
A user who plans the day there cannot see their meetings, so they plan work into hours that are
already taken and have to keep a calendar app open next to Obsidian.

## What Changes

- A new "Calendars" section in the settings holds a list of calendar feeds. A feed has a name, a
  source, a color and an "Enabled" toggle. The source is an `https://` or `webcal://` address of an
  `.ics` feed (Google, Outlook, iCloud and others) or an `.ics` file in the vault.
- Adding a feed fetches it once and says how many events it found, or what went wrong.
- Feeds are refreshed when Obsidian starts, every 30 minutes while the view is open, when the app
  comes back to the foreground, and by the command "Refresh calendars". A vault file is read again
  when it changes.
- Calendar events are shown read-only on the planning boards:
  - "Schedule": timed events sit in the row of their start hour, sorted with the tasks; all-day
    events sit at the top of "All day / no time".
  - "My day" and "My week": one compact line under the card header
    (`3 events · 09:30 Standup · 11:00 Review …`); a click expands it to one line per event.
  - "My month": the same line in the cards of the day stream. A day with events but no tasks gets a
    card that reads "2 events" instead of "Free". The heatmap does not change.
- An event shows a calendar icon in place of the completion circle, the color of its feed and its
  time range (`09:30–10:15`). It cannot be completed, dragged or selected.
- Clicking an event shows its title, time, location and calendar, with "Create task". That opens
  "New task" with "Prepare for <title>" and the event's date and time. The task is an ordinary task
  with no link back to the event.
- Recurring events, their exceptions and time zones are read with the `ical.js` library; times are
  shown in the device's time zone.
- A new header button "Hide events" / "Show events" on the four planning boards, also in the `⋯`
  menu, shown once a feed exists.
- The search text also filters events by title and location. The tag and list filters do not hide
  events.
- Events are not tasks: they are left out of the day progress, the sidebar counts, the heatmap, the
  statistics and the reports.
- The events fetched last are kept on the device, so they stay visible offline. A feed that cannot
  be refreshed keeps its last events; the settings show when each feed was last updated or why it
  failed.
- Feed addresses are secrets. A new setting "Store feed URLs as secrets" keeps them in Obsidian's
  secret storage (Obsidian 1.11.4 and later) instead of the plugin's settings file. The settings
  show only the host of a saved address, and addresses never appear in notices or in the console.

Not part of this change:

- Writing to a calendar (creating, moving or answering events).
- Exporting tasks as an `.ics` file: see the change `calendar-export`.
- A timeline in which events and tasks have a height by their duration: see the deferred change
  `schedule-proportional-timeline`. Here an event longer than an hour sits in its start row only.
- The search terms `is:event` and `-is:event`. They belong to the search query language
  (`search-query-language`) and are added once that is available.
- Calendar events in the daily, weekly or monthly report.
- Accounts and sign-in (Google or Microsoft APIs, CalDAV). Only feeds that an address or a file can
  reach are supported.

## Capabilities

### New Capabilities

- `calendar-events`: calendar feeds and their settings, fetching and refreshing, the event cache,
  errors, secret feed addresses, which events fall on a day, how events look on each planning board,
  event details, "Create task", the events button, search, and what events are left out of.

### Modified Capabilities

- `planning-boards`: "My month day stream" (days with events get a card; the card label counts
  events; "Free" means no tasks and no events).
- `main-view`: "Header search and toggles" (the events button) and "Header stays on one line" (the
  events button leaves the header with the other icon buttons).
- `mobile`: "Mobile overflow menu" ("Hide events" / "Show events").
- `settings`: "View preferences" (the events button's state is saved).

## Impact

- Requirements added: [[openspec:calendar-events#Calendar feeds]],
  [[openspec:calendar-events#Feed sources]], [[openspec:calendar-events#Checking a new feed]],
  [[openspec:calendar-events#Refreshing feeds]], [[openspec:calendar-events#Event cache]],
  [[openspec:calendar-events#Feed errors]], [[openspec:calendar-events#Feed URLs as secrets]],
  [[openspec:calendar-events#Feed URLs stay private]],
  [[openspec:calendar-events#Events on a day]], [[openspec:calendar-events#Recurring events]],
  [[openspec:calendar-events#Event times]], [[openspec:calendar-events#Events from the plugin's own export]],
  [[openspec:calendar-events#Event appearance]],
  [[openspec:calendar-events#Events in Schedule]],
  [[openspec:calendar-events#Events in day cards]],
  [[openspec:calendar-events#Events in My month]], [[openspec:calendar-events#Event details]],
  [[openspec:calendar-events#Task from an event]], [[openspec:calendar-events#Events button]],
  [[openspec:calendar-events#Searching events]],
  [[openspec:calendar-events#Events are not tasks]],
  [[openspec:calendar-events#Events on phones]].
- Requirements modified: [[openspec:planning-boards#My month day stream]],
  [[openspec:main-view#Header search and toggles]],
  [[openspec:main-view#Header stays on one line]], [[openspec:mobile#Mobile overflow menu]],
  [[openspec:settings#View preferences]].
- Requirements that stay as they are and that events must not disturb:
  [[openspec:planning-boards#Tasks on a day]], [[openspec:planning-boards#Day progress]],
  [[openspec:planning-boards#My month heatmap]], [[openspec:planning-boards#Schedule timeline]],
  [[openspec:planning-boards#Schedule interactions]], [[openspec:main-view#Search]],
  [[openspec:main-view#Matches in other views]], [[openspec:sidebar#Section counts]],
  [[openspec:statistics-and-reports#Daily report]],
  [[openspec:statistics-and-reports#Weekly report]],
  [[openspec:statistics-and-reports#Monthly report]],
  [[openspec:settings#Settings changed outside the plugin]].
- lat.md sections touched: [[view#Section#Planning boards]], [[view#Header#View toggles]],
  [[view#Header#Collapsing to one line]], [[view#Filters]], [[view#Phone layout]], [[settings]]
  (a new "Calendars" section and [[settings#Settings#View preferences]]),
  [[architecture#Plugin entry]] (refresh timer, vault events for `.ics` files, the new command), a
  new "Calendar event" concept in [[data-model]], and new decisions in `decisions.md`.
- Decisions that bind the area:
  - [[decisions#Plain Markdown as the only data store]]. This change **amends** it: it says the only
    state besides the vault is `data.json`, and the event cache is a second file in the plugin
    folder. The cache holds nothing that cannot be fetched again, and tasks stay in Markdown.
  - [[decisions#Count top-level tasks in statistics]]: events are not counted anywhere.
  - [[decisions#Settings tab from setting definitions]]: the feed list is built like the grouping
    rules.
  - [[decisions#Native color picker]]: a feed's color uses it.
  - [[decisions#Menu button for every context menu]]: an event has no context menu; its actions are
    buttons in the details.
  - [[decisions#Bundle for current engines]] and [[decisions#First paint before all rows]]: the
    parser adds 76 KB (23 KB gzipped) to a 446 KB bundle, and feeds are parsed after the first
    paint.
- Constraints: [[constraints#Touch devices and small screens]],
  [[constraints#Vault files change outside the plugin]] (`.ics` files in the vault),
  [[constraints#Settings tab rendering by Obsidian version]]. New: Obsidian's secret storage exists
  only from 1.11.4 and is kept per device; calendar feeds define their own format (RFC 5545) and
  time zone names.
- Code: a new `src/calendar/` (feed settings, fetching with Obsidian's `requestUrl`, parsing with
  `ical.js`, occurrences on a day, cache); the "Calendars" section in `src/settings-view.ts` and
  new fields in `src/settings.ts`; `ScheduleBoard`, `DayBoard`, `WeekBoard`, `MonthBoard` and
  `src/view/boards/days.ts`; the header and the mobile menu; a details popover; the command in
  `src/main.ts`; English and Chinese texts; styles.
- New dependency: `ical.js`.
- New settings: `calendarFeeds`, `storeFeedUrlsAsSecrets`, `showEvents`. One new file in the plugin
  folder (the cache). No file in the vault is written or changed.
