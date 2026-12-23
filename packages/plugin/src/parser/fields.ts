// Inline fields (`[name::value]`) in running text: finding them, and hiding them from what reads words or attributes

/** The start of a field: a name that is not blank, without brackets, `::` or a line break, and the `::` after it */
const FIELD_START_RE = /\[(?=[ \t]*[^\s[\]:])(?:(?!::)[^[\]\n])+::/y;

/** What stands for a field in masked text: still a pair of brackets, so the text around it is read as before */
const maskOf = (i: number) => `[\u2063${i}\u2063]`;
const MASK_RE = /\[\u2063(\d+)\u2063\]/g;

/** The index after the field that starts at `at`, or -1 when none does. Brackets in the value count in pairs */
function fieldEnd(text: string, at: number): number {
  FIELD_START_RE.lastIndex = at;
  if (!FIELD_START_RE.test(text)) return -1;
  let depth = 1;
  for (let i = FIELD_START_RE.lastIndex; i < text.length && text[i] !== "\n"; i++) {
    if (text[i] === "[") depth++;
    else if (text[i] === "]" && --depth === 0) return i + 1;
  }
  return -1;
}

/**
 * `text` with every inline field replaced by a placeholder, so that nothing is read from inside it, and a function that
 * puts the fields back as they were written. A field `visible` accepts stays as it is, and so do links that match
 * `links`: `[[a::b]]` holds no field. A field inside another one belongs to the outer one.
 */
// @tg: implements:: [[openspec:quick-add-parsing#Inline fields in the text]]
// @tg: implements:: [[openspec:task-file-format#Unknown fields are kept whole]]
// @tg: implements:: [[decisions#Unread inline fields are opaque]]
export function maskFields(
  text: string,
  opts: { visible?: (field: string) => boolean; links?: RegExp } = {}
): { masked: string; unmask: (s: string) => string } {
  if (!text.includes("::")) return { masked: text, unmask: (s) => s };
  const fields: string[] = [];
  const linkAt = new Map([...(opts.links ? text.matchAll(opts.links) : [])].map((m) => [m.index, m[0].length]));
  let masked = "";
  let from = 0;
  for (let i = text.indexOf("["); i >= 0; i = text.indexOf("[", i)) {
    const link = linkAt.get(i);
    const end = link ? i + link : fieldEnd(text, i);
    if (end < 0) {
      i++;
      continue;
    }
    const field = text.slice(i, end);
    if (!link && !opts.visible?.(field)) {
      masked += text.slice(from, i) + maskOf(fields.length);
      fields.push(field);
      from = end;
    }
    i = end;
  }
  masked += text.slice(from);
  return { masked, unmask: (s) => s.replace(MASK_RE, (whole, i: string) => fields[Number(i)] ?? whole) };
}
