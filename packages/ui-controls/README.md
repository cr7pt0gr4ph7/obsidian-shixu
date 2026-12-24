# Controls

The controls that the views of Quiet Tasks share: Svelte components and attachments. They depend on Svelte only, neither on Obsidian nor on the interface texts or other packages. Texts, tooltips and shortcuts are props.

```svelte
<script lang="ts">
  import PillGroup from "@quiet-tasks/ui-controls/PillGroup.svelte";

  let selected = $state(0);
</script>

<PillGroup pills={[{ label: "Today" }, { label: "No date" }]} {selected} onSelect={(i) => (selected = i)} />
```

**Icons** are drawn by the host. Call `setIconRenderer((el, name) => …)` once before a component is mounted; the plugin sets Obsidian's `setIcon`.

**Styles** are not part of the package. The components use the `qx-` classes whose rules are in [`packages/plugin/src/styles/`](../plugin/src/styles/).

| Module | Content |
| --- | --- |
| `attach` | Attachments for icons, tooltips, long presses, held buttons and drawers closed by a swipe; `setIconRenderer` |
| `touch` | Whether the pointer is a finger, swipes that close a drawer, reduced motion, vibration |
| `popover` | Places popovers next to their button and closes them on a press outside |
| `keys` | Enter and Space on elements with the role of a button; the text a key press types |
| `ime` | Whether a key press belongs to an input method |
| `autoSize` | Text areas that grow with their text |
| `middleEllipsis` | Shortens a text in the middle |
| `sortable` | Lists reordered by dragging or with the keyboard |
| `PillGroup` | Pill buttons with a single choice |
| `CollapseToggle` | A heading that collapses its section |
| `Empty` | The message of an empty view |

The tests are in `test/`; the tests of the plugin use the controls in their views.
