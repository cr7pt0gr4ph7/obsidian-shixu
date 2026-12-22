# Consistency review of `v2`, December 2026

Findings of a review of the specs, the code and the UI of `v2` at commit `009c6fd`. The reports are kept as they were written,
before any fix; only file paths were adjusted.

| Report | Area |
| --- | --- |
| [A-dragdrop.md](A-dragdrop.md) | Drag and drop: targets, marks and alternatives without dragging |
| [B-actions.md](B-actions.md) | Actions across menus, drawer, keys, commands, batch bar and API |
| [C-boards.md](C-boards.md) | The boards compared: filters, search, counts, empty states |
| [D-settings-format.md](D-settings-format.md) | Settings, wording, file format, API and docs |
| [U1-boards.md](U1-boards.md) | Real Obsidian: all boards on desktop, light and dark |
| [U2-interactions.md](U2-interactions.md) | Real Obsidian: dragging, menus and keys on desktop |
| [U3-narrow-sidebar.md](U3-narrow-sidebar.md) | Real Obsidian: narrow widths, sidebar, Today panel, keyboard |

The screenshots the reports name are in [`shots/`](shots/). They show made-up data.

**[DECISIONS.md](DECISIONS.md) lists the product choices, split into resolved and remaining ones. [REMAINING.md](REMAINING.md) shows the remaining ones with pictures.**

## How to read them

- Each finding is marked `clear` (one obviously right fix) or `decision` (a product choice with options).
- The findings are leads by separate reviewers. Not all were checked a second time, and some overlap.
- Line numbers refer to `009c6fd`.
- The scratch tests named in some reports (`dd-proof`, `dd-pr118`, `cboards`) are not included.

## What became of them

The clear-cut findings were taken up in the stacked pull requests
[#125](https://github.com/cr7pt0gr4ph7/obsidian-shixu/pull/125),
[#126](https://github.com/cr7pt0gr4ph7/obsidian-shixu/pull/126),
[#127](https://github.com/cr7pt0gr4ph7/obsidian-shixu/pull/127),
[#128](https://github.com/cr7pt0gr4ph7/obsidian-shixu/pull/128),
[#129](https://github.com/cr7pt0gr4ph7/obsidian-shixu/pull/129) and
[#130](https://github.com/cr7pt0gr4ph7/obsidian-shixu/pull/130).
The reports don't track the state of single findings: check the current code before working on one. The state of those marked `decision` is in [DECISIONS.md](DECISIONS.md).
