## ADDED Requirements

### Requirement: Time fields when tasks are copied or moved

The next occurrence of a repeating task SHALL keep the estimate of the completed task and SHALL have
no spent time; the completed task SHALL keep both. Its subtasks SHALL be treated the same way. Moving
a task to another list SHALL keep its estimate and spent time.

#### Scenario: Next occurrence
- **GIVEN** today is 2026-12-19 and `Work.md` contains `- [ ] Review 📅 2026-12-19 🔁 every week [estimate::1h] [spent::50m]`
- **WHEN** the user completes the task
- **THEN** the completed line still has `[estimate::1h] [spent::50m]`, and the next occurrence, dated 2026-12-26, has `[estimate::1h]` and no spent time

#### Scenario: Move to another list
- **GIVEN** `- [ ] a [estimate::1h] [spent::20m]` in `Inbox`
- **WHEN** the user moves it to `Work`
- **THEN** `Work.md` contains `- [ ] a [estimate::1h] [spent::20m]`
