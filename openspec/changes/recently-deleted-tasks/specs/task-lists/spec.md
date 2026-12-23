## MODIFIED Requirements

### Requirement: List discovery

Every Markdown file in the task folder (setting "Task folder", default `Projects/Tasks`, or
`Quiet Tasks/事项` with a Chinese interface; `/` means the vault root) and in all of its subfolders SHALL be
a list. Files inside the memo folder SHALL NOT be lists when the memo folder lies inside the task
folder, and the deleted tasks file (see recently-deleted "Deleted tasks file") SHALL NOT be a list
when it lies inside the task folder. A list's name SHALL be the file path relative to the task
folder without the `.md` extension, so lists in subfolders carry the path (`Work/Projects`).

#### Scenario: Lists in subfolders
- **GIVEN** the task folder is `Tasks` and contains `Inbox.md` and `Work/Projects.md`
- **THEN** there are two lists, `Inbox` and `Work/Projects`

#### Scenario: Memo folder nested in the task folder
- **GIVEN** the task folder is `/` and the memo folder is `Memos`
- **THEN** Markdown files under `Memos` are not lists

#### Scenario: Default task folder
- **GIVEN** the setting "Task folder" was never changed and the interface is English
- **THEN** the lists are read from `Projects/Tasks`

#### Scenario: Chinese default task folder
- **GIVEN** the setting "Task folder" was never changed and the interface is Chinese
- **THEN** the lists are read from `Quiet Tasks/事项`

#### Scenario: Vault root as task folder
- **GIVEN** the task folder is `/` and the vault contains `Inbox.md` and `Work/Projects.md`
- **THEN** there are two lists, `Inbox` and `Work/Projects`

#### Scenario: Other files are not lists
- **GIVEN** the task folder is `Tasks` and the vault contains `Notes/idea.md` and `Tasks/image.png`
- **THEN** neither is a list

#### Scenario: Deleted tasks file in the task folder
- **GIVEN** the task folder is `Tasks`, the setting "Deleted tasks file" is `Tasks/Deleted.md` and the vault contains `Tasks/Inbox.md` and `Tasks/Deleted.md`
- **THEN** there is one list, `Inbox`
