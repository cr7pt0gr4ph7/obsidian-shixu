// Textareas that grow with their content, between a minimum and maximum height
import type { Attachment } from "svelte/attachments";

/** Resize a textarea to its content, through the --sx-ta-h custom property (Obsidian's guidelines ask for no inline styles) */
export function resizeTextarea(el: HTMLTextAreaElement, minPx = 56, maxPx = 280) {
  const set = (val: string) => {
    const maybe = el as HTMLTextAreaElement & { setCssProps?: (props: Record<string, string>) => void };
    if (typeof maybe.setCssProps === "function") maybe.setCssProps({ "--sx-ta-h": val });
    else el.style.setProperty("--sx-ta-h", val);
  };
  set("0px");
  const sh = el.scrollHeight || minPx;
  set(`${Math.max(minPx, Math.min(maxPx, sh))}px`);
  el.classList.toggle("is-overflow", sh > maxPx);
}

/** Attachment: resize the textarea now, on input, and whenever `value` (the bound text) changes */
export function autoSize(minPx: number, maxPx: number, value?: string): Attachment<HTMLTextAreaElement> {
  return (el) => {
    void value;
    const resize = () => resizeTextarea(el, minPx, maxPx);
    const frame = window.requestAnimationFrame(resize);
    // A textarea in a drawer or modal only gets its final width a little later
    const timer = window.setTimeout(() => el.isConnected && resize(), 60);
    el.addEventListener("input", resize);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      el.removeEventListener("input", resize);
    };
  };
}
