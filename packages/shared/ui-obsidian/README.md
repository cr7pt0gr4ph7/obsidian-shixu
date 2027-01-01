# Interface parts for Obsidian

What the interface of Quiet Tasks shares and needs Obsidian for: dialogs, menus, shortcuts in tooltips and suggestion inputs. The package knows the interface texts and [`packages/shared/ui-controls`](../ui-controls/README.md), but not the plugin, its settings or its task store.

```ts
import { ConfirmModal } from "@quiet-tasks/ui-obsidian/modals/confirm";

new ConfirmModal(app, {
  title: "Delete list",
  message: "Delete the list and its tasks?",
  confirmText: "Delete",
  danger: true,
  onConfirm: () => remove(),
}).open();
```

**Styles** are not part of the package. The dialogs use the `qx-` classes whose rules are in [`packages/plugin/src/styles/`](../../plugin/src/styles/).

| Module | Content |
| --- | --- |
| `modals/svelteModal` | Base of a dialog whose content is a Svelte component |
| `modals/confirm` | A question with a button that confirms and one that cancels |
| `modals/prompt` | A dialog that asks for one line of text |
| `menu` | Opens menus at the pointer or a long press, adds submenus, names the keys of an entry |
| `shortcuts` | "Label (Shortcut)" for tooltips, with the hotkey a user bound to a command |
| `platform` | Settings that apply on all devices, on desktop or mobile devices only, or nowhere |
| `suggest/placement` | Suggestions whose popup keeps its place while the user types |
| `suggest/picker` | Base of the inputs that pick something from their suggestions |
| `suggest/path`, `suggest/folder` | Inputs for the path of a file or folder |
| `suggest/match` | Matches and ranks names word by word |

The tests in `test/` run without Obsidian: [`packages/obsidian-browser/`](../../obsidian-browser/README.md) takes the place of its module.
