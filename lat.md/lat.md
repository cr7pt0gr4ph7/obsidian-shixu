# Project

This directory defines the high-level concepts, business logic and architecture of Quiet Tasks, an Obsidian task and planning plugin, in markdown, managed with the `tg` CLI (compatible with lat.md). Run `tg check` to validate it.

The detailed, testable behavior lives in the OpenSpec specifications under `openspec/specs/`; the files here explain the concepts those specs share, the decisions behind them and the rules they must respect.

- [[data-model]] — lists, tasks, subtasks, notes, dates, priority, tags, repeat rules and memos, and how they appear in the vault
- [[task-lifecycle]] — creating, editing, closing, rescheduling, moving, deleting and undoing tasks
- [[view]] — the Quiet Tasks view: sections and boards, sidebar, header, task rows, detail drawer, filters and the phone layout
- [[goals]] — goals: notes in the goal folder that tasks and lists link to, their progress and the "Goals" section
- [[settings]] — settings, first-launch defaults and the interface language
- [[import]] — the Shiguangxu import tool
- [[api]] — the API for other plugins and scripts: task objects, task references and the change event
- [[external-apps]] — programs outside Obsidian that show, complete and add tasks: the interface, connecting an app and captures
- [[chrome]] — the Chrome extension: tasks from web pages, and the side panel
- [[thunderbird]] — the Thunderbird add-on: tasks from mails, the popup, and Thunderbird's limits
- [[gnome]] — the extension for GNOME's top bar: its parts, decisions and the rules of GNOME Shell
- [[decisions]] — design choices and the alternatives they rule out
- [[constraints]] — rules from Obsidian, other plugins and file systems that bind the design
- [[architecture]] — the parts of the code and where each concept is realized
- [[code-ontology]] — shared vocabulary of intent types and typed edges between intent and code
- [[testing]] — how the UI is tested against the OpenSpec specifications
