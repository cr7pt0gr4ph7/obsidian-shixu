## MODIFIED Requirements

### Requirement: Search

The plugin SHALL read the text of the header's search box as a query (see search-query) and filter
the tasks of the current board to those that match it, or that have a subtask matching it. A single
word SHALL match the tasks whose title, note, `#tags` or list name contains it (case-insensitive);
several words SHALL all match. All task boards SHALL look at the same places. The query SHALL be combined with the tag and list filters, the quick
filters and the matrix filters: a task SHALL be shown only if it passes all of them, and neither
SHALL change the other. A search for text SHALL cover the full history, including completed tasks
(see "Hide completed tasks"). The `×` button SHALL clear it, and `/`
or Ctrl/Cmd+F SHALL focus the search box. On boards without their own filter bar a removable pill SHALL show the
active query as it was typed.

#### Scenario: Search finds a completed task
- **WHEN** the user types `invoice` in "All"
- **THEN** open and completed tasks mentioning "invoice" are listed, with the completed group expanded

#### Scenario: Search fields
- **GIVEN** a task `Call bank` with the note `ask about invoice`, a task `Pay` tagged `#invoices`, a task `Review` in the list `Invoices` and a task `Taxes` with the subtask `Send invoice`
- **WHEN** the user types `INVOICE` in "All"
- **THEN** all four tasks are shown

#### Scenario: List name on every board
- **GIVEN** today is 2026-12-05 and the list `Work` holds the open task `Report 📅 2026-12-05`
- **WHEN** the user types `work` in "All", "My day", "My week", "My month", "Matrix" or "Schedule"
- **THEN** `Report` is shown

#### Scenario: Clear the search
- **GIVEN** the search box holds `invoice`
- **WHEN** the user clicks `×`
- **THEN** the search is cleared and all tasks are shown again

#### Scenario: Focus with slash
- **GIVEN** the view has focus and no text field is focused
- **WHEN** the user presses `/`
- **THEN** the search box gets focus

#### Scenario: Query pill
- **GIVEN** "My day" is shown
- **WHEN** the user searches for `invoice`
- **THEN** a pill with the query is shown, and clicking it clears the search

#### Scenario: Several words
- **GIVEN** a task `Invoice for March` with the note `pay by Friday` and a task `Pay rent`
- **WHEN** the user types `pay invoice` in "All"
- **THEN** only `Invoice for March` is shown

#### Scenario: Query with operators
- **GIVEN** the open tasks `Send invoice #billing` and `Check invoice` and the completed task `Pay invoice`
- **WHEN** the user types `invoice -tag:#billing status:open` in "All"
- **THEN** only `Check invoice` is shown

#### Scenario: Query and tag filter together
- **GIVEN** "My day" is filtered to the tag `#x` and shows `a #x`, `b #x` and `a2`
- **WHEN** the user types `title:a`
- **THEN** only `a #x` is shown, the pill `#x ×` stays, and the search box holds `title:a`

#### Scenario: Pill shows the typed text
- **GIVEN** "My day" is shown
- **WHEN** the user searches for `is:done  invoice`
- **THEN** the query pill shows `is:done  invoice`, and clicking it clears the search

### Requirement: Hide completed tasks

"Hide completed" SHALL hide completed and failed tasks. It SHALL be remembered separately for two
groups of sections: task boards ("All", lists, "Matrix", "Schedule", "Unscheduled", "Recurring",
"Waiting for", which lists open tasks only; on by default) and planning boards ("My day", "My week"; on by default). While the search
query looks for text or asks for closed tasks, the list boards, "Unscheduled" and "Matrix" SHALL show
completed and failed tasks regardless. A query looks for text when it contains a word, a phrase or a
regular expression other than as the value of `list:`, `file:`, `path:`, `context:` or `repeat:`; it asks for
closed tasks when it contains `status:` (or `is:`) with `done`, `failed` or `closed`, `task-done:`
or `completed:`. Any other query, a tag filter or a quick filter SHALL NOT have this effect.

#### Scenario: Separate per group
- **WHEN** the user turns "Hide completed" off in "All"
- **THEN** "My day" still hides completed tasks

#### Scenario: Search shows completed tasks
- **GIVEN** "Hide completed" is on in "All"
- **WHEN** the user searches for `invoice`
- **THEN** completed and failed tasks mentioning "invoice" are shown
- **WHEN** the user clears the search and picks the tag `#billing` instead
- **THEN** only open tasks with that tag are shown

#### Scenario: Failed tasks are hidden too
- **GIVEN** "Hide completed" is on in "All"
- **THEN** neither completed tasks nor failed tasks such as `- [-] Call back` are shown

#### Scenario: On by default
- **GIVEN** a new installation
- **THEN** "Hide completed" is on in the task boards and in "My day" and "My week"

#### Scenario: Shared within a group
- **WHEN** the user turns "Hide completed" off in "My day"
- **THEN** "My week" shows completed tasks too, and "All" still hides them

#### Scenario: Search in Matrix and Unscheduled
- **GIVEN** "Hide completed" is on
- **WHEN** the user searches for `invoice` in "Matrix" or "Unscheduled"
- **THEN** completed and failed tasks mentioning "invoice" are shown

#### Scenario: Quick filter does not show completed tasks
- **GIVEN** "Hide completed" is on in "All"
- **WHEN** the user picks the quick filter "Important"
- **THEN** only open important tasks are shown

#### Scenario: Operators alone follow the toggle
- **GIVEN** "Hide completed" is on in "All", with the open task `a` and the completed task `b`, both important
- **WHEN** the user searches for `is:important`
- **THEN** only `a` is shown

#### Scenario: Asking for closed tasks
- **GIVEN** "Hide completed" is on in "All", with the open task `a` and the completed task `b`
- **WHEN** the user searches for `is:done`
- **THEN** `b` is shown

#### Scenario: Asking for open tasks does not show closed ones
- **GIVEN** "Hide completed" is on in "All", with the completed task `b` and its open subtask `c`
- **WHEN** the user searches for `status:open list:Work`
- **THEN** `b` is not shown

### Requirement: Matches in other views

During a search, the view SHALL list the top-level tasks of all lists that match the search query (or
have a subtask matching it) but that the current task board doesn't show, after the board's cards (at the end of the stream of cards
on boards that have one, otherwise below the board), in a compact, grayed out style under the header
"Matches in other views" with their count. The list SHALL ignore the board, the tag filter, the quick
filters and "Hide completed", show open tasks first, show each task's list and date, and list all of
up to 10 matches, otherwise the first 5 followed by the number of further matches. Clicking a task
SHALL open it in the detail drawer. Right-clicking a task, or long-pressing it on a touch device, SHALL open
its task menu (see "Task menu"), without "Move to shelf" and "Move out of shelf". Clicking the number of further matches SHALL
list 5 more of them while at least 10 are left, otherwise all of them; switching the board or changing the search SHALL list the
first matches again. Clicking the header "Matches in other views" SHALL switch to "All" with the search kept and the tag filter
and quick filters cleared. The list SHALL NOT be shown when the board shows every match, or on the notes and statistics boards.

#### Scenario: Board without matches
- **GIVEN** the list `Work` holds the undated open task `Send invoice` and the completed task `Pay invoice`
- **WHEN** the user types `invoice` in "My day"
- **THEN** "Matches in other views (2)" lists `Send invoice`, then `Pay invoice` struck through, after the day cards

#### Scenario: Board with some matches
- **GIVEN** the task `Send invoice` is due today and the task `Check invoice` has no date
- **WHEN** the user types `invoice` in "My day"
- **THEN** today's card shows `Send invoice`, and "Matches in other views (1)" lists only `Check invoice`

#### Scenario: Board with every match
- **GIVEN** "All" is shown and the task `Send invoice` exists
- **WHEN** the user types `invoice`
- **THEN** no other matches are listed

#### Scenario: Many other matches
- **GIVEN** 12 tasks mention `invoice` and "My day" shows none of them
- **WHEN** the user types `invoice`
- **THEN** "Matches in other views (12)" lists the first 5 of them, followed by "and 7 more"

#### Scenario: Show more matches
- **GIVEN** 25 tasks mention `invoice`, "My day" shows none of them and the search `invoice` lists the first 5 followed by "and 20 more"
- **WHEN** the user clicks "and 20 more"
- **THEN** the first 10 matches are listed, followed by "and 15 more"
- **WHEN** the user clicks "and 15 more", then "and 10 more"
- **THEN** the first 20 matches are listed, followed by "and 5 more"
- **WHEN** the user clicks "and 5 more"
- **THEN** all 25 matches are listed, without a number of further matches

#### Scenario: Show all matches
- **GIVEN** "My day" is shown with the search `invoice`, the tag filter `#billing` and "Matches in other views" below the board
- **WHEN** the user clicks the header "Matches in other views"
- **THEN** "All" is shown with the search `invoice`, without the tag filter, and lists every match

#### Scenario: Open a match
- **GIVEN** `Send invoice` is listed under "Matches in other views"
- **WHEN** the user clicks it
- **THEN** the task opens in the detail drawer

#### Scenario: Menu of a match
- **GIVEN** `Send invoice` is listed under "Matches in other views" in "My day"
- **WHEN** the user right-clicks it
- **THEN** the task menu opens, without "Move to shelf"

#### Scenario: Query with operators
- **GIVEN** today is Wednesday, 2026-12-16, "My day" is shown, and the list `Work` holds the important task `Plan` dated Sunday, 2026-12-20, and the task `Call` without a date
- **WHEN** the user types `is:important date:this-week`
- **THEN** "Matches in other views (1)" lists `Plan`

#### Scenario: Query with a problem
- **GIVEN** "My day" is shown with the search `invoice` and "Matches in other views (2)"
- **WHEN** the user goes on typing to `invoice date:tomorow`
- **THEN** the same two matches stay listed

### Requirement: Escape key

Escape SHALL, in this order of precedence: close the operator list of the search box, leave a focused
text field, leave the zoomed matrix quadrant, cancel a pending cut (see task-clipboard "Cutting tasks"),
close the detail drawer (saving pending edits), leave batch mode, or clear the search and tag filter.
In "Goals", "Memos", "Recently deleted" and "Activity" the search it clears SHALL be the section's own. While a
menu is open, Escape SHALL close the menu and do nothing else. While the view is the active tab,
Escape SHALL NOT make Obsidian switch to another tab.

#### Scenario: Escape closes the drawer
- **GIVEN** a task is open in the detail drawer and no field has focus
- **WHEN** the user presses Escape
- **THEN** pending edits are saved, the drawer closes and the Quiet Tasks tab stays active

#### Scenario: Escape in a field
- **GIVEN** the search box has focus
- **WHEN** the user presses Escape
- **THEN** the search box loses focus and nothing else changes

#### Scenario: Escape leaves the zoomed quadrant first
- **GIVEN** quadrant Ⅱ is zoomed, batch mode is on and a search is entered
- **WHEN** the user presses Escape
- **THEN** all four quadrants are shown, and batch mode and the search are unchanged

#### Scenario: Escape leaves batch mode
- **GIVEN** no field has focus, batch mode is on with two tasks selected and a search is entered
- **WHEN** the user presses Escape
- **THEN** batch mode ends, the selection is cleared and the search is unchanged

#### Scenario: Escape closes the drawer before leaving batch mode
- **GIVEN** batch mode is on with two tasks selected and "Edit details" opened one of them in the detail drawer
- **WHEN** the user presses Escape
- **THEN** the drawer closes and batch mode and the selection stay; a second Escape leaves batch mode

#### Scenario: Escape clears the filters
- **GIVEN** no field has focus, the drawer is closed, the search holds `invoice` and the tag `#billing` is active
- **WHEN** the user presses Escape
- **THEN** the search and the tag filter are cleared

#### Scenario: Escape cancels a cut first
- **GIVEN** no field has focus, the user cut the task a, and another task is open in the detail drawer
- **WHEN** the user presses Escape
- **THEN** the row of a is no longer dimmed, a stays in its list and the drawer stays open
- **WHEN** the user presses Escape again
- **THEN** the drawer closes

#### Scenario: Escape closes a menu only
- **GIVEN** batch mode is on with two tasks selected, a search is entered and the menu of a task is open
- **WHEN** the user presses Escape
- **THEN** the menu closes, and batch mode, the selection and the search are unchanged
- **WHEN** the user presses Escape again
- **THEN** batch mode ends

#### Scenario: Escape clears the search of a section
- **GIVEN** no field has focus and "Goals", "Memos", "Recently deleted" or "Activity" is shown with a search entered
- **WHEN** the user presses Escape
- **THEN** that search is cleared

#### Scenario: Escape closes the operator list first
- **GIVEN** the search box is empty and focused, and its operator list is shown
- **WHEN** the user presses Escape
- **THEN** the operator list closes and the search box keeps the focus
- **WHEN** the user presses Escape again
- **THEN** the search box loses focus

## ADDED Requirements

### Requirement: Search problems

While the query in the search box has a term that cannot be read, the plugin SHALL mark the box and
show the first problem in a line below it, as a sentence in the interface language that quotes the
term. The task boards and "Matches in other views" SHALL be filtered by the rest of the query (see
search-query "Matching a query with problems"). A missing value at the end of the text, with the
cursor behind it (`tag:`), SHALL NOT be shown as a problem. The line SHALL disappear as soon as the
query has no problem. On phones the line SHALL be shown below the header row.

#### Scenario: Unknown date
- **GIVEN** the interface is English and "All" shows the results of `invoice`
- **WHEN** the user goes on typing to `invoice date:tomorow`
- **THEN** the box is marked, the line below it reads "Unknown date: date:tomorow", and the board still shows the results of `invoice`

#### Scenario: Problem in the middle
- **GIVEN** "All" shows the open task `Send invoice` and the completed task `Pay invoice`, and "Hide completed" is off
- **WHEN** the user types `invoice status:maybe is:done`
- **THEN** only `Pay invoice` is shown, and the line names `status:maybe`

#### Scenario: Problem fixed
- **GIVEN** the search box holds `invoice date:tomorow` and shows a problem
- **WHEN** the user corrects it to `invoice date:tomorrow`
- **THEN** the mark and the line disappear and the board shows the results of the new query

#### Scenario: Only a problem
- **GIVEN** the search box is empty
- **WHEN** the user pastes `block:x`
- **THEN** the line reads "Not supported in Quiet Tasks: block:x", the board shows all its tasks and no other matches are listed

#### Scenario: Still typing a value
- **WHEN** the user has typed `invoice tag:` and the cursor is behind the colon
- **THEN** no problem is shown and the board shows the results of `invoice`

#### Scenario: Still typing a second term
- **WHEN** the user has typed `invoice OR `
- **THEN** no problem is shown and the board shows the results of `invoice`

#### Scenario: Open quote
- **WHEN** the user has typed `"pay inv`
- **THEN** no problem is shown and the board shows the tasks containing "pay inv"

#### Scenario: Chinese interface
- **GIVEN** the interface is Chinese
- **WHEN** the user types `date:tomorow`
- **THEN** the problem line is shown in Chinese and quotes `date:tomorow` unchanged

### Requirement: Search operator list

While the search box of a task board is focused and empty, the plugin SHALL show a list of the
query operators below it, each with its English name and a short description in the interface
language, ending in a "Syntax help" entry. Choosing an operator, with a click, a tap or with the
arrow keys and Enter, SHALL write its name and colon into the box and keep the focus there.
"Syntax help" SHALL open the search syntax documentation. The list SHALL close when the box holds
text, loses focus, or on Escape. It SHALL NOT be shown in "Memos". While an input method editor is
composing, Enter and the arrow keys SHALL be left to it. Tab in the box SHALL go to the control after the
box, not into the list.

#### Scenario: List of operators
- **GIVEN** the interface is English and "All" is shown
- **WHEN** the user presses `/`
- **THEN** a list below the search box shows `tag:`, `list:`, `status:`, `is:`, `has:`, `date:` and the other operators with a description each, followed by "Syntax help"

#### Scenario: Choose an operator
- **GIVEN** the operator list is shown
- **WHEN** the user clicks `tag:`
- **THEN** the search box holds `tag:`, has the focus with the cursor at the end, and the list is closed

#### Scenario: Choose with the keyboard
- **GIVEN** the operator list is shown
- **WHEN** the user presses the down arrow until `date:` is highlighted and then Enter
- **THEN** the search box holds `date:`

#### Scenario: Typing closes the list
- **GIVEN** the operator list is shown
- **WHEN** the user types `i`
- **THEN** the list closes and the board is filtered to `i`

#### Scenario: On a phone
- **GIVEN** the view is 400 pixels wide
- **WHEN** the user taps the search button
- **THEN** the search box and the operator list are shown, and tapping `is:` writes `is:` into the box

#### Scenario: Not in Memos
- **GIVEN** "Memos" is shown
- **WHEN** the user focuses the empty search box
- **THEN** no operator list is shown

### Requirement: Filter as a search text

The view SHALL offer, as an internal function, one search text for its whole filter: the chosen
contexts, the tag, list and goal filters, the quick filter or the matrix filters of the shown board,
and the text of the search box. The text SHALL find the same tasks as the filter does. The section,
"Hide completed" and filters on lists that do not exist SHALL be left out. The order of the filters
SHALL be kept as far as the text allows. Without another filter, the search SHALL be returned as typed.

#### Scenario: Pills and contexts
- **GIVEN** the contexts `Work` and `Home` are chosen and the filters `House`, `#x`, `Side projects` and `-Office` are active
- **THEN** the text is `(context:Work OR context:Home) (list:House OR list:"Side projects") tag:#x -list:Office`; the filter `-#x` alone is `is:(-tag:#x)`

#### Scenario: Filter together with text
- **GIVEN** the task `Trip #x` with the subtask `pack`, the filter `#x` and the search `bank OR pack`
- **THEN** the text is `is:(has:(tag:#x)) (bank OR pack)`, and finds `Trip` as the filter does

#### Scenario: Only a search text
- **GIVEN** no filter is active and the search box holds `bank  "or" date:tomorow`
- **THEN** the text is the same, character for character

#### Scenario: Filters of the board
- **GIVEN** the quick filter "Waiting" is chosen in "All" and "This week" in "Matrix"
- **THEN** the text has the quick filter in "All", "This week" in "Matrix" and neither in "My day"

### Requirement: Filter from a search text

The view SHALL offer, as an internal function, to make a search text its whole filter. A term that
means exactly what a chosen context or a tag, list or goal filter means SHALL become that control;
every other term SHALL stay in the search box. The text SHALL replace the search, the tag, list and
goal filters, the filters of the shown board and the saved choice of contexts. The shown section
SHALL stay.

#### Scenario: Terms that are controls
- **WHEN** the text `list:(house OR "side projects") tag:X` is read
- **THEN** the filters are `House`, `Side projects` and `#x`, in the spelling of the lists and tags, and the search is empty

#### Scenario: Terms that stay in the search
- **WHEN** a text such as `-tag:#x`, `tag:#x call`, `tag:#x OR tag:#y` or `list:Gone` (no such list) is read
- **THEN** there is no filter, and the search is the text as given

#### Scenario: Applying replaces the whole filter
- **GIVEN** the context `Home`, the filter `#x`, the quick filter "Today" and the search `bank`
- **WHEN** the text `context:Work list:Office is:(is:overdue)` is applied
- **THEN** the context `Work` is chosen and saved, the filter `Office` is active, the search is `is:(is:overdue)` and the quick filter is "All"

#### Scenario: Round trip
- **GIVEN** any combination of contexts, filters, a quick filter and a search
- **WHEN** its text is applied
- **THEN** the same tasks are shown as before
