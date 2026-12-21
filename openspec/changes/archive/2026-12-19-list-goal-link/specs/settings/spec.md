## ADDED Requirements

### Requirement: List goal property name

"Markdown fields" SHALL offer the name of the list goal property after the list icon and list color
property names. It SHALL default to `goal` in every interface language and follow the rules of "List
property names": only the configured name is read, a change rewrites no file, empty means the
default, and a name containing `:` or a line break, starting with `#` or `-`, or equal to the icon or
color property name (ignoring case) is rejected with a notice. "Reset to defaults" SHALL restore it.

#### Scenario: Rename the property
- **GIVEN** `Website.md` has `goal: "[[Ship v2]]"`
- **WHEN** the user sets the list goal property name to `shixu-goal`
- **THEN** the list `Website` is linked to no goal and the file is not changed

#### Scenario: Name used by another property
- **GIVEN** the list color property is named `color`
- **WHEN** the user enters `Color` as the list goal property name and leaves the input
- **THEN** a notice is shown and the name stays `goal`
