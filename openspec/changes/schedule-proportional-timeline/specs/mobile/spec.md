## MODIFIED Requirements

### Requirement: Touch gestures

On touch devices, swiping the sidebar drawer to the left SHALL close it and swiping the detail drawer
to the right SHALL close it (horizontal movement over 65 pixels and clearly larger than vertical);
long-pressing a task or a memo SHALL open its menu; dragging tasks, lists, kanban columns, contexts and memos
SHALL be disabled (their menus, and the "Move to category" selector of the open memo, move them instead). The only
exception SHALL be the handles of a selected block in the blocks layout of "Schedule" (see planning-boards "Blocks on
touch devices").

#### Scenario: Vertical scroll is not a swipe
- **WHEN** the user scrolls the detail drawer vertically
- **THEN** the drawer stays open

#### Scenario: Swipe the sidebar drawer left
- **GIVEN** the sidebar drawer is open on a touch device
- **WHEN** the user swipes 100 pixels to the left with little vertical movement
- **THEN** the drawer closes

#### Scenario: Swipe the detail drawer right
- **GIVEN** the detail drawer is open on a touch device
- **WHEN** the user swipes 100 pixels to the right with little vertical movement
- **THEN** the drawer closes

#### Scenario: Short swipe
- **WHEN** the user swipes the detail drawer 40 pixels to the right
- **THEN** the drawer stays open

#### Scenario: Long-press a task
- **WHEN** the user long-presses a task on a touch device
- **THEN** the task's menu opens

#### Scenario: No dragging on touch
- **GIVEN** a touch device
- **WHEN** the user presses and moves a task row
- **THEN** the task is not dragged to another list, day or quadrant

#### Scenario: No dragging of sidebar entries on touch
- **GIVEN** a touch device, the lists and contexts in their manual order
- **THEN** the lists and contexts of the sidebar, the kanban column headers and the memos cannot be dragged

#### Scenario: Handles of a selected block
- **GIVEN** a touch device and a selected block in the blocks layout of "Schedule"
- **WHEN** the user drags its resize handle
- **THEN** the block's length changes
