## ADDED Requirements

### Requirement: External apps settings

On computers the settings tab SHALL have a group "External apps" after "Capture". Its toggle "Allow
external apps", off by default, SHALL be described with "Lets programs on this computer that you allow
read, complete and add tasks while Obsidian is running. Applies to this device only." and SHALL start and
stop the server at once (see external-apps "Local server for apps"). The toggle SHALL be kept on the device, not in the synced
settings.

While it is on, the group SHALL show the server's address, `127.0.0.1:27184`, or why it does not run, and
the connected apps, each with its name, when it was connected and last used, and the button "Disconnect". Without
connected apps it SHALL say "No apps are connected. Start connecting in the app." The group SHALL NOT be
shown on phones and tablets.

#### Scenario: Turn on
- **GIVEN** a new installation on a computer
- **WHEN** the user turns "Allow external apps" on
- **THEN** the group shows `127.0.0.1:27184` and "No apps are connected. Start connecting in the app."

#### Scenario: Disconnect in the settings
- **GIVEN** the app `Chrome` is connected
- **WHEN** the user clicks "Disconnect" next to it
- **THEN** `Chrome` leaves the group and its token is no longer valid

#### Scenario: Another device
- **GIVEN** the settings are synced between two computers
- **WHEN** the user turns "Allow external apps" on on one of them
- **THEN** it stays off on the other

#### Scenario: Phone
- **WHEN** the user opens the settings tab on a phone
- **THEN** it has no group "External apps"
