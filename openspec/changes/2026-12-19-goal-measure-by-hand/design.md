## Context

`2026-12-19-goals-section` decided that a target counts completed linked tasks and stores no number.
The user chose that for the first version and asked for this variant as a separate, open proposal.

## Goals / Non-Goals

**Goals:** track goals whose measure is not a number of tasks, without a new concept in the file.

**Non-Goals:** a history of the value, charts, targets that go down ("Weigh 75 kg" works only as a
number to reach from below), tasks that add an amount to the value when completed.

## Decisions

### The current value in the note switches the goal to counting by hand

A goal counts by hand if and only if its note has a current-value property with a number. There is no
separate mode property: the file shows what the card shows.

- supersedes:: the decision "The target counts completed tasks" of `2026-12-19-goals-section` (for
  goals with a current value only)
- motivated_by:: [[decisions#Plain Markdown as the only data store]]

Rejected: a `count: manual` property next to the value, which could disagree with it. Rejected:
counting by hand only, which the user ruled out for the first version.

### Buttons step by one, typing sets any number

`−` and `+` change the value by 1; clicking the number lets the user type a value, also with
decimals. Each change is one undo step, written in place like the other goal properties.

- motivated_by:: [[decisions#Undo by file snapshots]]
- motivated_by:: [[decisions#List appearance in the frontmatter]]

### Switching the count keeps the number in step

Choosing "By hand" for a goal that counted tasks writes the current number of completed work items as
the starting value; choosing "Completed tasks" removes the property.

## Constraints

- [[constraints#Vault files change outside the plugin]]: the value can be edited in the note or by
  another tool; the card follows the file.

## Risks / Trade-offs

- Two ways to count make the card harder to explain. → The dialog names the choice in plain words,
  and the default stays "Completed tasks".
- Every `+` writes the goal note, which shows up in sync and version history. Accepted: it is a user
  action.

## Open Questions

- Whether a step other than 1 is needed (e.g. 5 km per click), as a property or by typing only.
- Whether completing a linked task should offer to add to the value.
