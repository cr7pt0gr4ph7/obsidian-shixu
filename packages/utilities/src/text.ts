// Small helpers for strings and lists of strings

/** Text with the characters that are special in a regular expression escaped, so that it matches itself */
export const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The non-empty strings, each once, in their order */
export const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))];
