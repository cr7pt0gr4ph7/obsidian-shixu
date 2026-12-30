// Arrow keys in a palette: the grids of colors and icons in the list and context dialogs

/** Where an arrow key leads: a choice by its index, or the row in which the left or right edge was passed */
export type PaletteMove = { to: number } | { past: "left" | "right"; row: number };

/** The buttons in the first row. The number of columns is up to the stylesheet (phones have fewer), so it is read from the layout */
export function paletteColumns(buttons: readonly HTMLElement[]): number {
  const bottom = buttons[0]?.getBoundingClientRect().bottom ?? 0;
  return buttons.filter((b) => b.getBoundingClientRect().top < bottom).length || buttons.length;
}

/** What an arrow key does on choice `from` of `count` in rows of `columns`; null for another key and at the top and bottom edge */
// @tg: implements:: [[openspec:task-lists#Keyboard in the color and icon palettes]]
export function paletteMove(key: string, from: number, count: number, columns: number): PaletteMove | null {
  const row = Math.floor(from / columns);
  switch (key) {
    case "ArrowLeft":
      return from % columns ? { to: from - 1 } : { past: "left", row };
    case "ArrowRight":
      return from % columns < columns - 1 && from + 1 < count ? { to: from + 1 } : { past: "right", row };
    case "ArrowUp":
      return row ? { to: from - columns } : null;
    case "ArrowDown":
      // From above the gap of a shorter last row to its last choice
      return row < Math.floor((count - 1) / columns) ? { to: Math.min(from + columns, count - 1) } : null;
    default:
      return null;
  }
}
