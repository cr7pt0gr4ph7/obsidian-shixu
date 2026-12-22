## ADDED Requirements

### Requirement: Links in the text

The plugin SHALL leave links in the text as they are and SHALL NOT recognize anything inside them:
wikilinks (`[[Note]]`, `[[Note#Heading|alias]]`), Markdown links (`[text](target)`, whatever the
target) and addresses with a scheme (`https://…`, `obsidian://…`). The text before, between and
after links SHALL be parsed as usual. A deadline keyword SHALL NOT take a date from inside a link.
Text that is not a complete link, such as an unclosed `[[`, SHALL be parsed as usual.

#### Scenario: Date inside a wikilink
- **GIVEN** English is enabled
- **WHEN** the user enters `Call [[Plan 12/9 review|plan]]`
- **THEN** the title is `Call [[Plan 12/9 review|plan]]` and no date is set

#### Scenario: Keywords around a wikilink
- **GIVEN** English is enabled and today is 2026-12-05
- **WHEN** the user enters `Call [[Plan 12/9 review|plan]] tomorrow 3pm #work`
- **THEN** the title is `Call [[Plan 12/9 review|plan]]`, the date 2026-12-06, the time 15:00 and the tag `work`

#### Scenario: Markdown link
- **GIVEN** English is enabled and today is 2026-12-05
- **WHEN** the user enters `Read [the urgent 12/9 report](https://example.com/a) tomorrow`
- **THEN** the title is `Read [the urgent 12/9 report](https://example.com/a)`, the date 2026-12-06 and the task is not urgent

#### Scenario: Web address
- **GIVEN** English is enabled and today is 2026-12-05
- **WHEN** the user enters `Read https://example.com/2026-12-09/#today tomorrow`
- **THEN** the title is `Read https://example.com/2026-12-09/#today`, the date 2026-12-06 and there are no tags

#### Scenario: Tag inside a link
- **WHEN** the user enters `Read [[Notes #work|the notes]] #home`
- **THEN** the title is `Read [[Notes #work|the notes]]` and the only tag is `home`

#### Scenario: Deadline keyword next to a link
- **GIVEN** English is enabled and today is 2026-12-05
- **WHEN** the user enters `Finish by [[12/9 notes]] by friday`
- **THEN** the title is `Finish by [[12/9 notes]]` and the deadline 2026-12-11

#### Scenario: Unclosed wikilink
- **GIVEN** today is 2026-12-05
- **WHEN** the user enters `Call [[Plan 12/9 review`
- **THEN** the title is `Call [[Plan review` and the date 2026-12-09
