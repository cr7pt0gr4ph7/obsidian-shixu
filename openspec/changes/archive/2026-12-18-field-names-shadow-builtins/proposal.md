## Why

When reading a list, the plugin recognizes for each field its configured name and its built-in
English and Chinese names. The settings only reject a name that duplicates another field's
*configured* name. So a user can configure a name that is another field's built-in name, e.g. the
urgent field `重要`. The plugin then writes urgent tasks as `[重要::是]`, but reads `重要` as the
built-in name of the important field: after the next reload, every urgent task is important and no
longer urgent. The file is correct by the user's settings, and the plugin misreads it.

## What Changes

- A configured field name shadows the same built-in name of every other field: it is recognized
  only for the field it is configured for.
- Example, with the built-in names important: `important`, `重要` and urgent: `urgent`, `紧急`, and
  the configured names important: `urgent`, urgent: `other`: the plugin recognizes `[urgent::…]`,
  `[important::…]` and `[重要::…]` as important, and `[紧急::…]` and `[other::…]` as urgent.
- What a task line is written with does not change, and the settings keep rejecting a name that
  duplicates another field's configured name.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `task-file-format`: "Configurable field names" says which names are recognized for a field when a
  configured name equals a built-in name of another field.
- `settings`: "Validating field names" says that a name is rejected only when it duplicates another
  field's configured name, not its built-in names.

## Impact

- Code: `buildFieldRegexes` in `src/store.ts`, which builds the recognized names per field.
- Tests: `test/store.test.ts`, "configurable Markdown field names".
- Users' files: lines that use the shadowed built-in name for its built-in field change meaning.
  With urgent configured as `重要`, an existing `[重要::是]` written before the change as an
  important flag is now read as urgent. This is the meaning the user's own setting gives the name.
- Docs: the sentence in `README.md` about which names are recognized when reading.
