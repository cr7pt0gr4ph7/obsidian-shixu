## MODIFIED Requirements

### Requirement: Memo files and categories

Every Markdown file in the memo folder (setting "Memo folder", default `Projects/Memos`, or `Quiet Tasks/备忘录`
with a Chinese interface) and its subfolders SHALL be a memo, except files in the task folder when
it lies inside the memo folder, and except the deleted tasks file (see recently-deleted "Deleted
tasks file") when it lies inside the memo folder.

#### Scenario: Nested memo
- **GIVEN** the memo folder contains `Ideas/2026/plan.md`
- **THEN** `plan` is a memo

#### Scenario: Default memo folder
- **GIVEN** the setting "Memo folder" was never changed and the interface is English
- **THEN** the memos are read from `Projects/Memos`

#### Scenario: Chinese default memo folder
- **GIVEN** the setting "Memo folder" was never changed and the interface is Chinese
- **THEN** the memos are read from `Quiet Tasks/备忘录`

#### Scenario: Task folder inside the memo folder
- **GIVEN** the memo folder is `Notes` and the task folder is `Notes/Tasks`
- **THEN** `Notes/Tasks/Work.md` is not a memo, while `Notes/idea.md` is

#### Scenario: Deleted tasks file in the memo folder
- **GIVEN** the memo folder is `Notes` and the setting "Deleted tasks file" is `Notes/Deleted.md`
- **THEN** `Notes/Deleted.md` is not a memo, while `Notes/idea.md` is
