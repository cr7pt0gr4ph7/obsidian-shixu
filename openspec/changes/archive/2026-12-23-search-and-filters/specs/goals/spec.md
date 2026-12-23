## MODIFIED Requirements

### Requirement: Goals section

The section "Goals" SHALL show the active goals as cards, ordered by the end of their period
(earliest first, goals without an end last, then by name), followed by "Past goals" (see "Past
goals"). Its header SHALL offer "New goal". With no goal at all it SHALL show "No goals yet" and a
"New goal" button. The search SHALL narrow the cards to goals whose name contains the text.
It SHALL have a text of its own: a search entered on the task boards SHALL NOT narrow the goals, and a
search entered in "Goals" SHALL NOT filter the task boards.

#### Scenario: Order of the cards
- **GIVEN** the active goals `Read 12 books` (`period: 2027`), `Ship v2` (`period: 2027-Q1`) and `Learn piano` (no period)
- **WHEN** the user opens "Goals"
- **THEN** the cards are shown in the order `Ship v2`, `Read 12 books`, `Learn piano`

#### Scenario: No goals
- **GIVEN** the goal folder holds no note
- **WHEN** the user opens "Goals"
- **THEN** "No goals yet" and a "New goal" button are shown

#### Scenario: Search
- **GIVEN** the active goals `Ship v2` and `Read 12 books`
- **WHEN** the user searches for `ship` in "Goals"
- **THEN** only the card `Ship v2` is shown

#### Scenario: Search of its own
- **GIVEN** "All" is shown with the search `invoice`, and the goal `Ship v2` is active
- **WHEN** the user opens "Goals"
- **THEN** the search box is empty and the card `Ship v2` is shown
- **WHEN** the user searches for `ship` and opens "All" again
- **THEN** the search box holds `invoice` and "All" is filtered by it
