## MODIFIED Requirements

### Requirement: Matches in other views

During a search, the view SHALL list the top-level tasks of all lists that match the search text but
that the current task board doesn't show, after the board's cards (at the end of the stream of cards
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

#### Scenario: Completed match hidden on the board
- **GIVEN** "Hide completed" is on and the task `Pay invoice` was completed today
- **WHEN** the user types `invoice` in "My day" while the list below the progress bar is closed
- **THEN** "Matches in other views (1)" lists `Pay invoice`

#### Scenario: Board with some matches
- **GIVEN** the task `Send invoice` is planned for today and the task `Check invoice` has no date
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
