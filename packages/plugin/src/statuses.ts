// The SVG symbols of statuses. What a status is and means lives in `@quiet-tasks/task-parser/statuses`, its labels in
// `@quiet-tasks/task-store/statusLabels`; this module passes both on, so the plugin imports statuses from one place.
export * from "@quiet-tasks/task-parser/statuses";
export * from "@quiet-tasks/task-store/statusLabels";

/** Whether a symbol is SVG text (rather than an icon name) */
export function isSvgSymbol(symbol: string): boolean {
  return /^\s*<svg[\s>]/i.test(symbol);
}

/**
 * SVG text without what could run code or load anything: scripts, `foreignObject`, event handler attributes, and
 * references to other files or addresses (`href`, `xlink:href`, `url(…)` outside the drawing's own `#ids`)
 */
// @tg: implements:: [[openspec:task-statuses#Status symbols]]
export function sanitizeSvg(svg: string): string {
  const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
  const root = doc.documentElement;
  if (!root || root.nodeName.toLowerCase() !== "svg" || root.getElementsByTagName("parsererror").length) return "";
  const walk = (el: Element) => {
    for (const child of Array.from(el.children)) {
      const name = child.localName.toLowerCase();
      if (name === "script" || name === "foreignobject" || name === "iframe" || name === "image" || (name === "use" && !isLocalRef(child))) {
        child.remove();
        continue;
      }
      walk(child);
    }
    for (const attr of Array.from(el.attributes)) {
      const n = attr.name.toLowerCase();
      const v = attr.value;
      if (n.startsWith("on")) el.removeAttribute(attr.name);
      else if ((n === "href" || n === "xlink:href" || n === "src") && !v.trim().startsWith("#")) el.removeAttribute(attr.name);
      else if (/url\(\s*['"]?\s*(?!#)/i.test(v) || /javascript:/i.test(v)) el.removeAttribute(attr.name);
    }
  };
  walk(root);
  // Styles can load files too
  for (const style of Array.from(root.getElementsByTagName("style"))) {
    if (/@import|url\(\s*['"]?\s*(?!#)/i.test(style.textContent ?? "")) style.remove();
  }
  return new XMLSerializer().serializeToString(root);
}

function isLocalRef(el: Element): boolean {
  const ref = el.getAttribute("href") ?? el.getAttribute("xlink:href") ?? "";
  return ref.trim().startsWith("#");
}
