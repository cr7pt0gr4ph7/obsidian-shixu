## ADDED Requirements

### Requirement: Undoing a list deletion

Deleting a list SHALL be one undo step of the running session. Undoing it SHALL write the list's file
again, byte for byte as it was when it was deleted, and give the list its saved color, icon, place in
the list order and place among the favorites back. A context whose default list it was SHALL have it
again, unless it got another one since. The copy in the trash SHALL be left alone. If
another file has the list's path by then, that file SHALL NOT be changed: the deleted list SHALL come
back under the first free name with a number (`Old 2`), with that name as its heading, the notice
SHALL name it, and the earlier undo steps of the list SHALL apply to it there. The view SHALL stay on
the section it shows.

#### Scenario: Undo brings the list back
- **GIVEN** the pinned list `Old` with the star icon and the color rose stands between `Home` and `Work`
- **WHEN** the user deletes it and presses Ctrl+Z
- **THEN** `Old.md` has the content it had, `Old` is pinned, rose, with the star icon, between `Home` and `Work`, and the notice reads `Undone: delete list "Old"`

#### Scenario: Another list took the name
- **GIVEN** the user deleted the list `Old` and created a new list `Old`
- **WHEN** the user undoes the deletion
- **THEN** the new `Old.md` is unchanged, the deleted list is back as `Old 2` with its color, pin and place, and the notice reads `Undone: delete list "Old" (now named "Old 2")`

#### Scenario: Earlier steps stay undoable
- **GIVEN** the user completed `a` in the list `Old` and then deleted the list
- **WHEN** the user undoes twice
- **THEN** the list is back and `a` is open again

#### Scenario: Edit from outside just before
- **GIVEN** a sync tool added a task to `Old.md` that the plugin has not read yet
- **WHEN** the user deletes the list `Old` and undoes it
- **THEN** `Old.md` holds the added task

#### Scenario: Logged
- **WHEN** the user deletes the list `Old`, undoes it and opens "Activity"
- **THEN** it shows the entry `Undone: delete list "Old"`, and clicking it opens the list `Old`

## MODIFIED Requirements

### Requirement: Renaming lists

The user SHALL be able to rename a list from its menu ("Rename list"). The file SHALL be moved to
the new name's path (creating folders as needed) and its first heading line SHALL be replaced with
the new name. The list's color, icon, position in the list order and favorite pin SHALL carry over,
and contexts with it as their default list SHALL keep it (see contexts "Default list of a context").
Renaming SHALL be refused if the target file exists.

#### Scenario: Rename keeps appearance
- **GIVEN** the list `Home` has the color green and is pinned
- **WHEN** the user renames it to `Family`
- **THEN** `Family.md` exists with the heading `# Family`, is green and pinned, and `Home.md` is gone

#### Scenario: Rename into a subfolder
- **WHEN** the user renames the list `Home` to `Private/Home`
- **THEN** the folder `Private` is created, `Private/Home.md` holds the list with the heading `# Home` and its position in the list order is kept

#### Scenario: Rename the open list
- **GIVEN** the list `Work` is shown and is not the first list
- **WHEN** the user renames it to `Job`
- **THEN** the view shows the list `Job`

#### Scenario: Rename keeps the icon
- **GIVEN** the list `Home` has the star icon
- **WHEN** the user renames it to `Family`
- **THEN** `Family` has the star icon

#### Scenario: Target exists
- **GIVEN** the lists `Home` and `Family` exist
- **WHEN** the user renames `Home` to `Family`
- **THEN** a notice is shown and no file is changed

### Requirement: Deleting lists

The user SHALL be able to delete a list from its menu ("Delete list") after confirming a dialog
that names the list and its number of tasks. The file SHALL be moved to the trash according to
Obsidian's settings, and the list's color, icon, order entry and pin SHALL be removed, also as
the default list of contexts. If the
deleted list was open, the view SHALL switch to "All". If the file cannot be moved to the trash, the
list and its settings SHALL stay as they are. Deleting a list can be undone (see "Undoing a list
deletion").

#### Scenario: Delete the open list
- **GIVEN** the list `Old` is shown
- **WHEN** the user deletes it and confirms
- **THEN** `Old.md` is moved to the trash, a notice confirms it and the view shows "All"

#### Scenario: Confirmation dialog
- **GIVEN** the interface is English and the list `Old` has 3 tasks
- **WHEN** the user chooses "Delete list" in its menu
- **THEN** the dialog asks "Delete the list "Old" and its 3 tasks?"

#### Scenario: File cannot be moved to the trash
- **GIVEN** the pinned list `Old`, whose file Obsidian cannot move to the trash
- **WHEN** the user deletes it and confirms
- **THEN** the list, its file and its pin are kept and no undo step is made

#### Scenario: Cancel deleting
- **WHEN** the user chooses "Delete list" and cancels the dialog
- **THEN** the list and its file are kept

#### Scenario: Appearance and pin removed
- **GIVEN** the list `Old` is pinned and has a saved color and icon
- **WHEN** the user deletes it and confirms
- **THEN** `Old` is no longer in "My favorites", and a new list `Old` created later gets a default color and icon

#### Scenario: Delete another list
- **GIVEN** "Matrix" is shown
- **WHEN** the user deletes the list `Old` from the sidebar and confirms
- **THEN** "Matrix" stays shown

### Requirement: List color and icon

Each list SHALL have a color and one of 16 icons. A color SHALL be one of 12 theme colors (blue,
green, purple, orange, teal, rose, indigo, amber, pink, sky, emerald, slate) or a custom hex color
(`#rgb` or `#rrggbb`), shown everywhere the list's color is used. Color and icon SHALL be resolved independently:
from the list file's frontmatter (see "List appearance in the frontmatter") while settings "Storing
the list appearance" is on, otherwise from the settings. A list with no color from either source SHALL get the first theme color no other list uses
(cycling through the palette when all are used), and that color SHALL be saved in the settings, not
in the file.

#### Scenario: Default color
- **GIVEN** the existing lists use blue and green
- **WHEN** a new list is created
- **THEN** it gets purple
- **AND** the list file contains only its heading

#### Scenario: Palette cycles
- **GIVEN** 12 lists use all 12 colors
- **WHEN** a new list is created
- **THEN** it gets blue

#### Scenario: Default color is saved
- **GIVEN** a list without a saved color
- **WHEN** the plugin assigns it a color
- **THEN** the list keeps that color after another list is deleted and Obsidian restarts

#### Scenario: Sixteen icons
- **WHEN** the user opens "List details"
- **THEN** it offers 12 colors and 16 icons

### Requirement: List appearance dialog

The user SHALL be able to change color and icon in the "List details" dialog, opened from a
list's icon or from the list menu ("Icon & color"); it shows a live preview and, for each color,
which lists already use it. The color choices SHALL end with a "Custom color" swatch (see "Custom
color in the list appearance dialog"). The dialog SHALL also hold the list's defaults for new tasks
(see "List defaults in the list dialog"). "Apply" SHALL save only what the user changed in the
dialog: a changed color or icon is written into the list file (see "Writing the list appearance")
and removed from the settings, or, while settings "Storing the list appearance" is off, saved in the
settings only; changed defaults are written into the list file (see "Writing the list defaults").

#### Scenario: Apply appearance
- **WHEN** the user picks teal and the star icon and clicks "Apply"
- **THEN** the list shows the teal star icon everywhere and the choice is saved

#### Scenario: Open from the list menu
- **WHEN** the user chooses "Icon & color" in a list's menu
- **THEN** the "List details" dialog opens for that list

#### Scenario: Live preview
- **WHEN** the user picks a color or an icon in the dialog
- **THEN** the preview shows the new color and icon before "Apply" is clicked

#### Scenario: Colors in use
- **GIVEN** the list `Work` is blue
- **WHEN** the user opens "List details" for `Home`
- **THEN** blue is marked as used by `Work`

#### Scenario: Cancel the dialog
- **WHEN** the user picks teal and closes the dialog without "Apply"
- **THEN** the list keeps its color

#### Scenario: Apply without changes
- **WHEN** the user opens the dialog and clicks "Apply" without changing anything
- **THEN** neither the list file nor the saved colors and icons change

### Requirement: List menu

A list's menu (right-click or `⋯` on a sidebar entry, a list section/column header or the title of the
list's own page) SHALL offer:
"New task" in that list, "Paste" into that list (see task-clipboard "Clipboard controls"), "Icon & color", "Edit defaults" (opens the same dialog with the focus on
the list's default date, see "List defaults in the list dialog"), "Rename list", "Move up / left", "Move down / right",
"Pin to favorites" or "Unpin from favorites", "Open file" (opens the list file in the editor) and
"Delete list". Once the page's header shows its own `⋯` button (on phones and in narrow views), that
menu SHALL hold these entries instead of a second `⋯` beside the title (see mobile "Mobile overflow
menu").

#### Scenario: Menu on the list's page
- **GIVEN** the list `Work` is shown
- **WHEN** the user clicks `⋯` beside the title, or right-clicks the title
- **THEN** the same list menu opens

#### Scenario: Open the list file
- **WHEN** the user chooses "Open file" in a list's menu
- **THEN** the list's Markdown file opens in the current editor tab

#### Scenario: Menu items
- **WHEN** the user right-clicks the list `Work` in the sidebar
- **THEN** the menu offers "New task", "Paste (Ctrl+V)", "Icon & color", "Edit defaults", "Rename list", "Move up / left", "Move down / right", "Pin to favorites", "Open file" and "Delete list"

#### Scenario: Pinned list menu
- **GIVEN** the list `Work` is pinned
- **WHEN** the user opens its menu
- **THEN** it offers "Unpin from favorites" instead of "Pin to favorites"

#### Scenario: Menu of a section header
- **WHEN** the user clicks `⋯` in the header of the `Work` column of the kanban board
- **THEN** the same list menu opens

### Requirement: Writing the list appearance

While "Store list appearance in frontmatter" is on, "Apply" in the "List details" dialog SHALL
write the color property and the icon property into the list file's frontmatter, each only if the
user changed it in the dialog, replacing their values if present and otherwise adding them as the
last lines of the frontmatter (creating the frontmatter if the file has none), and keep all other
frontmatter lines unchanged. A hex color SHALL be written in double quotes (`color: "#2563eb"`).

#### Scenario: File without frontmatter
- **GIVEN** the list file `Home.md` has no frontmatter and `Home` is shown blue with the folder icon
- **WHEN** the user applies teal and the star icon
- **THEN** the file starts with
  ```
  ---
  icon: star
  color: teal
  ---
  # Home
  ```

#### Scenario: Other properties are kept
- **GIVEN** the list file's frontmatter is
  ```
  ---
  # project notes
  tags: [work]
  color: green
  ---
  ```
- **WHEN** the user applies teal and the star icon
- **THEN** the frontmatter is
  ```
  ---
  # project notes
  tags: [work]
  color: teal
  icon: star
  ---
  ```

#### Scenario: Custom color is kept
- **GIVEN** the list file has `color: "#2563eb"` and `icon: star`
- **WHEN** the user picks the rocket icon in "List details", keeps the selected custom color and
  clicks "Apply"
- **THEN** the frontmatter has `color: "#2563eb"` and `icon: rocket`

#### Scenario: Automatic color is not written
- **GIVEN** the list `Home` has an automatically assigned color and its file has no frontmatter
- **WHEN** the user picks the star icon, keeps the color and clicks "Apply"
- **THEN** the file's frontmatter has `icon: star` and no color property, and `Home` keeps its color

### Requirement: Custom color in the list appearance dialog

The "Custom color" swatch of the "List details" dialog SHALL show the list's custom hex color if
it has one (selected), and otherwise a neutral swatch. It SHALL carry a "+" mark, replaced by a
check mark while the custom color is selected. Choosing it SHALL open the system color picker, and
the picked color SHALL become the selected color. The preview and the icon grid SHALL
use the selected color immediately. "Apply" SHALL save a picked custom color as lowercase
`#rrggbb`. The swatch's tooltip SHALL read "Choose a custom color", followed on a second line,
when there is a custom color, by that color as `#rrggbb` and the other lists with the same hex color.

#### Scenario: Pick a custom color
- **GIVEN** the list `Work` is blue
- **WHEN** the user opens "List details", clicks "Custom color", picks `#2563EB` and clicks
  "Apply"
- **THEN** `Work.md` has `color: "#2563eb"` in its frontmatter and the list is shown in that color

#### Scenario: Back to a theme color
- **GIVEN** the list has `color: "#2563eb"`
- **WHEN** the user selects green in "List details" and clicks "Apply"
- **THEN** the list file has `color: green`

#### Scenario: Custom swatch tooltip
- **GIVEN** the list `Work` has `color: "#2563eb"` and the list `Side` has `color: "#2563EB"`
- **WHEN** the user opens "List details" for `Work`
- **THEN** the custom swatch's tooltip reads "Choose a custom color" and, on a second line,
  "#2563eb (used by Side)"

### Requirement: List defaults in the frontmatter

The plugin SHALL read a list's default date and default tags for new tasks from the default date
and default tags properties of its file's frontmatter (named `default-date` and `default-tags` by
default, see settings "List property names"), whether settings "Storing the list appearance" is on
or off. The default date SHALL be one of `today`, `tomorrow`, `in N days` (N from 1 to 365), an
English weekday name `monday` … `sunday`, meaning the coming such day, 1 to 7 days ahead, or a
calendar date `YYYY-MM-DD`; it SHALL
be read case-insensitively and resolved to a calendar date when a task is created. A calendar date
that has passed SHALL give a new task no date. The default tags
SHALL be a YAML list of tags or one text with tags separated by spaces or commas, each with or
without a leading `#`. A missing property, any other date value and entries
that are not valid tags SHALL be ignored, and the plugin SHALL NOT change the file because of them.

#### Scenario: Defaults from the frontmatter
- **GIVEN** the list file `Errands.md` starts with
  ```
  ---
  default-date: tomorrow
  default-tags: [out, errand]
  ---
  ```
- **THEN** the list `Errands` has the default date "Tomorrow" and the default tags `#out` and `#errand`

#### Scenario: Read while the appearance is stored in the settings
- **GIVEN** "Store list appearance in frontmatter" is off and `Errands.md` has `default-tags: [out]`
- **THEN** the list `Errands` has the default tag `#out`

#### Scenario: Weekday
- **GIVEN** today is Monday 2026-12-07 and a list has `default-date: monday`
- **THEN** a new task in it gets the default date 2026-12-14

#### Scenario: Days ahead
- **GIVEN** today is 2026-12-18 and a list has `default-date: In 3 days`
- **THEN** a new task in it gets the default date 2026-12-21

#### Scenario: Calendar date
- **GIVEN** today is 2026-12-18 and a list file has `default-date: 2027-01-01`
- **THEN** a new task in the list gets the date 2027-01-01

#### Scenario: Calendar date has passed
- **GIVEN** today is 2026-12-18 and a list file has `default-date: 2026-12-17`
- **THEN** a new task in the list gets no date and the line stays unchanged

#### Scenario: Unknown date is ignored
- **GIVEN** a list file has `default-date: 2027-02-30` or `default-date: next week`
- **THEN** the list has no default date and the line stays unchanged

#### Scenario: Tags as a block list
- **GIVEN** a list file's frontmatter has
  ```
  default-tags:
    - out
    - "#errand"
  ```
- **THEN** the list has the default tags `#out` and `#errand`

#### Scenario: Tags as text
- **GIVEN** a list file has `default-tags: out, errand`
- **THEN** the list has the default tags `#out` and `#errand`

#### Scenario: Invalid tag is skipped
- **GIVEN** a list file has `default-tags: [out, 2026]`
- **THEN** the list has only the default tag `#out`

#### Scenario: Defaults edited outside the plugin
- **GIVEN** the Quiet Tasks view is open
- **WHEN** the user changes `default-date: today` to `default-date: tomorrow` in the list file in the editor
- **THEN** the next new task in that list is preset with tomorrow's date

### Requirement: Writing the list defaults

"Apply" in the list dialog SHALL write a changed default date or changed default tags into the list
file's frontmatter, whether settings "Storing the list appearance" is on or off: the property's
value SHALL be replaced if the property is present, including a value that spans several lines, and
otherwise the property SHALL be added as the last line of the frontmatter (creating the frontmatter
if the file has none). The default date SHALL be written as `today`, `tomorrow`, `in N days`, a
lower-case weekday name or a date `YYYY-MM-DD`; the default tags as one line with a YAML list without `#`, e.g.
`default-tags: [out, errand]`. A default set to "None", or tags left empty, SHALL remove the
property from the frontmatter. All other frontmatter lines SHALL stay unchanged, and a default the
user did not change SHALL NOT be written.

#### Scenario: Defaults in a file without frontmatter
- **GIVEN** the list file `Errands.md` has no frontmatter
- **WHEN** the user picks "Today", enters `#out #errand` as default tags and clicks "Apply"
- **THEN** the file starts with
  ```
  ---
  default-date: today
  default-tags: [out, errand]
  ---
  # Errands
  ```

#### Scenario: Other properties are kept with the defaults
- **GIVEN** the list file's frontmatter is
  ```
  ---
  # shopping
  tags: [home]
  color: teal
  ---
  ```
- **WHEN** the user picks "Tomorrow" as default date and clicks "Apply"
- **THEN** the frontmatter is
  ```
  ---
  # shopping
  tags: [home]
  color: teal
  default-date: tomorrow
  ---
  ```

#### Scenario: Block list is replaced
- **GIVEN** the list file's frontmatter is
  ```
  ---
  default-tags:
    - out
  icon: star
  ---
  ```
- **WHEN** the user adds `#errand` to the default tags and clicks "Apply"
- **THEN** the frontmatter is
  ```
  ---
  default-tags: [out, errand]
  icon: star
  ---
  ```

#### Scenario: Removing a default
- **GIVEN** the list file's frontmatter has `icon: star` and `default-date: today`
- **WHEN** the user picks "None" as default date and clicks "Apply"
- **THEN** the frontmatter has `icon: star` and no `default-date` line

#### Scenario: Written while the appearance is stored in the settings
- **GIVEN** "Store list appearance in frontmatter" is off
- **WHEN** the user enters `#out` as default tags of `Errands` and clicks "Apply"
- **THEN** `Errands.md` has `default-tags: [out]` and no icon or color property is added

#### Scenario: Unchanged default is not written
- **GIVEN** the list file has `default-date: Friday`
- **WHEN** the user adds the default tag `#out` and clicks "Apply"
- **THEN** the line `default-date: Friday` is unchanged and `default-tags: [out]` is added

### Requirement: List defaults in the list dialog

The list dialog (see "List appearance dialog") SHALL have a section "New tasks" below the colors and
icons with: "Default date", the pills "None", "Today", "Tomorrow", "In 2 days" and "Next Monday", of
which the list's current default is selected, followed by the date field "Or on a date"; and "Default tags", a tags input with tag suggestions
that holds the list's default tags. A valid default date that is none of the pills (e.g. `friday`,
`in 5 days`) SHALL be shown as a further, selected pill and kept unless the user picks another.
A calendar date SHALL be shown in the date field with no pill selected. Entering a date SHALL
deselect the pills, choosing a pill SHALL empty the date field, and emptying the date field SHALL
select "None". For a date that has passed, the section SHALL say that new tasks start without a date.
"Edit defaults" in the list menu SHALL open the dialog scrolled to this section, with the focus on
the selected pill or, for a calendar date, on the date field.
Closing the dialog without "Apply" SHALL change nothing.

#### Scenario: Section shows the current defaults
- **GIVEN** `Errands.md` has `default-date: tomorrow` and `default-tags: [out]`
- **WHEN** the user opens the list dialog for `Errands`
- **THEN** "Tomorrow" is selected under "Default date" and the "Default tags" input holds `#out`

#### Scenario: No defaults
- **GIVEN** the list `Home` has no defaults
- **WHEN** the user opens the list dialog for `Home`
- **THEN** "None" is selected and the "Default tags" input is empty

#### Scenario: Date outside the pills
- **GIVEN** `Errands.md` has `default-date: friday`
- **WHEN** the user opens the list dialog for `Errands`
- **THEN** a pill "Friday" is shown and selected after "Next Monday"

#### Scenario: A specific date
- **GIVEN** today is 2026-12-18 and "Today" is the default date of `Errands`
- **WHEN** the user enters 2027-01-31 under "Or on a date" and clicks "Apply"
- **THEN** `Errands.md` has `default-date: 2027-01-31`, and reopening the dialog shows that date and no selected pill

#### Scenario: Pill replaces the date
- **GIVEN** `Errands.md` has `default-date: 2027-01-31`
- **WHEN** the user picks "Tomorrow" in the dialog
- **THEN** the date field is empty and "Tomorrow" is selected

#### Scenario: Date has passed
- **GIVEN** today is 2026-12-18 and `Errands.md` has `default-date: 2026-12-01`
- **WHEN** the user opens the dialog
- **THEN** the date field shows 2026-12-01 and the text "This date has passed. New tasks start without a date." is below it

#### Scenario: Edit defaults
- **WHEN** the user chooses "Edit defaults" in the menu of `Errands`
- **THEN** the dialog "List details" opens with the focus on the selected pill of "Default date"

#### Scenario: Tag suggestions for the defaults
- **GIVEN** the tag `#errand` exists
- **WHEN** the user types `#err` in "Default tags"
- **THEN** `#errand` is suggested

#### Scenario: Cancel keeps the defaults
- **WHEN** the user picks "Today" as default date and closes the dialog without "Apply"
- **THEN** the list file is unchanged
