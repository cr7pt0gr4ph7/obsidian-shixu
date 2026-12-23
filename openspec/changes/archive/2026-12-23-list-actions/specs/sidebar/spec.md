## ADDED Requirements

### Requirement: Sidebar by keyboard

Every visible entry of the sidebar SHALL take the keyboard focus: the sections, the headings of the
collapsible groups, contexts and "Unassigned", lists, folders, tags and tag groups. Tab SHALL reach
them in the order shown, each followed by its buttons. While the focus is in the sidebar and not in a
search box, `↓` and `↑` SHALL move it to the next and previous entry and stop at the last and first one,
instead of selecting tasks. Enter SHALL do what a click on the entry does; Space SHALL expand or
collapse an entry that can be, and otherwise do the same as Enter. The focused entry SHALL be marked
(see main-view "Visible keyboard focus") and show its pin and `⋯` buttons. Entries that open something
SHALL be announced as links and say which one is current, entries that only expand as buttons, and
those that expand SHALL say whether they are expanded. A click on an entry SHALL leave the focus on the
view, so that the view's shortcuts keep acting on its tasks. The entries of the closed drawer SHALL NOT
take the focus.

#### Scenario: Move and open with the keys
- **GIVEN** the focus is on the section "All" in the sidebar
- **WHEN** the user presses `↓` until the list `Work` has the focus, and then Enter
- **THEN** the list `Work` is shown, no task was selected, and `Work` still has the focus

#### Scenario: Ends of the sidebar
- **GIVEN** the last entry of the sidebar has the focus
- **WHEN** the user presses `↓`
- **THEN** it keeps the focus and no task is selected

#### Scenario: Tag with tags below it
- **GIVEN** the tag tree shows the collapsed tag `work` with `work/meetings` below it
- **WHEN** the user focuses `work` and presses Space
- **THEN** it is expanded and no tag filter is set
- **WHEN** the user presses Enter
- **THEN** the board is filtered by `#work`, and `work` stays expanded

#### Scenario: Folder and heading
- **GIVEN** the list tree shows the folder `Work`
- **WHEN** the user focuses it and presses Enter, and then Space
- **THEN** the folder is collapsed and then expanded again
- **WHEN** the user moves on to the heading "Tags" and presses Space
- **THEN** the tags are hidden

#### Scenario: Context
- **WHEN** the user focuses the context `Work` and presses Space
- **THEN** the context is chosen

#### Scenario: Buttons of an entry
- **GIVEN** the focus is on the `⋯` button of the list `Work`
- **WHEN** the user presses Enter
- **THEN** the list menu opens and the list is not shown

#### Scenario: Click keeps the shortcuts
- **GIVEN** the user clicked the list `Work` in the sidebar
- **WHEN** the user presses `↓`
- **THEN** the first task of `Work` is selected

#### Scenario: Closed drawer
- **GIVEN** a phone with the sidebar's drawer closed
- **WHEN** the user moves through the view with Tab
- **THEN** no entry of the sidebar takes the focus

## MODIFIED Requirements

### Requirement: My lists

"My lists" SHALL show every list with its icon in its color, its name, the number of open top-level
tasks, a pin button and a `⋯` menu button (both shown on hover; a pinned entry always shows its pin).
Clicking a list SHALL show it; clicking its icon SHALL open "List details"; right-click or `⋯`
SHALL open the list menu. In the manual order (see "List and tag sort order") lists SHALL be
draggable to reorder them (not on touch devices, see mobile "Touch gestures"), and tasks dropped on a list SHALL move to it. The group header SHALL
have buttons for search, tree display, the sort order and "New list".

#### Scenario: Open a list
- **WHEN** the user clicks the list `Home`
- **THEN** the board shows the tasks of `Home` and the entry is marked active

#### Scenario: List entry
- **GIVEN** the red list `Work` with 3 open top-level tasks
- **THEN** its entry shows its icon in red, the name `Work` and 3
- **WHEN** the user hovers over the entry
- **THEN** a pin button and a `⋯` button are shown

#### Scenario: Pinned entry shows its pin
- **GIVEN** the list `Work` is pinned
- **THEN** its entry shows the pin also without hovering

#### Scenario: Icon opens List details
- **WHEN** the user clicks the icon of `Work` in "My lists"
- **THEN** "List details" opens for `Work`

#### Scenario: List menu
- **WHEN** the user right-clicks `Work` or clicks its `⋯` button
- **THEN** the list menu of `Work` opens

#### Scenario: Reorder lists
- **GIVEN** the lists `Inbox`, `Work` and `Home`, in the manual order
- **WHEN** the user drags `Home` onto `Inbox`
- **THEN** the order becomes `Home`, `Inbox`, `Work`, also in "All"

#### Scenario: Drop a task on a list
- **WHEN** the user drops a task of `Inbox` on `Home` in the sidebar
- **THEN** the task is moved to `Home`

#### Scenario: Group header buttons
- **THEN** the heading of "My lists" has a search button, a tree display button, a sort button and a "New list" button
