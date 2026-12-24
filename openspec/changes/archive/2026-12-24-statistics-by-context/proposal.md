## Why

The "Completed by" card of "Statistics" splits the completed tasks by list, tag and weekday. Contexts group tags into
areas such as "Work" and "Home", but how the completed tasks spread over them could only be seen by choosing one context
after the other.

## What Changes

- **A tab "Contexts"** in the "Completed by" card, between "Tags" and "Weekdays", shown while there are contexts: a row per
  context with completed tasks, then "Unassigned".
- **A click on a row** chooses that context, as in the sidebar; a click on the chosen one clears the choice.
- "Include repeating tasks" applies to the new tab too.

## Capabilities

### Modified Capabilities

- `statistics-and-reports`: new requirement "Completed by contexts"; "Completed by tags and weekdays" and "Repeating tasks
  in the breakdowns" name the new tab.

## Impact

`features/statistics/stats.ts` and `view/boards/stats/StatsCompletedBy.svelte`. The copied reports do not change.
