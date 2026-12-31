// What a file has around its text: a byte order mark, its line endings and whether the last line is closed. The app
// works with plain text and lines that end with \n; what it writes gets the form the file had
import { StorageError } from "./storage";

type Data = Uint8Array<ArrayBuffer>;

const hasMark = (data: Uint8Array) => data[0] === 0xef && data[1] === 0xbb && data[2] === 0xbf;

/** The text as the app sees it */
export function plainText(data: Uint8Array): string {
  return new TextDecoder().decode(data).replace(/\r\n/g, "\n");
}

/** Lines with their endings; the last one may have none */
const linesOf = (text: string) => text.match(/[^\n]*\n|[^\n]+$/g) ?? [];
const withoutEnd = (line: string) => line.replace(/\r?\n$/, "");

/**
 * The bytes that replace `before` when its text becomes `text`. Fails for a file that is no UTF-8: its other characters
 * are lost in the text, so writing it back would destroy them
 */
// @tg: implements:: [[decisions#Files keep their form]]
export function inFormOf(before: Data, text: string, path: string): Data {
  const encoder = new TextEncoder();
  if (!before.length) return encoder.encode(text);
  let old: string;
  try {
    old = new TextDecoder("utf-8", { fatal: true }).decode(before);
  } catch {
    throw new StorageError("denied", path, `Not a UTF-8 text file: ${path}`);
  }
  let next = text;
  if (old.includes("\r\n") && !text.includes("\r\n")) {
    const from = linesOf(old);
    const to = linesOf(text);
    const crlf = from.filter((line) => line.endsWith("\r\n")).length;
    const usual = crlf * 2 >= from.length ? "\r\n" : "\n";
    // The lines before and after the change stay as they are, which matters where both endings occur
    const same = (a: string, b: string) => withoutEnd(a) === withoutEnd(b);
    let head = 0;
    while (head < from.length && head < to.length && same(from[head], to[head])) head++;
    let tail = 0;
    while (tail < from.length - head && tail < to.length - head && same(from[from.length - 1 - tail], to[to.length - 1 - tail])) tail++;
    next = to
      .map((line, i) => {
        if (!line.endsWith("\n")) return line;
        const at = i < head ? i : i >= to.length - tail ? from.length - (to.length - i) : -1;
        const end = at < 0 ? usual : (/\r?\n$/.exec(from[at])?.[0] ?? usual);
        return withoutEnd(line) + end;
      })
      .join("");
  }
  if (!/\n$/.test(old) && /[^\n]\r?\n$/.test(next)) next = withoutEnd(next);
  const data = encoder.encode(next);
  if (!hasMark(before) || hasMark(data)) return data;
  const marked = new Uint8Array(data.length + 3);
  marked.set([0xef, 0xbb, 0xbf]);
  marked.set(data, 3);
  return marked;
}
