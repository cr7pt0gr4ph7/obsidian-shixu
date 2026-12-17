# Dead quick-add CSS

**Status: done.** After the CSS rewrite landed on `v2` (SCSS partials in `src/styles/`), the
rules were moved into `src/styles/unused/_quick-add-bar.scss`, following the rewrite's
convention for unused styles, in the same `refactor(view): remove unused quick-add code`
commit. Nothing left to do; the PR note below no longer applies. The rest of this file is
kept for reference.

The quick-add code was removed on `claude/v2-split-files` in
`refactor(view): remove unused quick-add code` (`47a5932`): `smartAdd`, `buildAddBar`
and `buildQuickAdd` were never called. Its CSS was kept on purpose because a CSS
rewrite is under way.

After the rewrite lands, check whether these rules still exist in `styles.css`, and
delete them:

- `.sx-quickadd` (the wrapper only)
- `.sx-addbar-wrap`, `.sx-addbar`, `.sx-addbar:focus-within`
- `.sx-root select.sx-addbar-list`, `.sx-root select.sx-addbar-list:hover`
- `.sx-root .sx-addbar input`
- `.sx-schedule > .sx-addbar-wrap`
- `.sx-stream-wrap > .sx-addbar-wrap`

Keep `.sx-quickadd-box` and `.sx-quickadd-ic`: the subtask input in the task detail
drawer still uses them.

## Patch

[`remove-dead-quickadd-css.patch`](remove-dead-quickadd-css.patch) removes exactly
these rules. It applies to `styles.css` as of `v2` at `cb0e066` (last changed in
`0948a39`); after the rewrite, it most likely won't apply and only serves as a
reference.

## Pull request

When the PR from `claude/v2-split-files` into `v2` is opened, add a "Follow-up" note:
the `.sx-quickadd` and `.sx-addbar*` CSS rules are no longer used by any code and can
be dropped after the CSS rewrite.
