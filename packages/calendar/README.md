# Calendar

Reads iCalendar feeds (`.ics`) and gives the events of each day. It needs no Obsidian: the caller fetches the feeds.

```ts
import { eventsOnDay } from "@quiet-tasks/calendar/days";
import { occurrencesBetween, parseFeed } from "@quiet-tasks/calendar/ics";
```

| Module | Content |
| --- | --- |
| `feeds` | Feeds as saved in the settings, and how their source is read |
| `ics` | Parses a feed and finds the occurrences of its events, with [ical.js](https://github.com/kewisch/ical.js) |
| `zones` | Time zones by their IANA and Outlook names |
| `days` | The events of a day, in the device's time zone, with their texts |
| `lunar` | Chinese lunar dates, solar terms and holidays |
