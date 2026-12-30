# Cleaning up the sidebar

Status: proposal. Nothing here is decided or implemented.

The sidebar shows 12 views in four groups, plus contexts, favorites, lists and tags, whether or not they are in use. "Activity" is an icon at the foot, beside the settings. This proposal compares three ways to make it calmer without hiding what the plugin can do. The clickable mockups are on the [design canvas](https://claude.ai/artifact/NNdqhsWKtPParRcFnr9E84), which is private to its owner until shared.

## What is wrong today

Measured in Obsidian 1.16.2 on 2026-12-30, on a 1152 × 822 view, where the sidebar has 778 px of height:

- A new vault already needs 965 px, so it scrolls before the first task exists. With five lists it needs 1356 px, and the lists start below the fold.
- A new vault shows 21 rows and headings. My day, the view the plugin opens with, is the eighth view in the list.
- View names stand without an explanation, so a newcomer sees "Matrix" or "Schedule" but not what they are for.
- A pinned list appears twice: under "My favorites" and under "My lists".

## Users

Five assumed users, guessed from what the plugin offers. They are not based on interviews or usage data.

| User | Situation | Needs in sight | Rarely needs |
| --- | --- | --- | --- |
| Newcomer | Installed the plugin today. The vault has no tasks yet. | My day, a way to add a task, a hint that more exists | Everything else, until there are tasks |
| Daily planner | Employee with a full calendar. Plans each morning and reviews on Friday. | My day, My week, Schedule, Statistics on Fridays | Contexts, Tags, Activity |
| Freelancer | Several clients plus a private life. Separates them by context and list. | Contexts, client lists, Unscheduled, Waiting for | Matrix, My month, Activity |
| Student | One list per course, fixed deadlines, a goal per term. | My week, course lists, Goals | Waiting for, Contexts, Activity |
| On the phone | Any of the above, away from the desk. The sidebar is a drawer. | My day, a few lists, large targets | Statistics, sorting and tree options |

User stories:

- As a **newcomer**, I want to write down a task without first understanding the sidebar, and to find out later what else there is.
- As a **daily planner**, I want my morning views and my Friday review one click away, and nothing else asking for attention in between.
- As a **freelancer**, I want to see one client or one context at a time, and to notice when something has no date or waits for someone.
- As a **student**, I want my courses and my goal for the term in view, without the tools I never use.
- As someone **on the phone**, I want to reach my day and my lists with a thumb, without scrolling past views meant for the desk.

## Concepts

### A. Short sidebar (recommended)

- My day, My week and All are pinned at first. Unscheduled and Waiting for appear by themselves while they hold tasks.
- "More views" opens a panel with every view, grouped by question (Plan your time, Sort things out, Look further, Look back). Each has a one-line explanation, and all but Activity have a pin. "Pin all views" brings back today's completeness.
- A view opened from the panel shows as a row while it is open, so it is always clear where you are.
- One kind of pin covers views, lists and tags and replaces "My favorites". A pinned list moves to the top instead of appearing twice.
- Contexts become a switcher in the sidebar header. A vault without contexts keeps the plugin name there, and "Set up contexts" sits in the panel.
- The tools for lists move from four buttons to `⋯` and `+`, shown on hover and always on touch. The heading's existing right-click menu already holds sorting and the tree display; search would join it. Tags start collapsed, and are absent until a tag exists.
- The sidebar's own `+` goes away, because the header has one. Activity and the settings stay at the foot.

### B. Five places

Planner, Tasks, Goals, Memos and Statistics replace the 12 views. Planner and Tasks hold theirs as tabs. Activity stays at the foot. It is tidy and complete, but moves controls into a header that is already full and changes what every view command opens.

### C. Icon strip

A narrow strip whose icons open panels. It leaves the most room for tasks, but sits next to Obsidian's own icon ribbon, its icons must be learned, and dragging a task onto a list needs the panel open first.

## Workflows

A step is one click or one scroll, starting from My day with five lists and two contexts, on a 1152 × 822 view. Counted by hand from the current plugin and these mockups, not measured with users. “Then 1” is the count after pinning the view or leaving Tags open.

| Workflow | User | Today | A | B | C |
| --- | --- | --- | --- | --- | --- |
| Write down the first task | Newcomer | 1 | 1 | 1 | 1 |
| Find out which views exist and what they do | Newcomer | 0, but names only | 1, each one explained | 1, names only | 2, names only |
| Give today’s tasks an hour (Schedule) | Daily planner | 1 | 2, then 1 | 1 | 2 |
| Look back on the week (Statistics) | Daily planner | 1 | 2, then 1 | 1 | 1 |
| Switch to the context “Work” | Freelancer | 1 | 2 | 2 | 2 |
| Open a client’s list | Freelancer | 2 | 1 | 1 | 2 |
| Drag a task onto a client’s list | Freelancer | Scroll while dragging | Drop directly | Drop directly | Open the panel first |
| Sort out tasks without a date (Unscheduled) | Freelancer | 1 | 1, shown while it has tasks | 2 | 2 |
| Ask who still owes an answer (Waiting for) | Freelancer | 1 | 1, shown while it has tasks | 2 | 2 |
| Check progress on a goal | Student | 1 | 2, then 1 | 1 | 1 |
| Show all tasks with one tag | Student | 2 | 2, then 1 | 2, then 1 | 2 |
| Bring back a deleted task | Anyone | 2 | 2 | 2 | 2 |

| Measure | Today | A | B | C |
| --- | --- | --- | --- | --- |
| Rows and headings in a new vault | 21 | 6 | 7 | 8 icons |
| Fits without scrolling, five lists | No (1356 of 778 px) | Yes | Yes | Yes |
| Steps for the ten countable workflows, first time | 13 | 16 | 15 | 17 |
| The same after pinning three views and opening Tags | 13 | 12 | 14 | 17 |
| Effort to build | None | Medium: sidebar only | High: sidebar, header and commands | High: sidebar and touch |

"Ten countable workflows" leaves out finding the views and dragging a task, which are not a plain number of steps. The three pinned views are Schedule, Statistics and Goals.

## Recommendation

Take concept A. It is the only one that explains the views, shows the fewest rows in a new vault among the layouts with names, and needs one step fewer than today for these workflows once someone has pinned what they use (12 instead of 13).

Its cost: rarer views take a second click until they are pinned, and switching context always takes two clicks instead of one.

## Open questions

- Do existing installs keep every view pinned and get an offer to tidy up, or do they switch to the short sidebar? The proposal assumes they keep their views.
- Is one extra click for switching context acceptable, or should contexts be pinnable as well?
- "All" can now be shown as a matrix with the header's layout button. Is the separate Matrix view still needed? Dropping it would shorten every concept by one view.
- Are the assumed users right? A few real users trying the mockups would test this better than counted steps.
- Going ahead would change the requirements in [the sidebar spec](../../../openspec/specs/sidebar/spec.md), so it should start as an OpenSpec change.
