---
type: Concept
openspec: [settings, localization]
---
# Settings and language

What the user can configure, where it is kept, and how the interface language and first-launch defaults are chosen.

Settings live in the plugin's `data.json`; they are the only state outside the vault's Markdown files. See [[decisions#Plain Markdown as the only data store]].

## Settings

The plugin's options in Obsidian's settings tab: general behavior (default view, folders, sort order, auto-postpone, created dates), Markdown fields and format, quick-add languages and customizations of input handling.

Every change is saved at once. Changing a folder re-reads the lists from the new place; changing the Markdown format re-reads them without rewriting any file. See [[decisions#Settings never rewrite list files]].

- defines:: [[openspec:settings#General settings]]
- defines:: [[openspec:settings#Folder settings]]
- defines:: [[openspec:settings#Markdown format settings]]
- defines:: [[openspec:settings#Quick add settings and help]]
- defines:: [[openspec:settings#Customizations]]

"Customizations", right after "General", holds opt-in changes to how the view reacts to input. Its first entry, "Click selects only one task in batch mode", turns a plain click in batch mode into Nautilus's "select only this" (see [[task-lifecycle#Task lifecycle#Batch actions#Range selection]]). The view reads it at click time, so it applies without reopening the view.

### View preferences

Layout choices made in the view itself and saved as settings so they survive restarts: sort mode, "Hide completed", the "All" layout, the span of "My day", tree display, collapsed groups, sidebar width, list order, colors, icons and pins.

- defines:: [[openspec:settings#View preferences]]

## Initial settings

The values the plugin picks and saves on first launch for settings that have no saved value: task folder, memo folder, field names and quick-add languages.

They are chosen so that an existing vault keeps reading its data and a new vault gets defaults in the interface language. Once saved they never change by themselves. See [[decisions#Freeze defaults on first launch]].

- defines:: [[openspec:settings#Initial values of unsaved settings]]
- defines:: [[openspec:settings#Initial folders]]
- defines:: [[openspec:settings#Initial field names]]
- defines:: [[openspec:settings#Completing partly saved field names]]
- defines:: [[openspec:settings#Initial and saved quick-add languages]]

### Older installation

A vault that used Shixu before its English defaults existed: the settings file holds other settings, or `时序/事项` or `时序/备忘录` exists. Such vaults keep the Chinese folder and field names.

- defines:: [[openspec:settings#Initial field names]]
- defines:: [[openspec:settings#Initial folders]]

## Interface language

Chinese when Obsidian's language starts with `zh`, English otherwise, decided once when the plugin loads. It sets all texts, date formats and the defaults for folders, field names and the "Inbox" list.

The quick-add languages are a separate setting: a user with an English interface can still type Chinese keywords.

- defines:: [[openspec:localization#Interface language]]
- defines:: [[openspec:localization#Complete translations]]
- defines:: [[openspec:localization#Language-dependent defaults]]
- defines:: [[openspec:localization#Language-aware text measures]]
- defines:: [[openspec:quick-add-parsing#Recognized languages]]
