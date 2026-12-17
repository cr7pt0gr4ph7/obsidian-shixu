export class PillGroup {
  /**
   * Turn a group of pill buttons into a single-choice group:
   * arrow keys / Home / End / number keys change the selection,
   * only the selected pill is reachable with Tab (roving tabindex).
   */
  static init(group: HTMLElement) {
    group.setAttr("role", "radiogroup");
    group.addEventListener("keydown", (ev) => {
      const pills = Array.from(group.querySelectorAll<HTMLButtonElement>("button.sx-add-pill"));
      const cur = pills.indexOf(ev.target as HTMLButtonElement);
      if (cur < 0 || !pills.length) return;
      let next: number;
      switch (ev.key) {
        case "ArrowLeft":
        case "ArrowUp":
          next = (cur - 1 + pills.length) % pills.length;
          break;
        case "ArrowRight":
        case "ArrowDown":
          next = (cur + 1) % pills.length;
          break;
        case "Home":
          next = 0;
          break;
        case "End":
          next = pills.length - 1;
          break;
        default:
          // Number keys: 1-9 select by position from left to right; 0 selects the default (currently always the last one: "No date" / "Normal")
          if (/^[0-9]$/.test(ev.key)) {
            const n = Number(ev.key);
            next = n === 0 ? pills.length - 1 : n - 1;
            if (next >= pills.length) return;
            break;
          }
          return;
      }
      if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return;
      ev.preventDefault();
      // Keep the outer view from treating arrow keys as moving up/down in the task list
      ev.stopPropagation();
      pills[next].click();
      pills[next].focus();
    });
  }

  /**
   * Pill text: carries an invisible bold copy (see .sx-pill-label::after)
   * to reserve space at bold width, so it doesn't jitter when the selection changes.
   */
  static createLabel(pill: HTMLElement, text: string) {
    const label = pill.createSpan("sx-pill-label");
    label.setText(text);
    label.setAttr("data-text", text);
    return label;
  }

  /**
   * Sync the pill group's selected state (style + ARIA + tabindex);
   * with no selection the first pill is focusable.
   */
  static sync(pills: HTMLButtonElement[], isOn: (i: number) => boolean) {
    const states = pills.map((_, i) => isOn(i));
    const tabIdx = Math.max(0, states.indexOf(true));
    pills.forEach((el, i) => {
      el.setAttr("role", "radio");
      el.toggleClass("is-on", states[i]);
      el.setAttr("aria-checked", states[i] ? "true" : "false");
      el.tabIndex = i === tabIdx ? 0 : -1;
    });
  }
}

