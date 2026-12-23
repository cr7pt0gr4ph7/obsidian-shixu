## ADDED Requirements

### Requirement: Daily goal setting

The "Motivation" section of the settings tab SHALL offer "Daily goal", with a description, as a
selector with the choices "Off" (the default) and "1 task a day", "2 tasks a day" … "10 tasks a
day". The description SHALL say that top-level tasks count on the day they are completed and that
past days follow the goal as it is set now. The choice SHALL be saved immediately and apply to an
open view; a saved value that is not a whole number from 1 to 10 SHALL be read as "Off".

#### Scenario: Off by default
- **WHEN** the user opens the settings tab of a new installation
- **THEN** "Daily goal" under "Motivation" has a description and "Off" is chosen

#### Scenario: Set a goal
- **GIVEN** the Quiet Tasks view is open on "My day" and 1 task was completed today
- **WHEN** the user sets "Daily goal" to "3 tasks a day"
- **THEN** today's card shows the ring with "Daily goal: 1 of 3 done" without reopening the view, and the goal is still 3 after a restart

#### Scenario: Turn the goal off
- **GIVEN** the daily goal is 3
- **WHEN** the user sets "Daily goal" to "Off"
- **THEN** the ring, the heatmap markers and the goal streak line are no longer shown

#### Scenario: Unreadable saved value
- **GIVEN** the settings file saves the daily goal as `50` or `"many"`
- **WHEN** the plugin starts
- **THEN** "Daily goal" is "Off"

#### Scenario: Chinese interface
- **GIVEN** the interface is Chinese
- **THEN** the setting is named "每日目标" with the choices "关闭" and "每天完成 1 项" … "每天完成 10 项"
