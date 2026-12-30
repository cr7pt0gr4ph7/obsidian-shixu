// The logo, in one place: the header, the footer, the favicon and the touch icon are all drawn from it.
// To change the logo, replace MARK. It is drawn in a square of 128 units with round line ends.

const MARK = `<g transform="translate(4 4)" stroke-width="10"><path d="M84.4 81.2A37 37 0 1 0 54 97H103"/><path d="M39.5 61.5l10.5 10.5L70 50"/></g>`;

const TILE = "#FFC39B";
const INK = "#1F3352";

/** The logo as SVG. `radius` rounds the corners of its tile: 0 where the system cuts the corners itself */
export function logoSvg({ size = 128, radius = 30, attributes = "" } = {}): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 128 128" fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round"${attributes && ` ${attributes}`}><rect width="128" height="128" rx="${radius}" fill="${TILE}" stroke="none"/>${MARK}</svg>`;
}
