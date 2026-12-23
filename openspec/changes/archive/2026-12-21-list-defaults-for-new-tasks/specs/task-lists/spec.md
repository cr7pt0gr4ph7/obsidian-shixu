## ADDED Requirements

### Requirement: List defaults in the frontmatter

The plugin SHALL read a list's default date and default tags for new tasks from the default date
and default tags properties of its file's frontmatter (named `default-date` and `default-tags` by
default, see settings "List property names"), whether settings "Storing the list appearance" is on
or off. The default date SHALL be one of `today`, `tomorrow`, `in N days` (N from 1 to 365) or an
English weekday name `monday` … `sunday`, meaning the coming such day, 1 to 7 days ahead; it SHALL
be read case-insensitively and resolved to a calendar date when a task is created. The default tags
SHALL be a YAML list of tags or one text with tags separated by spaces or commas, each with or
without a leading `#`. A missing property, any other date value (also a calendar date) and entries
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

#### Scenario: Calendar date is ignored
- **GIVEN** a list file has `default-date: 2027-01-01`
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
if the file has none). The default date SHALL be written as `today`, `tomorrow`, `in N days` or a
lower-case weekday name; the default tags as one line with a YAML list without `#`, e.g.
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
which the list's current default is selected; and "Default tags", a tags input with tag suggestions
that holds the list's default tags. A valid default date that is none of the pills (e.g. `friday`,
`in 5 days`) SHALL be shown as a further, selected pill and kept unless the user picks another.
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

#### Scenario: Tag suggestions for the defaults
- **GIVEN** the tag `#errand` exists
- **WHEN** the user types `#err` in "Default tags"
- **THEN** `#errand` is suggested

#### Scenario: Cancel keeps the defaults
- **WHEN** the user picks "Today" as default date and closes the dialog without "Apply"
- **THEN** the list file is unchanged

## MODIFIED Requirements

### Requirement: List appearance dialog

The user SHALL be able to change color and icon in the "List appearance" dialog, opened from a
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
- **THEN** the "List appearance" dialog opens for that list

#### Scenario: Live preview
- **WHEN** the user picks a color or an icon in the dialog
- **THEN** the preview shows the new color and icon before "Apply" is clicked

#### Scenario: Colors in use
- **GIVEN** the list `Work` is blue
- **WHEN** the user opens "List appearance" for `Home`
- **THEN** blue is marked as used by `Work`

#### Scenario: Cancel the dialog
- **WHEN** the user picks teal and closes the dialog without "Apply"
- **THEN** the list keeps its color

#### Scenario: Apply without changes
- **WHEN** the user opens the dialog and clicks "Apply" without changing anything
- **THEN** neither the list file nor the saved colors and icons change

### Requirement: Writing the list appearance

While "Store list appearance in frontmatter" is on, "Apply" in the "List appearance" dialog SHALL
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
- **WHEN** the user picks the rocket icon in "List appearance", keeps the selected custom color and
  clicks "Apply"
- **THEN** the frontmatter has `color: "#2563eb"` and `icon: rocket`

#### Scenario: Automatic color is not written
- **GIVEN** the list `Home` has an automatically assigned color and its file has no frontmatter
- **WHEN** the user picks the star icon, keeps the color and clicks "Apply"
- **THEN** the file's frontmatter has `icon: star` and no color property, and `Home` keeps its color
