## Context

GNOME Shell loads extensions as plain JavaScript modules into its own process, so an error or a blocking
call there affects the whole desktop. Findings come from experiments in headless GNOME Shell 46.0, 50.1 and
51.0 and from the guides on gjs.guide; the lasting ones are in [[gnome#GNOME extension]].

## Goals / Non-Goals

**Goals:** see, complete and add tasks from the top bar; lose no typed task; one code base for GNOME 46 to 51.

**Non-Goals:** editing tasks, browsing other lists, showing tasks while Obsidian is not running, running on the lock screen.

## Decisions

- **One adapter between extension and connection**, see [[gnome#GNOME extension#One adapter for the connection]].
- **Logic without GNOME imports**, see [[gnome#GNOME extension#Logic without GNOME imports]].
- **Every new task goes through the queue**, see [[gnome#GNOME extension#Every new task goes through the queue]].
- **Token only after a proof**, see [[gnome#GNOME extension#The server proves itself before the token is sent]].
- **Queue and token in GSettings**, see [[gnome#GNOME extension#Queue and token in GSettings]].
- **Completed rows stay until the menu closes**, see [[gnome#GNOME extension#Completed rows stay until the menu closes]].

## Risks / Trade-offs

- A lost answer to "add" makes the extension send the task again → every new task has an id, and the server
  must not add the same id twice.
- A repeating task gets a new occurrence with the same title when it is completed → reopening first
  uses the server's undo, which removes the new occurrence, and the task's reference once that has expired.
- GNOME releases twice a year and changes its internal modules → `test/shell/run.sh` tests a new version.

- extensions.gnome.org does not accept extensions written by AI → the zip file is installed by hand.
