## MODIFIED Requirements

### Requirement: Phone layout

In windows up to 760 pixels wide the view SHALL use a single-row header with a menu button, a search
button and a `⋯` button; the sidebar SHALL become a drawer opened by the menu button, with a backdrop
that closes it. Choosing a section, list or tag in the drawer SHALL close it.

In wider windows the header SHALL switch to this phone header on its own, as the last step of
main-view "Header stays on one line", judged at the width it has beside the sidebar. The sidebar
SHALL become the drawer only when, in addition, the view is at most 760 pixels wide; otherwise it
stays beside the board and the phone header shows no menu button. Both SHALL return to the desktop
layout together once the header fits beside the sidebar again. The rest of the view's phone
styles (boards, task groups and the detail drawer) SHALL apply whenever the view is at most 760
pixels wide, in a window of any width, so a Quiet Tasks view placed in a sidebar or a narrow pane looks as
it does on a phone. Dialogs SHALL keep following the window width; task rows follow their own width
(see task-rows).

#### Scenario: Open a list on a phone
- **WHEN** the user taps the menu button and then a list
- **THEN** the drawer closes and the list is shown

#### Scenario: Phone header
- **GIVEN** the view is 400 pixels wide
- **THEN** the header is a single row with a menu button, the section title, a search button and a `⋯` button, and the sidebar is hidden

#### Scenario: Search button
- **GIVEN** the view is 400 pixels wide
- **WHEN** the user taps the search button
- **THEN** the search box is shown

#### Scenario: Backdrop closes the drawer
- **GIVEN** the sidebar drawer is open on a phone
- **WHEN** the user taps the backdrop
- **THEN** the drawer closes and the section is unchanged

#### Scenario: Choose a section or tag in the drawer
- **GIVEN** the sidebar drawer is open on a phone
- **WHEN** the user taps "Matrix" or the tag `#work`
- **THEN** the drawer closes and the matrix or the tag filter is shown

#### Scenario: Desktop layout above 760 pixels
- **GIVEN** the view is 1000 pixels wide
- **THEN** the sidebar is shown beside the board and the header shows its desktop controls

#### Scenario: Narrow view in a wide window
- **GIVEN** the window is 1400 pixels wide and the view 700 pixels wide, too narrow for the header of "My day" beside the sidebar
- **THEN** the header is the phone header with the menu button, and the sidebar is a drawer

#### Scenario: Phone header beside the sidebar
- **GIVEN** the window is 1400 pixels wide and the view 900 pixels wide, too narrow for the fully collapsed header of "My day" beside the sidebar
- **THEN** the header is the phone header without the menu button, and the sidebar stays beside the board

#### Scenario: Sidebar beside a header that fits
- **GIVEN** the window is 1400 pixels wide and the view 700 pixels wide
- **WHEN** "Statistics", whose header fits beside the sidebar, is shown
- **THEN** the header keeps its desktop layout and the sidebar stays beside the board

#### Scenario: No switching back and forth
- **GIVEN** the sidebar is a drawer in a view 700 pixels wide
- **WHEN** the header would fit in the full width of the view, but not beside the sidebar
- **THEN** the header stays the phone header and the sidebar stays a drawer

#### Scenario: Boards in a narrow view
- **GIVEN** the window is 1400 pixels wide and the Quiet Tasks view was dragged into the right sidebar, 320 pixels wide
- **WHEN** "My day" is shown
- **THEN** the header is the phone header, the sidebar is a drawer and the day cards are laid out as on a phone 320 pixels wide

#### Scenario: Detail drawer in a narrow view
- **GIVEN** the window is 1400 pixels wide and the Quiet Tasks view is 320 pixels wide
- **WHEN** the user clicks a task
- **THEN** the detail drawer covers the whole view, with a "‹ Back" button at the top, and nothing outside the view

#### Scenario: Dialogs follow the window
- **GIVEN** the window is 1400 pixels wide and the Quiet Tasks view is 320 pixels wide
- **WHEN** the user opens "New task"
- **THEN** the dialog has its desktop layout
