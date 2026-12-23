## ADDED Requirements

### Requirement: Reordering favorites

On devices with a fine pointer, the entries of "My favorites" SHALL be draggable onto each other to change the order
of the favorites, which is saved: a list among the pinned lists, a tag among the pinned tags. A line SHALL show the
place: above the entry under the pointer when the favorite moves up, below it when it moves down. Lists stay above tags,
so an entry of the other kind SHALL refuse the drop. The drag SHALL NOT change the order of "My lists", and "My lists" and
the board SHALL NOT take a dragged favorite.

#### Scenario: Drag a favorite
- **GIVEN** "My favorites" with the lists C, A, B and the tags y, x, and "My lists" with A, B, C
- **WHEN** the user drags C onto A, B onto A, and x onto y in "My favorites"
- **THEN** a line is shown below A for the first drop, "My favorites" shows B, A, C, x, y, and "My lists" still shows A, B, C

#### Scenario: Lists and tags stay apart
- **WHEN** the user drags the favorite list C over a favorite tag, over the list A in "My lists" or over a list section of the board
- **THEN** nothing is marked, and dropping it there changes nothing

### Requirement: Dropping tasks on tags and My day

Besides the lists (see task-lists), the sidebar SHALL take dropped tasks and batch selections on its tags, in "Tags" and in
"My favorites", and on "My day", each highlighted while a task is dragged over it. A tag SHALL be added to the
tasks, subtasks included, which stay where they are, with the notice "Added #work to 1 task"; a task that has the tag
SHALL stay unchanged. "My day" SHALL move the tasks to today as a drop on today's card does, a subtask as a top-level task,
without giving them a place in its order. Each drop SHALL be one undo step and SHALL end batch mode. The other
sections SHALL refuse a dragged task.

#### Scenario: Drop on a tag
- **GIVEN** the task `a` with the subtask `s`, and the tag `work` in use
- **WHEN** the user drops `a`, then `s`, on `work` in the sidebar
- **THEN** both have `#work`, `s` is still a subtask of `a`, and a notice "Added #work to 1 task" is shown each time

#### Scenario: Selection on a tag
- **GIVEN** batch mode with three tasks selected, one of them with `#work`
- **WHEN** the user drops them on `work`
- **THEN** all have `#work`, the notice reads "Added #work to 2 tasks", batch mode ends, and one undo removes the added tags

#### Scenario: Drop on My day
- **GIVEN** the task `a 📅 2026-12-09` with the subtask `s`, today being 2026-12-05
- **WHEN** the user drops `s`, then `a`, on "My day" in the sidebar
- **THEN** `s` is a top-level task after `a`, both are due 2026-12-05, and the notice reads "Rescheduled to Today"

## MODIFIED Requirements

### Requirement: My favorites

"My favorites" SHALL show the pinned lists that still exist, then the pinned tags that are still in
use, each in the order they were pinned or dragged to (see "Reordering favorites") and behaving like the entries in "My lists" and "Tags". With nothing pinned
it SHALL show a hint.

#### Scenario: Pinned tag no longer in use
- **GIVEN** the tag `old` is pinned
- **WHEN** no task has `#old` anymore
- **THEN** `old` is not shown in "My favorites" but stays pinned

#### Scenario: Lists before tags
- **GIVEN** the user pinned `#urgent`, then the list `Home`, then the list `Work`
- **THEN** "My favorites" shows `Home`, `Work`, then `urgent`

#### Scenario: Favorite entries behave like the originals
- **GIVEN** the list `Home` is pinned
- **WHEN** the user clicks `Home` in "My favorites"
- **THEN** the list `Home` is shown

#### Scenario: Deleted list
- **GIVEN** the list `Old` is pinned
- **WHEN** the list `Old` is deleted
- **THEN** `Old` is not shown in "My favorites"

#### Scenario: Nothing pinned
- **GIVEN** nothing is pinned
- **THEN** "My favorites" shows the hint "Nothing pinned yet (right-click a list or tag → Pin to favorites)"
