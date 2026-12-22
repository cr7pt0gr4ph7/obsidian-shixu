## MODIFIED Requirements

### Requirement: Tag recognition

Tags SHALL follow Obsidian's rules: `#` at the start of the text or after whitespace, followed by
the longest run of characters that are not whitespace, not General or Supplemental Punctuation
(U+2000–U+206F, U+2E00–U+2E7F) and not one of ``'!"#$%&()*+,.:;<=>?@^`{|}~[]\``. Purely numeric
tags SHALL NOT be tags. Letters of any script, digits, emoji, `_`, `-` and `/` SHALL be allowed.
A tag SHALL be recorded once per task even if it appears several times. A `#` inside a wikilink, a
Markdown link or an address with a scheme SHALL NOT start a tag, and the link SHALL stay as written.

#### Scenario: Tag ends at punctuation
- **WHEN** the plugin reads `- [ ] a #tag, more`
- **THEN** the task has the tag `tag`

#### Scenario: Unicode and nested tags
- **WHEN** the plugin reads `- [ ] a #Übung #项目/化学`
- **THEN** the task has the tags `Übung` and `项目/化学`

#### Scenario: `#` inside a word
- **WHEN** the plugin reads `- [ ] see page#3`
- **THEN** the task has no tags

#### Scenario: Duplicate tag
- **WHEN** the plugin reads `- [ ] a #x #x`
- **THEN** the task has the tag `x` once

#### Scenario: Allowed characters
- **WHEN** the plugin reads `- [ ] a #ok_go-1/b #🎉`
- **THEN** the task has the tags `ok_go-1/b` and `🎉`

#### Scenario: Numeric tag
- **WHEN** the plugin reads `- [ ] a #2026`
- **THEN** the task has no tags and `#2026` stays in the title

#### Scenario: Tag ends at General Punctuation
- **WHEN** the plugin reads `- [ ] a #tag—more`
- **THEN** the task has the tag `tag`

#### Scenario: Tag at the start
- **WHEN** the plugin reads `- [ ] #urgent call`
- **THEN** the task has the tag `urgent`

#### Scenario: `#` inside a link
- **WHEN** the plugin reads `- [ ] a [[Note #Heading]] [b #c](https://example.com) #tag`
- **THEN** the only tag is `tag` and the title is `a [[Note #Heading]] [b #c](https://example.com)`
