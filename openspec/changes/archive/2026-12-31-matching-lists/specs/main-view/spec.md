## ADDED Requirements

### Requirement: Matching lists

During a search on a task board, the view SHALL show the lists the search finds below "Matches in other views", or in its
place if there are none, in the same compact, grayed out style under the header "Matching lists" with their count.
Words, phrases and regular expressions SHALL be looked for in the list's name, folder included; `list:`, `file:` and
`path:` SHALL find the lists whose tasks they match, and `OR`, `-` and parentheses SHALL combine them. Every other
operator SHALL be ignored. A search without a term that asks for a list, such as `status:open` or `-work`, SHALL list
no lists.

Every matching list SHALL be shown, whatever the board, the chosen context, the filters and "Hide completed", in the
order of "My lists", with the list's icon and the number of its open tasks if there are any. All of up to 10 lists SHALL
be shown, otherwise the first 5 followed by the number of further lists, which works as in "Matches in other views".

Clicking a list SHALL open it and remove the search and the tag, list, goal and quick filters. Right-clicking a list, or
long-pressing it on a touch device, SHALL open the menu it has in the sidebar. Clicking the header "Matching lists" SHALL
open the search box of "My lists" in the sidebar with the text of the search and the focus in it, expanding a collapsed
"My lists" and showing a hidden sidebar (on phones, its drawer). The section SHALL be a region named "Matching lists"
for screen readers, without a tooltip that repeats that name.

#### Scenario: Lists by name
- **GIVEN** the lists `Work`, `Work/Projects` and `Home`, and the task `Fix network` in `Home`
- **WHEN** the user types `work` in "My day"
- **THEN** "Matching lists (2)" shows `Work` and `Work/Projects`, below "Matches in other views"

#### Scenario: No matching list
- **GIVEN** the list `Home` holds the task `Send invoice`
- **WHEN** the user types `invoice`
- **THEN** "Matching lists" is not shown

#### Scenario: Other operators are ignored
- **GIVEN** the lists `Work` and `Home`
- **WHEN** the user searches for `work status:open`
- **THEN** "Matching lists" shows `Work`
- **WHEN** the user searches for `status:open`, then for `-work`
- **THEN** "Matching lists" is not shown

#### Scenario: List operators
- **GIVEN** the lists `Work` and `Work/Projects`
- **WHEN** the user searches for `list:Work`
- **THEN** "Matching lists" shows only `Work`

#### Scenario: List on the board
- **GIVEN** the list `Work` is open
- **WHEN** the user types `work`
- **THEN** "Matching lists" shows `Work`

#### Scenario: Many matching lists
- **GIVEN** 12 lists have `Project` in their names
- **WHEN** the user types `project`
- **THEN** "Matching lists (12)" shows the first 5 of them, followed by "and 7 more"

#### Scenario: Open a matching list
- **GIVEN** the search `work` and the tag filter `#billing` in "My day"
- **WHEN** the user clicks `Work` under "Matching lists"
- **THEN** the list `Work` is open with all of its open tasks, without the search and the tag filter

#### Scenario: Menu of a matching list
- **GIVEN** `Work` is shown under "Matching lists"
- **WHEN** the user right-clicks it
- **THEN** the menu of the list opens, with "Edit list"

#### Scenario: Search the sidebar for lists
- **GIVEN** the search `work status:open`, and "My lists" is collapsed in the hidden sidebar
- **WHEN** the user clicks the header "Matching lists"
- **THEN** the sidebar is shown with "My lists" expanded, its search box holds `work status:open` and has the focus, and only the matching lists are shown below it
