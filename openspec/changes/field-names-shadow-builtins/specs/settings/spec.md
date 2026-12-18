## MODIFIED Requirements

### Requirement: Validating field names

A name SHALL be committed when the
input is left; empty means the default. Names containing `[`, `]`, `::` or a line break, and names
that duplicate another field's configured name (case-insensitive), SHALL be rejected with a notice and
the previous value restored. A name that is only another field's built-in name SHALL be accepted (see
task-file-format "Configurable field names").

#### Scenario: Duplicate field name
- **WHEN** the user sets the urgent field name to `Important`
- **THEN** a notice explains the rule and the urgent field name is restored

#### Scenario: Another field's built-in name
- **GIVEN** the important field is named `important`
- **WHEN** the user sets the urgent field name to `重要`
- **THEN** the name is accepted and saved
