## Context

A row, the card around it and the board all listen to the same drag, and only the innermost one may act and be marked. The hint over
a row has to name what will happen, which until now nobody but the card's own code knew.

## Decisions

### The card states its effect

A card registers what a drop on it does (its hint, and whether it refuses) under its element. The hint over a row looks up the closest
card with an effect, and the drop bubbles to that card, so hint and effect can't disagree. Rejected: a table of effects per board
in the row, which has to be kept in step with every board.

### The notice looks at the board, not at the action

One check after a change compares the tasks the board showed before and shows now, and asks the filters why one is missing.
Rejected: a check in every action that can hide a task; there are dozens, and a new one would be forgotten.

### No notice when the new day or list hides the task

The filter is asked a second time with the former dates and list. If it would have let the task pass, the move itself took the task out
of view, which the user wanted.

### Later days for completed tasks

Refused with a notice. Reopening the task or writing a completion date in the future would both be guesses.
