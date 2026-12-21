## ADDED Requirements

### Requirement: Goal notes are not memos

Files in the goal folder SHALL NOT be memos when the goal folder lies inside the memo folder (see
goals "Goal notes").

#### Scenario: Goal folder inside the memo folder
- **GIVEN** the memo folder is `Notes` and the goal folder is `Notes/Goals`
- **THEN** `Notes/Goals/Ship v2.md` is a goal and not a memo, while `Notes/idea.md` is a memo
