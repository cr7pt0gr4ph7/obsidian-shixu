// Links of a task: notes and web pages, shown among its subtasks in the detail drawer. How each type of link looks,
// how a link is read from text, and where the links stand among the subtasks

/** A web address without a title; characters that would end the field it is in are left out */
const URL_SRC = "https?:\\/\\/[^\\s,\\[\\]<>]+";
/** What a Markdown link of a task may point to, after its scheme. The id of a mail may hold brackets (`a@[10.0.0.1]`) */
const WEB_REST_SRC = "(?:[^()\\s\\[\\]]|\\([^()\\s\\[\\]]*\\))+";
const MAIL_REST_SRC = "(?:[^()\\s<>]|\\([^()\\s<>]*\\))+";
/** A link in one of its forms; one to a mail (`[Subject](mid:…)`) is only a link as a Markdown link */
// @tg: implements:: [[openspec:task-links#Links in a task line]]
export const TASK_LINK_SRC = `(?:\\[\\[[^\\[\\]\\n]+\\]\\]|\\[[^\\[\\]\\n]*\\]\\((?:https?:\\/\\/${WEB_REST_SRC}|mid:${MAIL_REST_SRC})\\)|${URL_SRC})`;

const WHOLE_LINK_RE = new RegExp(`^${TASK_LINK_SRC}$`, "iu");
const MD_LINK_RE = /^\[([^[\]\n]*)\]\((.+)\)$/;

/** Stands for one link in masked text: an invisible character that is no whitespace and ends a #tag, as `[` does */
export const LINK_MASK = "\u2063";
/** The text of a Markdown link (may hold one more pair of brackets) and its target (`url`, `<url with spaces>`, with an optional title) */
const MD_LABEL_SRC = "\\[(?:\\\\.|[^\\[\\]\\\\\\n]|\\[[^\\[\\]\\n]*\\])*\\]";
const MD_TARGET_SRC = "\\([ \\t]*(?:<[^<>\\n]*>|(?:[^\\s()<>]|\\([^\\s()]*\\))*)(?:[ \\t]+(?:\"[^\"\\n]*\"|'[^'\\n]*'))?[ \\t]*\\)";
const MD_LINK_SRC = `${MD_LABEL_SRC}${MD_TARGET_SRC}`;
/** Any link in running text: a wikilink, a Markdown link to anything, or an address with any scheme (also `obsidian://`) */
const LINK_IN_TEXT_RE = new RegExp(
  `\\[\\[[^\\[\\]\\n]+\\]\\]|${MD_LINK_SRC}|\\b[a-z][a-z0-9+.-]*:\\/\\/[^\\s\\[\\]<>]+|${LINK_MASK}`,
  "gi"
);

/**
 * `text` with every link replaced by one character, so that what reads words from it cannot see into a link, and a
 * function that puts the links back. The masked text may lose words, but its links must keep their order; a link taken
 * out of it is taken out of `links` too.
 */
// @tg: implements:: [[openspec:quick-add-parsing#Links in the text]]
export function maskLinks(text: string): { masked: string; links: string[]; unmask: (s: string) => string } {
  const links: string[] = [];
  // The mask character itself is masked too, so one that was typed does not shift the links
  const masked = text.replace(LINK_IN_TEXT_RE, (link) => {
    links.push(link);
    return LINK_MASK;
  });
  return {
    masked,
    links,
    unmask: (s) => {
      let i = 0;
      return s.replaceAll(LINK_MASK, () => links[i++] ?? "");
    },
  };
}

/** The parts of a link in a task line: the text in a wikilink, a whole Markdown link, or the scheme and the rest of an address up to a comma */
const LINK_PARTS_RE = new RegExp(`\\[\\[([^\\[\\]\\n]*[^\\s\\[\\]][^\\[\\]\\n]*)\\]\\]|(${MD_LINK_SRC})|\\b([a-z][a-z0-9+.-]*:\\/\\/)([^\\s,\\[\\]<>]+)|\u2064`, "gi");
/** A Markdown link that can be a link of a task, in its parts */
const MD_TASK_LINK_RE = new RegExp(`^\\[([^\\[\\]\\n]*)\\]\\((?:(https?:\\/\\/)(${WEB_REST_SRC})|(mid:)(${MAIL_REST_SRC}))\\)$`, "i");
const HIDDEN_RE = /\[\u2064!(\d+)\u2064\]|\u2064(\d+)\u2064/g;

/**
 * `text` with the inside of every link hidden, and a function that puts it back into any part of the text. Unlike with
 * `maskLinks`, a link keeps its form (`[[…]]`, `[…](https://…)`, `https://…`), so it can still be read as the value of a
 * field or an emoji. A Markdown link that can't be such a value becomes a pair of brackets. Equal texts get equal masks.
 */
// @tg: implements:: [[openspec:task-file-format#Links are kept whole]]
// @tg: implements:: [[decisions#Links are opaque to quick add and tags]]
export function hideInLinks(text: string): { masked: string; unmask: (s: string) => string } {
  const hidden: string[] = [];
  const index = (s: string) => (hidden.includes(s) ? hidden.indexOf(s) : hidden.push(s) - 1);
  const hide = (s: string) => `\u2064${index(s)}\u2064`;
  const masked = text.replace(LINK_PARTS_RE, (all: string, wiki?: string, md?: string, scheme?: string, address?: string) => {
    if (wiki) return `[[${hide(wiki)}]]`;
    if (scheme && address) return scheme + hide(address);
    const parts = md ? MD_TASK_LINK_RE.exec(md) : null;
    if (parts) return `[${hide(parts[1])}](${parts[2] ?? parts[4]}${hide(parts[3] ?? parts[5])})`;
    // A typed mask character is hidden too, so it is never taken for a mask
    return md ? `[\u2064!${index(md)}\u2064]` : hide(all);
  });
  return { masked, unmask: (s) => s.replace(HIDDEN_RE, (_all, md?: string, part?: string) => hidden[Number(md ?? part)]) };
}

/** The links in a field's value, in their order */
export function linksIn(value: string): string[] {
  return value.match(new RegExp(TASK_LINK_SRC, "giu")) ?? [];
}

/** What a link shows and opens: the label, and either a note's link text or a web address */
export function describeLink(target: string): { label: string; note?: string; url?: string } {
  const md = MD_LINK_RE.exec(target);
  if (md) return { label: md[1].trim() || md[2], url: md[2] };
  if (!target.startsWith("[[")) return { label: target, url: target };
  const inner = target.slice(2, -2);
  const bar = inner.indexOf("|");
  const note = (bar < 0 ? inner : inner.slice(0, bar)).trim();
  return { label: (bar < 0 ? "" : inner.slice(bar + 1).trim()) || note, note };
}

/**
 * A web address or the address of a mail (`mid:…`) with a label as a link of a task. The address stays as it is, apart from
 * characters that a Markdown link cannot hold, which are encoded
 */
// @tg: implements:: [[openspec:external-apps#Text and links from apps]]
export function linkTo(url: string, label: string): string {
  if (label === url && WHOLE_LINK_RE.test(url)) return url;
  const link = (address: string) => `[${plainLabel(label)}](${address})`;
  if (WHOLE_LINK_RE.test(link(url))) return link(url);
  return link(url.replace(/^mid:/i.test(url) ? /[()<>]/g : /[()<>[\]]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`));
}

/** Text without the characters that end a link's text */
const plainLabel = (s: string) => s.replace(/[[\]|]/g, " ").replace(/\s+/g, " ").trim();

/**
 * The link that text stands for: a link as it is, a web address with its brackets and commas encoded, text around one
 * link as that link with the text as its label, and other text as the note of that name. Null for text that names
 * nothing or holds several links
 */
// @tg: implements:: [[openspec:task-links#Adding links in the drawer]]
// @tg: implements:: [[openspec:task-links#Converting between subtasks and links]]
export function linkFromText(text: string): string | null {
  const value = text.trim().replace(/\s+/g, " ");
  if (!value) return null;
  if (/^https?:\/\/\S+$/i.test(value)) {
    const url = value.replace(/[[\],<>]/g, (c) => encodeURIComponent(c));
    return WHOLE_LINK_RE.test(url) ? url : null;
  }
  if (WHOLE_LINK_RE.test(value)) return value;
  const found = linksIn(value);
  if (found.length > 1) return null;
  if (found.length === 1) {
    const { label, note, url } = describeLink(found[0]);
    const around = plainLabel(value.replace(found[0], () => (url && !found[0].startsWith("[") ? " " : ` ${label} `)));
    if (note) return `[[${note}|${around}]]`;
    // Parentheses would end the address of a Markdown link early
    return `[${around || label}](${url!.replace(/[()]/g, (c) => (c === "(" ? "%28" : "%29"))})`;
  }
  const name = value.replace(/[[\]|#^\\]/g, " ").replace(/\s+/g, " ").trim();
  return name ? `[[${name}]]` : null;
}

/** The note a wikilink's text points to: without its alias, heading or block part */
export function goalLinkPath(link: string): string {
  return link.split("|")[0].split("#")[0].split("^")[0].trim();
}
