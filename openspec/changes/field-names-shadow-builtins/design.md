## Context

`buildFieldRegexes` in `src/store.ts` builds one regular expression per field from the configured
name and both built-in names of that field. `parseTaskLine` strips the important field first, then
urgent, postponed and order. A name in two fields' lists is therefore always read as the field that
is stripped first. The settings tab (`main.ts`) rejects a configured name only if it equals another
field's configured name (case-insensitive).

## Goals / Non-Goals

**Goals:**

- Every line the plugin writes is read back with the same meaning, whatever names are configured.
- Configured names keep working as they do today when they don't clash with built-in names.

**Non-Goals:**

- Changing the built-in names, the word for "yes", or the emoji shorthands.
- Rewriting existing files when a name is configured.
- Warning the user in the settings when a name shadows a built-in name (see Open Questions).

## Decisions

1. **Shadow instead of reject.** For each field, the recognized names are its configured name plus
   its built-in names, minus every name that is configured for another field (compared
   case-insensitively, as reading is case-insensitive). The configured name always wins, so what the
   plugin writes always reads back the same.
   - *Alternative:* reject a configured name that is another field's built-in name. Simpler, but it
     forbids useful names (e.g. swapping the English names, or using `urgent` for a field whose
     meaning the user defines) and would need a migration for settings that already contain such a
     name. Rejected.
2. **Only configured names shadow.** A built-in name of one field never removes a name of another
   field. Built-in names don't overlap today, so the order of stripping doesn't matter any more.
3. **Validation stays as it is.** Two fields still cannot have the same configured name, so a name
   is never recognized for two fields.

## Risks / Trade-offs

- [Existing lines change meaning] → Only when a configured name equals another field's built-in name.
  Today such lines are already misread after the plugin writes them, so the change makes the files
  match the settings.
- [The user cannot use the shadowed built-in name for its built-in field any more] → Expected: the
  user gave that name to another field.

## Open Questions

- Should the settings show a hint when a name shadows a built-in name of another field (e.g.
  "`重要` is also the built-in Chinese name of 'important'; it will be read as 'urgent'")?
