// Lucide, the icon set that Obsidian ships
import { icons } from "lucide";
import { useIconSet } from "./icons";

const SVG = "http://www.w3.org/2000/svg";
type Shapes = [tag: string, attributes: Record<string, string | number | undefined>][];

/** "check-circle-2" → "CheckCircle2" */
const exportName = (id: string) => id.replace(/(^|-)([a-z0-9])/g, (_, __, c: string) => c.toUpperCase());
/** "CheckCircle2" → "check-circle-2" */
const idOf = (name: string) => name.replace(/(?<=.)(?=[A-Z])|(?<=[a-z])(?<!\dx)(?=\d)/g, "-").toLowerCase();

export function useLucideIcons() {
  useIconSet(
    (id) => {
      const shapes = (icons as unknown as Record<string, Shapes>)[exportName(id)];
      if (!shapes) return null;
      const svg = document.createElementNS(SVG, "svg");
      const look = { width: 24, height: 24, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" };
      for (const [name, value] of Object.entries(look)) svg.setAttribute(name, String(value));
      for (const [tag, attributes] of shapes) {
        const shape = svg.appendChild(document.createElementNS(SVG, tag));
        for (const [name, value] of Object.entries(attributes)) if (name !== "key" && value !== undefined) shape.setAttribute(name, String(value));
      }
      return svg;
    },
    () => Object.keys(icons).map(idOf)
  );
}
