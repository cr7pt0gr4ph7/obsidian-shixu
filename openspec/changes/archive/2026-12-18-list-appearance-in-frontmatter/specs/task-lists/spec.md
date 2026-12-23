## MODIFIED Requirements

### Requirement: List color and icon

Each list SHALL have a color and one of 16 icons. A color SHALL be one of 12 theme colors (blue,
green, purple, orange, teal, rose, indigo, amber, pink, sky, emerald, slate) or a custom hex color
(`#rgb` or `#rrggbb`), shown everywhere the list's color is used. Color and icon SHALL be resolved independently:
from the list file's frontmatter (see "List appearance in the frontmatter"), otherwise from the
settings. A list with no color from either source SHALL get the first theme color no other list uses
(cycling through the palette when all are used), and that color SHALL be saved in the settings, not
in the file.

#### Scenario: Default color
- **GIVEN** the existing lists use blue and green
- **WHEN** a new list is created
- **THEN** it gets purple
- **AND** the list file contains only its heading

### Requirement: List appearance dialog

The user SHALL be able to change color and icon in the "List appearance" dialog, opened from a
list's icon or from the list menu ("Icon & color"); it shows a live preview and, for each color,
which lists already use it. A list with a custom hex color SHALL show that color as an extra,
selected choice. "Apply" SHALL write the choice into the list file (see "Writing the
list appearance") and remove the list's color and icon from the settings.

#### Scenario: Apply appearance
- **WHEN** the user picks teal and the star icon and clicks "Apply"
- **THEN** the list shows the teal star icon everywhere and the choice is saved

## ADDED Requirements

### Requirement: List appearance in the frontmatter

The plugin SHALL read a list's color and icon from the color and icon properties of its file's
frontmatter (named `color` and `icon` by default, see settings "List property names"), e.g.
`color: teal`, `color: "#2563eb"`, `icon: star`; theme color names and hex colors SHALL be read
case-insensitively. A missing property or a value that is not one of the theme colors, a hex color
or one of the icons SHALL be ignored, and the color or icon saved for the list in the settings, if any, SHALL be used
instead.

#### Scenario: Appearance from the frontmatter
- **GIVEN** the list file `Work.md` starts with
  ```
  ---
  color: teal
  icon: star
  ---
  ```
- **THEN** the list `Work` is shown with the teal star icon

#### Scenario: Frontmatter wins over the settings
- **GIVEN** the settings save the color green for `Work` and its file has `color: teal`
- **THEN** `Work` is teal

#### Scenario: Custom hex color
- **GIVEN** the list file has `color: "#2563eb"`
- **THEN** the list's icon, pill and task circles are shown in `#2563eb`

#### Scenario: Unknown value
- **GIVEN** the list file has `color: red` and the settings save no color for it
- **THEN** the list gets an automatic color and the frontmatter line stays unchanged

#### Scenario: Edited outside the plugin
- **GIVEN** the Quiet Tasks view is open
- **WHEN** the user changes `icon: star` to `icon: rocket` in the list file in the editor
- **THEN** the list shows the rocket icon shortly after

### Requirement: Writing the list appearance

"Apply" in the "List appearance" dialog SHALL write both the color and the icon property into the
list file's frontmatter, replacing their values if present and otherwise adding them as the last
lines of the frontmatter (creating the frontmatter if the file has none), and keep all other
frontmatter lines unchanged. A hex color SHALL be written in double quotes (`color: "#2563eb"`).

#### Scenario: File without frontmatter
- **GIVEN** the list file `Home.md` has no frontmatter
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
