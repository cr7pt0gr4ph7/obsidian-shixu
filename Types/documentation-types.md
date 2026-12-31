---
tgs: "0.4"
edgeTypes:
  documents:
    description: This part of the documentation explains the requirement to its readers. The counterpart of implements, for text instead of code.
    from: Section
    to: Requirement
    properties:
      confidence: {values: [full, partial], description: partial when only part of the requirement is explained.}
      note: text
---
# Documentation Ontology

The project's own edge type for documentation. `documents` complements `implements` from `code-types.md`: code `implements` a requirement, a test `verifies` it, and a part of the documentation `documents` it.

The edge starts at a section, or at an element with an `id` inside one, whatever the type of its file, and ends at a Requirement. Code can't be its source: a comment that explains code isn't documentation of the requirement. `confidence` means the same as on `implements`.

How to use it is in `lat.md/code-ontology.md`, so edit both together. It has a file of its own because `tg upgrade` may rewrite the ones that `tg` ships.
