# import Specification

## Purpose

Defines the command-line tool `tools/import-shiguangxu.cjs`, which converts a JSON export of the
Shiguangxu (时光序) app into Quiet Tasks list and memo files.

## Requirements

### Requirement: Invocation

The tool SHALL be run as `node tools/import-shiguangxu.cjs <exportDir> <vaultPath>` and SHALL read
`records_all.json`, `classify.json`, `memos.json` and `folders.json` from the export directory. Without
both arguments it SHALL print its usage and exit with status 1.

#### Scenario: Missing argument
- **WHEN** the tool is run without arguments
- **THEN** it prints the usage and exits with status 1

#### Scenario: Only one argument
- **WHEN** the tool is run with an export directory but no vault path
- **THEN** it prints the usage and exits with status 1

#### Scenario: Export files read
- **GIVEN** an export directory with `records_all.json`, `classify.json`, `memos.json` and `folders.json`
- **WHEN** the tool is run as `node tools/import-shiguangxu.cjs <exportDir> <vaultPath>`
- **THEN** it writes the lists and memos found in these files into the vault

### Requirement: Lists

The tool SHALL write one list file per category to `<vaultPath>/时序/事项/<category>.md` (illegal
file name characters replaced by `_`), in the categories' order, followed by categories that only
appear in records. Each file SHALL contain `# <category>`, the open tasks ordered by their date, earliest first with undated last, and
then the completed and failed tasks, newest first.

#### Scenario: Category file
- **WHEN** the export has a category `工作` with two records
- **THEN** `时序/事项/工作.md` is written with both tasks

#### Scenario: Illegal file name characters
- **WHEN** the export has a category `A/B: C`
- **THEN** its tasks are written to `时序/事项/A_B_ C.md`, with the heading `# A/B: C`

#### Scenario: Category order
- **GIVEN** the export orders the categories `工作` before `生活`, and some records belong to a category id missing from the category list
- **THEN** `工作.md` is written before `生活.md`, followed by a file for the missing category

#### Scenario: Task order within a file
- **GIVEN** a category with open tasks dated 2026-12-10 and 2026-12-05 and tasks finished on 2026-12-01 and 2026-12-03
- **THEN** its file lists the open task of 2026-12-05, then that of 2026-12-10, then the task finished on 2026-12-03, then the one finished on 2026-12-01

### Requirement: Task conversion

Each record SHALL become a task line in Quiet Tasks' format: status from the finish state (open, `[x]`,
`[-]`), `📅` date (the postponed date if present) and `⏰` time unless the record is undated, `🔁`
rule for repeating records (day, week, month, year), `[重要::是]` / `[紧急::是]` from the importance,
`✅` / `❌` with the finish date, its remark as `  > ` note lines and its non-deleted subtasks as
indented subtasks.

#### Scenario: Important completed task
- **WHEN** a record is finished, has importance 2 and a finish date of 2026-12-05
- **THEN** it is written as `- [x] <title> … [重要::是] ✅ 2026-12-05`

#### Scenario: Open timed task
- **WHEN** an open record is dated 2026-12-10 at 14:30
- **THEN** it is written as `- [ ] <title> 📅 2026-12-10 ⏰ 14:30`

#### Scenario: Postponed record
- **WHEN** a record dated 2026-12-01 was postponed to 2026-12-04
- **THEN** it is written with `📅 2026-12-04`

#### Scenario: Undated record
- **WHEN** a record is of the undated type
- **THEN** it is written without `📅` and `⏰`

#### Scenario: Repeating record
- **WHEN** a repeating record repeats weekly
- **THEN** its line contains `🔁 every week`

#### Scenario: Urgent and failed task
- **WHEN** a record failed on 2026-12-05 and has importance 1
- **THEN** it is written as `- [-] <title> … [紧急::是] ❌ 2026-12-05`

#### Scenario: Importance 3
- **WHEN** a record has importance 3
- **THEN** its line contains `[重要::是] [紧急::是]`

#### Scenario: Remark and subtasks
- **WHEN** a record has the remark `line 1` / `line 2` and the subtasks `A` (finished on 2026-12-05) and `B` (deleted)
- **THEN** the task is followed by `  > line 1`, `  > line 2` and `  - [x] A ✅ 2026-12-05`, and `B` is not written

### Requirement: Memos

The tool SHALL write each memo to `<vaultPath>/时序/备忘录/<folder>/<title>.md` (folder "未分类" if
it has none; title sanitized, at most 80 characters, "无标题" if empty) and print a summary of the
numbers of tasks and memos written.

#### Scenario: Memo without a folder
- **WHEN** a memo has no folder
- **THEN** it is written to `时序/备忘录/未分类/`

#### Scenario: Memo in a folder
- **WHEN** a memo titled `Plan` is in the folder `想法`
- **THEN** it is written to `时序/备忘录/想法/Plan.md`

#### Scenario: Untitled memo
- **WHEN** a memo has an empty title
- **THEN** it is written as `无标题.md`

#### Scenario: Long or illegal title
- **WHEN** a memo's title is `a/b` followed by 100 more characters
- **THEN** its file name starts with `a_b` and has at most 80 characters before `.md`

#### Scenario: Summary
- **WHEN** the tool has written 120 tasks and 15 memos
- **THEN** it prints a summary with both numbers
