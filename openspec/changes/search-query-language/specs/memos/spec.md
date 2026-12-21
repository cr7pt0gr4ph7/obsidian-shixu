## MODIFIED Requirements

### Requirement: Memo list

The memo list SHALL show the memos of the selected category, newest modification first, with their
name, category and relative modification date, filtered by the header's search box (by name). The text of the box SHALL be read as a query (see
search-query) of which the words, phrases, regular expressions, `OR`, `-`, parentheses,
`match-case:` and `ignore-case:` are tested against the memo's name. Every other operator SHALL count
as matching, and while the query contains one, a note below the box SHALL say that operators do not
apply to memos. A text that cannot be read SHALL be handled as main-view "Search problems" says. With no
memo selected, the first one SHALL be opened.

#### Scenario: Search memos
- **WHEN** the user types `meet` in the memo search
- **THEN** only memos whose name contains "meet" are listed

#### Scenario: Newest first
- **GIVEN** the memos `a`, modified yesterday, and `b`, modified today
- **WHEN** "All" is selected
- **THEN** `b` is listed before `a`, each with its name, category and relative modification date

#### Scenario: Selected category
- **GIVEN** the memos `a.md` and `Ideas/b.md`
- **WHEN** the user selects "Ideas"
- **THEN** only `b` is listed

#### Scenario: First memo opened
- **GIVEN** no memo is selected
- **WHEN** "Memos" is shown
- **THEN** the first memo of the list is opened in the editor

#### Scenario: Several words and exclusion
- **GIVEN** the memos `Team meeting`, `Meeting notes` and `Team lunch`
- **WHEN** the user types `meeting -notes`
- **THEN** only `Team meeting` is listed

#### Scenario: Operators do not apply
- **GIVEN** the interface is English and the memos `Team meeting` and `Team lunch`
- **WHEN** the user types `meet is:important`
- **THEN** only `Team meeting` is listed, and a note below the box reads "Operators do not apply to memos"
