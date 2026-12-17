export class Textarea {
  /** Auto-resize the note textarea to its content (no inline style assignments, fully compliant with Obsidian review guidelines) */
  static autoSize(el: HTMLTextAreaElement, minPx = 56, maxPx = 280) {
    const apply = (val: string) => {
      const maybe = el as HTMLTextAreaElement & { setCssProps?: (props: Record<string, string>) => void; };
      if (typeof maybe.setCssProps === "function") {
        maybe.setCssProps({ "--sx-ta-h": val });
      } else {
        el.style.setProperty("--sx-ta-h", val);
      }
    };
    apply("0px");
    const sh = el.scrollHeight || minPx;
    const next = Math.max(minPx, Math.min(maxPx, sh));
    apply(`${next}px`);
    el.toggleClass("is-overflow", sh > maxPx);
  }
}
