---
type: Concept
openspec: [shiguangxu-import]
---
# Shiguangxu import

A one-off command-line tool that moves data from the Shiguangxu (时光序) app into a vault in Shixu's format. It is not part of the plugin and runs in Node.

## Shiguangxu export

The JSON files the Shiguangxu app exports: `records_all.json` (tasks), `classify.json` (categories), `memos.json` and `folders.json`. The tool reads them from one directory.

The export format belongs to that app; see [[constraints#Shiguangxu export format]].

- defines:: [[openspec:shiguangxu-import#Invocation]]

## Import mapping

Each category becomes a list file under `时序/事项`, each record a task line and each memo a file under `时序/备忘录/<folder>`. The Chinese folders and field names match an [[settings#Initial settings#Older installation|older installation]], so the plugin reads them without setup.

Open tasks come first by date, closed tasks follow newest first. Repeat, importance, remarks (as notes) and subtasks are carried over.

- defines:: [[openspec:shiguangxu-import#Lists]]
- defines:: [[openspec:shiguangxu-import#Task conversion]]
- defines:: [[openspec:shiguangxu-import#Memos]]
