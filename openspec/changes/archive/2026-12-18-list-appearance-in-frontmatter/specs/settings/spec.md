## MODIFIED Requirements

### Requirement: Markdown field settings

Under "Markdown fields" the user SHALL be able to set the names of the important, urgent, postponed
and order fields and the word for "yes" (each description lists the English and Chinese defaults),
and the names of the list icon and list color frontmatter properties (see "List property names"),
with a "Reset to defaults" button that restores the defaults after confirmation.

#### Scenario: Reset field names
- **WHEN** the user clicks "Reset to defaults" and confirms
- **THEN** the field names of the interface language and the property names `icon` and `color` are
  restored

### Requirement: View preferences

Layout choices made in the view SHALL be saved as settings: sort mode, "Hide completed" per section
group, the "All" layout, the day span of "My day", list and tag tree display, collapsed sidebar
groups, sidebar width, list order, automatically assigned list colors and colors and icons saved by
earlier versions, and pinned lists and tags.

#### Scenario: Preferences survive a restart
- **GIVEN** the user collapsed "Tags" and chose "7 days" in "My day"
- **WHEN** Obsidian restarts
- **THEN** "Tags" is still collapsed and "My day" shows 7 days

## ADDED Requirements

### Requirement: List property names

The list icon and list color property names SHALL default to `icon` and `color` in every interface
language. Only the configured property names SHALL be read; changing them SHALL NOT rewrite existing
files. A property name SHALL be committed when the input is left; empty means the default. Names
containing `:` or a line break, starting with `#` or `-`, or equal to the other property name
(case-insensitive) SHALL be rejected with a notice and the previous value restored.

#### Scenario: Rename the color property
- **GIVEN** a list file has `color: teal` and the color property is renamed to `shixu-color`
- **THEN** the list no longer reads `color: teal` and the file is not changed

#### Scenario: Name used by the other property
- **GIVEN** the icon property is named `icon`
- **WHEN** the user enters `Icon` as the color property name and leaves the input
- **THEN** a notice is shown and the color property name stays `color`
