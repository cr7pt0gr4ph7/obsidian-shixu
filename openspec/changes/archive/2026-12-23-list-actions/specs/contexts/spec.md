## MODIFIED Requirements

### Requirement: Context color and icon

Each context SHALL have a color and an icon, chosen from the same theme colors, custom color and
icons as a list's in "List details". The context dialog SHALL show the color and icon picker
between the name and the tags. A new context SHALL start with the first theme color no other
context has and the `layers` icon. The sidebar entry SHALL show the icon in the context's color;
clicking the icon SHALL open "Edit context" without choosing the context.

#### Scenario: Icon in its color
- **GIVEN** the context `Work` with the color blue and the icon briefcase
- **THEN** its entry in "My contexts" shows a briefcase icon in blue

#### Scenario: Default color and icon
- **GIVEN** the context `Work` is blue
- **WHEN** the user opens "New context"
- **THEN** green and the `layers` icon are selected

#### Scenario: Change color and icon
- **WHEN** the user picks rose and the rocket icon in "Edit context" of `Work` and saves
- **THEN** the entry of `Work` shows a rocket icon in rose

#### Scenario: Icon opens Edit context
- **WHEN** the user clicks the icon of `Work` in "My contexts"
- **THEN** the "Edit context" dialog opens and `Work` is not chosen
