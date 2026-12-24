## Context

The add-on was tried out in Thunderbird 153.9 ESR and 162.0 on Linux. The plugin's server for other
apps, the pairing and the queue belong to a client package shared with the browser extension, which
is designed in a change of its own.

## Goals / Non-Goals

**Goals:**

- One action that turns a mail into a task, with a way back to the mail.
- Today's tasks one click away, next to the open mail.
- No experiment API, so that updates of Thunderbird don't break the add-on.

**Non-Goals:**

- A form for new tasks in the add-on. It would call the same `create` with more fields.
- Showing which mails already have a task.

## Decisions

Recorded in `lat.md/thunderbird.md`:

1. [[thunderbird#Tasks in a toolbar popup]] rather than in a space or tab.
2. [[thunderbird#One action for new tasks]] rather than one for the selection and one for the mail.
3. [[thunderbird#First selected line is the title]].
4. [[thunderbird#Client interface owned by the add-on]].
5. [[thunderbird#Smallest set of permissions]].

## Constraints

- [[thunderbird#Background page ends when idle]]
- [[thunderbird#Links to mails]]

## Risks

- A `mid:` link opens the mail only where Thunderbird is the system's handler for `mid:` and has the
  mail in its index. A mail that arrived moments ago, or a new profile, can miss.
- Obsidian asks once before it opens a `mid:` link; the user can allow it for good.

## Open Questions

- Is the add-on published on addons.thunderbird.net, attached to the GitHub releases, or both?
