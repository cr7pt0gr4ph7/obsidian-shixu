## Context

`src/view/boards/ScheduleBoard.svelte` shows one day: the area "All day / no time" with the day's
tasks without a time, and one row per hour from 07:00 to 23:00 with the timed tasks of that hour.
A task has a time (`⏰ HH:MM`) but no length. Dropping a task on an hour sets the shown date and the
full hour. On touch devices dragging is off, so a time can only be set in the detail drawer.

Every task change in `src/store.ts` snapshots the list files it touches and pushes one undo entry;
batch actions do this once for all their tasks. Auto-postpone moves the date of overdue tasks to
today, keeps their time and is outside the undo history. Completing a repeating task inserts a copy
that keeps the time.

Two other features are being designed separately: a task length (`[estimate::1h30m]`, shared with a
focus timer) and calendar events from feeds. This change must work without them.

## Goals / Non-Goals

**Goals:**

- One press gives a timetable for the day that the user can read, adjust and accept or drop.
- The rule is simple enough to explain in a tooltip: the board's order, the earliest free gap.
- Everything the feature remembers is in the task lines.
- A proposed time never turns into an appointment the user did not make.

**Non-Goals:**

- Lengths per task, events from feeds as busy time, and blocks whose height shows their length.
  The placement function takes a length per task and a list of busy intervals as input, so each of
  these only changes what is passed in.
- A saved "morning" / "afternoon" preference per task.
- Splitting a task over several gaps, and planning several days at once.
- Learning from past days. The rule is fixed.

## Decisions

1. **A marker field says that a time was proposed.** "Apply" writes `⏰ HH:MM [proposed::yes]`. The
   marker is what lets the plugin treat such a time as movable: "Re-fit" plans it again, a date
   change removes it, and the next occurrence of a repeating task does not copy it. Setting the
   time by hand removes the marker. The field is renamable like the other flags
   ([[decisions#Configurable field names]]) and has no emoji form.
   - Rejected: no marker. Auto-postpone keeps the time, so yesterday's unfinished 16:00 proposal
     would be a fixed 16:00 appointment today, and the feature would fill the day with busy time it
     invented itself.
   - Rejected: keeping the plan in the plugin's settings file. It conflicts with
     [[decisions#Plain Markdown as the only data store]], and the plan would not follow the file
     to another device.
   - motivated_by: [[decisions#Plain Markdown as the only data store]],
     [[decisions#Auto-postpone overdue tasks]], [[decisions#Next occurrence as a new copy]].

2. **A proposed time is removed whenever the task's date changes.** One rule covers auto-postpone,
   "Tomorrow", drops on a day and batch rescheduling. For auto-postpone this happens outside the
   undo history ([[decisions#Undo by file snapshots]]); that is accepted because the user did not
   choose the time. A drop on an hour slot of the Schedule board sets a time of the user's choice,
   so it keeps the time it sets and only removes the marker.
   - Rejected: keeping the time and only the marker deciding. The task would sit at a time of day
     that was computed for another day's free gaps until the user presses the button again.

3. **The sort mode steers the placement.** Candidates are taken in the order "All day / no time"
   shows them. With "Priority first" that is important and urgent first; with "Manual" it is the
   day's `[order::n]` order, which the user sets by dragging in "My day". No new field or control
   is needed to say what comes first.
   - Rejected: a saved pin per task (`[part::morning]`). It needs a field, a drawer control and
     quick-add words for a wish that the preview's "Morning" / "Afternoon" already serves per day.
   - motivated_by: [[view#The Quiet Tasks view#Sort mode]], [[data-model#Data model#Manual order]].

4. **First fit, whole tasks, one break rule.** In order, each task takes the earliest start, on a
   5-minute step, at which its whole length lies inside one working period and free time. After
   every block, fixed or proposed, the break is left free before the next proposed block. A
   proposed block may end exactly when a fixed task starts. A task that fits nowhere is reported,
   not squeezed in.
   - Rejected: packing the day as full as possible (best fit). It gives a tighter day but the user
     cannot predict where a task lands.

5. **The preview is not saved.** It lives in the view until "Apply", "Discard", another shown day
   or closing the view. If a list file changes meanwhile
   ([[constraints#Vault files change outside the plugin]]), the proposal is computed again and the
   blocks the user moved or removed stay as the user left them, as far as their tasks still exist.

6. **Touch devices get a tap menu.** Dragging tasks is off on touch
   ([[constraints#Touch devices and small screens]]), so every adjustment that dragging offers is
   also a menu item on the block: one hour earlier or later, the morning, the afternoon, not today.
   The same menu opens from the block's menu button on a desktop
   ([[decisions#Menu button for every context menu]]).

7. **The timeline keeps its hour rows.** A proposed block is shown in the row of its start hour
   with its range as text ("10:10–10:40"). Blocks whose height shows their length are left to the
   change that introduces task lengths, because they change the requirement "Schedule timeline"
   for all events.

8. **"Apply" is one batch operation in the store.** It snapshots every affected list once and
   pushes one undo entry, like the existing batch actions. "Move to tomorrow" for tasks that did
   not fit is the existing batch reschedule and its own undo step, so undoing "Apply" never moves
   dates and undoing the move never touches times.

9. **Settings in a section of their own.** "Day planning" follows "General" and holds the working
   hours, the default length and the break. Working hours are one text input
   (`09:00-12:30, 14:00-18:00`), which the settings tab can describe as a setting definition
   ([[decisions#Settings tab from setting definitions]]) without a custom control.

## Constraints

- [[constraints#Touch devices and small screens]] binds "Adjusting the timetable preview": no
  adjustment may need dragging, and the bar must fit a 360-pixel-wide window.
- [[constraints#Vault files change outside the plugin]] binds "Timetable preview": the preview must
  survive a re-read of the lists.
- [[constraints#Inline field syntax]] and [[constraints#Tasks plugin task format]] bind "Proposed
  time marker": the marker is an inline field after the Tasks plugin's emoji attributes.

## Risks / Trade-offs

- A new field in task lines → it is written only on "Apply" and removed by the plugin itself when
  the time stops being a proposal; a file never gains it by a settings change.
- Auto-postpone removes proposed times without an undo step → only times the plugin chose; the
  notice of auto-postpone stays as it is.
- With auto-postpone off, an overdue task keeps its old date and its proposed time on the next day
  → it is marked, so "Re-fit" plans it again; until then it is shown with the proposed look.
- Fixed tasks have no length yet, so a two-hour meeting blocks only the default length → the user
  moves blocks in the preview; solved by the task-length change.
- Without lengths per task all blocks are equal, so the proposal is a sequence more than a plan →
  still fills the timeline in one press, which is the missing step today.

## Migration Plan

No migration. Vaults without the field are unaffected. The new field name is completed like
earlier added field names (see settings "Completing partly saved field names"). An older plugin
version reads `[proposed::yes]` as title text; the README notes this.

## Follow-up

- Task lengths: use `[estimate::…]` for candidates and fixed tasks instead of the default length.
- Feeds: pass events of the day as busy intervals.
- Timeline: blocks with a height for their length.
