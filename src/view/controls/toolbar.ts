export class ToolbarGroup {
  /**
   * Turn a group of action buttons into a toolbar: arrow keys / Home / End
   * only move focus (without triggering the button), the whole group takes
   * a single Tab stop (roving tabindex).
   */
  static init(group: HTMLElement, buttons: HTMLButtonElement[], tabStop = 0, onFocusIndex?: (index: number) => void) {
    group.setAttr("role", "toolbar");
    const setTabStop = (index: number) => buttons.forEach((b, i) => (b.tabIndex = i === index ? 0 : -1));
    setTabStop(Math.min(Math.max(tabStop, 0), buttons.length - 1));
    buttons.forEach((b, i) => b.addEventListener("focus", () => {
      setTabStop(i);
      onFocusIndex?.(i);
    })
    );
    group.addEventListener("keydown", (ev) => {
      const cur = buttons.indexOf(ev.target as HTMLButtonElement);
      if (cur < 0 || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return;
      let next: number;
      switch (ev.key) {
        case "ArrowLeft":
        case "ArrowUp":
          next = (cur - 1 + buttons.length) % buttons.length;
          break;
        case "ArrowRight":
        case "ArrowDown":
          next = (cur + 1) % buttons.length;
          break;
        case "Home":
          next = 0;
          break;
        case "End":
          next = buttons.length - 1;
          break;
        default:
          return;
      }
      ev.preventDefault();
      // Keep the outer view from treating arrow keys as moving up/down in the task list
      ev.stopPropagation();
      buttons[next].focus();
    });
  }
}
