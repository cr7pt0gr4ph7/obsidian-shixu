## Context

The planning boards read tasks from the task store (`src/store.ts`) and place them on days with
`taskCoversDate` and `rowsForDay` (`src/view/boards/days.ts`). "Schedule" has one row per hour from
07:00 to 23:00; a task has one time and no duration. Everything the plugin persists is Markdown in
the vault plus `data.json`. The plugin makes no network requests today.

The bundle is 446 KB minified (144 KB gzipped). Obsidian's `requestUrl` fetches without the
browser's cross-origin limits on desktop and on phones.

## Goals / Non-Goals

**Goals:** see meetings where the day is planned; correct times for recurring events, exceptions
and time zones; events never counted as work; usable offline and on phones; feed addresses treated
as secrets.

**Non-Goals:** writing to calendars; accounts and CalDAV; event durations in the timeline; events in
reports; the export of tasks (`calendar-export`); `is:event` in the search.

## Decisions

### Calendar events are not tasks

Events live in their own in-memory store next to the task store and never become `TaskNode`s. Every
count, progress bar, statistic, report, sort, batch action and drag source reads the task store, so
events stay out of all of them without exceptions in that code.

- Rejected: events as read-only tasks in a virtual list. Every feature that reads tasks would need
  a check, and one missed check would let the plugin try to write an event to a file.
- motivated_by [[decisions#Count top-level tasks in statistics]] and
  [[decisions#Plain Markdown as the only data store]].

### Feeds are settings, events are a disposable cache

The list of feeds (name, source, color, enabled) is saved in `data.json` like the grouping rules.
The text of each feed as fetched last is kept in a file per feed in the plugin folder, with the time
of the fetch. Deleting the cache loses nothing: the next refresh writes it again.

This **amends** [[decisions#Plain Markdown as the only data store]], which names `data.json` as the
only state besides the vault: disposable caches of external data may live in the plugin folder. User
data still lives only in Markdown.

- Rejected: no cache. No conflict with the decision, but no events on a train or a plane, which is
  when a phone user looks at the day.
- Rejected: saving feeds as `.ics` files in the vault. Meeting data would land in the notes, in
  search results of other tools and in the sync history, rewritten every 30 minutes.
- Rejected: the cache inside `data.json`. A large calendar would be rewritten with every settings
  change and synced with the settings.
- motivated_by [[decisions#Plain Markdown as the only data store]] (amended).

### Parse feeds with ical.js

`ical.js` reads the feeds and expands recurring events. It adds 76 KB minified (23 KB gzipped),
about 17% of the bundle.

- Rejected: a hand-written parser, about 500 lines. Reading single events is easy; recurrence rules
  with exceptions (`EXDATE`, changed single occurrences), daylight saving changes and Outlook's time
  zone names are where a small parser is silently wrong, and a meeting shown an hour off is the
  worst bug this feature can have.
- Rejected: `node-ical`. It needs Node modules and pulls in a time zone database.
- Feeds are parsed after the first paint of the board, and occurrences are expanded only for the
  days a board shows ([[decisions#First paint before all rows]]).
- New constraint "Calendar feed format": RFC 5545 and the providers' variations define the input;
  the plugin reads leniently and skips what it cannot read.

### A toggle decides where feed addresses are stored

A feed address with a private token gives read access to a whole calendar. "Store feed URLs as
secrets" (off by default) moves the addresses into Obsidian's secret storage; `data.json` then holds
only the name of each secret. With the toggle off, addresses are in `data.json` and the settings
say that this file may be synced or committed.

- Secret storage needs Obsidian 1.11.4; the plugin supports 1.7.2. On older versions the toggle is
  shown disabled with the reason.
- Secrets are kept per device. With the toggle on, a feed synced to another device shows "Enter the
  address on this device" until the user does.
- Rejected: always `data.json`. Simple and synced, but the token ends up in git for users who
  commit `.obsidian`.
- Rejected: always secret storage. It would drop support for Obsidian before 1.11.4 or need a
  silent fallback, which hides where the secret is.
- New constraint "Secret storage per device and version".
- Off by default, so feeds work on every device after a sync without extra steps; the description
  recommends turning it on when the vault is committed or shared.

### An event sits in the row of its start hour

"Schedule" keeps one row per hour. An event from 09:00 to 11:00 sits in the 09:00 row and shows
`09:00–11:00`. Events before 07:00 and after 23:00 follow the rule for tasks.

- Rejected: repeating the event in every hour it covers. Busy hours are visible, but the same event
  appears several times.
- Deferred: a proportional timeline (`schedule-proportional-timeline`). It changes the whole board
  and raises the question of durations for tasks.

### The search filters events, the tag and list filters do not

Events have a title and a location but no tags and no list. The search text is matched against
title and location. Tag, list and quick filters leave events visible; the events button hides them.
Once the search query language exists, `is:event` and `-is:event` select or exclude events; that is
part of a later change.

- Rejected: hiding events whenever a tag or list filter is active. Picking a list to plan its tasks
  is exactly when the meetings matter.

### Times in the device's time zone

Timed events are converted to the device's time zone, all-day events keep their dates. Events
without a time zone ("floating") are shown at the time written.

### Refresh without background work

Feeds are refreshed at start, every 30 minutes while a Quiet Tasks view is open, when the window becomes
visible again after more than 30 minutes, and by command. A failed background refresh shows no
notice; only a refresh the user asked for does.

- motivated_by [[constraints#Touch devices and small screens]] (no timers while the phone app is in
  the background).

## Risks / Trade-offs

- A feed can be large (years of history). Mitigation: parse after the first paint, expand only the
  shown days, and skip events that ended more than a year ago when caching.
- A feed address in `data.json` can leak through sync or git. Mitigation: the toggle, the hint in
  the settings, and never showing or logging the full address.
- The 30-minute refresh shows events up to 30 minutes old, on top of the provider's own delay
  (Google can take hours to update a feed). The settings say when each feed was updated.
- `ical.js` needs the time zone definitions that feeds carry. Mitigation: feeds from Google, Outlook
  and iCloud include them; for a named zone without a definition the plugin falls back to the
  browser's time zone data, and to the written time if that fails too.

## Open Questions

- Should "Create task" offer a second choice without the "Prepare for" prefix?
- Should a feed have its own refresh interval?
