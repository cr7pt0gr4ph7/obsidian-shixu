// Test helper for packages/shared/ui-controls/src/sortable.ts: jsdom has no layout, so the rows of the list get fake 30 px boxes,
// moved by their translateY() like in a browser
const ROW = 30;

function layOut(list: Element) {
  [...list.children].forEach((el, i) => {
    const row = el as HTMLElement;
    row.getBoundingClientRect = () => {
      const top = i * ROW + Number(/translateY\((-?[\d.]+)px\)/.exec(row.style.transform)?.[1] ?? 0);
      return { top, bottom: top + ROW, height: ROW, left: 0, right: 200, width: 200, x: 0, y: top, toJSON() {} } as DOMRect;
    };
  });
}

const fire = (el: Element, type: string, y: number) =>
  el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, pointerId: 1, clientY: y }));

/**
 * Drag `row` by its grip onto the slot before (or, with `after`, after) the row `target`, then release it.
 * With `cancel`, Escape is pressed before releasing. Returns the other rows' transforms by title, read before releasing.
 */
export function dragRow(row: Element, target: Element, opts: { after?: boolean; cancel?: boolean } = {}) {
  const list = row.parentElement!;
  layOut(list);
  const rows = [...list.children];
  const fromY = rows.indexOf(row) * ROW + ROW / 2;
  const toY = rows.indexOf(target) * ROW + (opts.after ? ROW * 0.75 : ROW * 0.25);
  const grip = row.querySelector(".qx-sort-grip")!;
  fire(grip, "pointerdown", fromY);
  fire(grip, "pointermove", (fromY + toY) / 2);
  fire(grip, "pointermove", toY);
  // The rows the dragged row passed, slid aside (translateY by one row) while it is held
  const slid = Object.fromEntries(
    rows.filter((r) => r !== row).map((r) => [r.querySelector<HTMLInputElement>("input[type=text]")?.value ?? "", (r as HTMLElement).style.transform])
  );
  if (opts.cancel) document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  fire(grip, "pointerup", toY);
  return { slid };
}
