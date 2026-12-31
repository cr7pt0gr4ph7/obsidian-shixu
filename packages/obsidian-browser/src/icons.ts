// Icons: those registered with `addIcon`, and a set of built-in ones that `useIconSet` provides (Lucide, see lucide.ts)

const SVG = "http://www.w3.org/2000/svg";

/** The icons registered with `addIcon`: id → the content of an svg of 100 × 100 */
export const customIcons = new Map<string, string>();

/** Draws a built-in icon by its id without the prefix `lucide-`, or returns null if there is none */
export type IconSet = (id: string) => SVGSVGElement | null;
let builtIn: IconSet | null = null;
let builtInIds: () => string[] = () => [];
export function useIconSet(set: IconSet | null, ids: () => string[] = () => []) {
  builtIn = set;
  builtInIds = ids;
  drawn.clear();
}

/** Drawn once, then copied: a board shows the same few icons hundreds of times */
const drawn = new Map<string, SVGSVGElement | null>();

export function addIcon(iconId: string, svgContent: string) {
  customIcons.set(iconId, svgContent);
  drawn.delete(iconId);
}

export function removeIcon(iconId: string) {
  customIcons.delete(iconId);
  drawn.delete(iconId);
}

function draw(iconId: string): SVGSVGElement | null {
  const content = customIcons.get(iconId);
  if (content !== undefined) {
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("class", `svg-icon ${iconId}`);
    svg.innerHTML = content;
    return svg;
  }
  const name = iconId.replace(/^lucide-/, "");
  const svg = builtIn?.(name) ?? null;
  svg?.setAttribute("class", `svg-icon lucide-${name}`);
  return svg;
}

export function getIcon(iconId: string): SVGSVGElement | null {
  let svg = drawn.get(iconId);
  if (svg === undefined) drawn.set(iconId, (svg = draw(iconId)));
  return (svg?.cloneNode(true) as SVGSVGElement | undefined) ?? null;
}

export function getIconIds(): string[] {
  return [...customIcons.keys(), ...builtInIds().map((id) => `lucide-${id}`)];
}

/** Puts an icon into an element, in place of the one before; an id without an icon leaves the element without one */
export function setIcon(parent: HTMLElement, iconId: string) {
  const old = [...parent.children].find((el) => el.classList.contains("svg-icon"));
  const icon = getIcon(iconId);
  if (old && icon) old.replaceWith(icon);
  else if (icon) parent.prepend(icon);
  else old?.remove();
}

/** Obsidian shows the label of an element as its tooltip */
export function setTooltip(el: HTMLElement, tooltip: string, options?: { placement?: string }) {
  el.setAttribute("aria-label", tooltip);
  if (options?.placement) el.setAttribute("data-tooltip-position", options.placement);
}
