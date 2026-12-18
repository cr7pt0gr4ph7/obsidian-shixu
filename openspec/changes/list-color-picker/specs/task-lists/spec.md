## MODIFIED Requirements

### Requirement: List appearance dialog

The user SHALL be able to change color and icon in the "List appearance" dialog, opened from a
list's icon or from the list menu ("Icon & color"); it shows a live preview and, for each color,
which lists already use it. The color choices SHALL end with a "Custom color" swatch (see "Custom
color in the list appearance dialog"). "Apply" SHALL write the choice into the list file (see
"Writing the list appearance") and remove the list's color and icon from the settings.

#### Scenario: Apply appearance
- **WHEN** the user picks teal and the star icon and clicks "Apply"
- **THEN** the list shows the teal star icon everywhere and the choice is saved

## ADDED Requirements

### Requirement: Custom color in the list appearance dialog

The "Custom color" swatch of the "List appearance" dialog SHALL show the list's custom hex color if
it has one (selected), and otherwise a neutral "+" swatch. Choosing it SHALL open the system color
picker, and the picked color SHALL become the selected color. The preview and the icon grid SHALL
use the selected color immediately. "Apply" SHALL save a picked custom color as lowercase
`#rrggbb`. The swatch's tooltip SHALL name the other lists with the same hex color.

#### Scenario: Pick a custom color
- **GIVEN** the list `Work` is blue
- **WHEN** the user opens "List appearance", clicks "Custom color", picks `#2563EB` and clicks
  "Apply"
- **THEN** `Work.md` has `color: "#2563eb"` in its frontmatter and the list is shown in that color

#### Scenario: Back to a theme color
- **GIVEN** the list has `color: "#2563eb"`
- **WHEN** the user selects green in "List appearance" and clicks "Apply"
- **THEN** the list file has `color: green`

### Requirement: Hex color field

Next to the color choices, a hex field SHALL show the selected custom color as `#rrggbb` and accept
a typed or pasted `#rgb` or `#rrggbb` value, with or without `#`, case-insensitively. A valid value
SHALL become the selected color and SHALL be saved by "Apply" as lowercase `#rrggbb`; an invalid one
SHALL be marked and SHALL NOT change the selection.

#### Scenario: Type a short hex value
- **WHEN** the user types `f80` in the hex field and clicks "Apply"
- **THEN** the list file has `color: "#ff8800"`

#### Scenario: Invalid hex value
- **GIVEN** the list is teal
- **WHEN** the user types `#12345` in the hex field
- **THEN** the field is marked as invalid and teal stays selected
