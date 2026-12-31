# Fit my day

Fit my day turns today's list into a timetable. It puts the tasks without a time into the free parts of your working hours, and you decide what to keep.

## Propose a timetable

1. Open **Schedule** and choose the day.
2. Press **Fit my day** in the **All day / no time** area.
3. Look at the dashed blocks. Nothing is saved yet.
4. Press **Apply** to keep the times, or **Discard** to drop them.

Tasks that already have a time stay where they are, and the others go around them. Shelved, blocked and waiting tasks are left out.

## Change the proposal

| To | Do this |
| --- | --- |
| Move a task | Drag its block to another hour, or choose **Earlier**, **Later**, **Morning** or **Afternoon** in its menu |
| Leave a task out | Press `✕` on its block, or choose **Not today** |
| Deal with what didn't fit | Press **Move to tomorrow** under **Did not fit** |

On phones, tap a block to open its menu. A moved block keeps its length.

## How long a task takes

A block is as long as the task's estimate, less the time you already tracked. A task estimated at 2 hours with 45 minutes tracked gets 1 hour 15 minutes. If the estimate is used up, 5 minutes are planned.

Without an estimate, a [duration tag](what-now.md) such as `#15min` counts. Tasks with neither get the **Default task length in minutes**.

Tasks are never split. A task that is longer than each of your working periods is listed under **Did not fit**.

A task that already has a time keeps its whole estimate free, also when you tracked part of it.

## Which tasks come first

The order of the board counts. With **Priority first**, important and urgent tasks get the first free places. With **Manual**, it is the order you dragged the tasks into in My day.

## When the day changes

Press **Re-fit from now** to plan the rest of today again. On other days the button is called **Re-fit**. It only moves times that were proposed. A time counts as yours once you set it yourself, in the details or by dropping the task on an hour.

A proposed time belongs to its day. It goes away when the task moves to another day, and a repeating task doesn't pass it on.

```md title="In your file"
- [ ] Draft the outline 📅 2026-12-10 ⏰ 10:10 [proposed::yes]
```

**Apply** is one step to undo, and it never changes dates.

## Settings

They are under **Settings → Quiet Tasks → Planning, focus & motivation → Day planning**.

| Setting | Default | Meaning |
| --- | --- | --- |
| **Working hours** | `09:00-12:30`, `14:00-18:00` | One or more periods, separated by commas |
| **Default task length in minutes** | 30 | Planned for a task without an estimate or duration tag |
| **Break duration between tasks in minutes** | 10 | Kept free after each task |
