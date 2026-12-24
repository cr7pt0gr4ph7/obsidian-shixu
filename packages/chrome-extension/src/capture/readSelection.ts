/** What a frame of a page has selected */
export interface FrameSelection {
  /** With line breaks between lines and paragraphs; empty if nothing is selected */
  text: string;
  /** The parts of words cut off at the start and the end of the selection; null for text in a form field */
  cut: { before: string; after: string } | null;
  /** Whether the user was last active in this frame itself, in a frame inside it, or elsewhere */
  focus: "here" | "inside" | "elsewhere";
}

/**
 * Read the selection of the frame this runs in. Chrome sends the source of this function into the page, so it must not
 * use anything from outside itself.
 */
export function readSelection(): FrameSelection {
  const active = document.activeElement;
  const focus = !document.hasFocus() ? "elsewhere" : active && /^I?FRAME$/.test(active.tagName) ? "inside" : "here";
  if (active instanceof HTMLTextAreaElement || (active instanceof HTMLInputElement && active.type !== "password")) {
    // null for inputs without a text selection, such as checkboxes
    const { selectionStart: from, selectionEnd: to } = active;
    if (from !== null && to !== null && from < to) return { text: active.value.slice(from, to), cut: null, focus };
  }
  const selection = getSelection();
  const text = selection?.toString() ?? "";
  if (!selection?.rangeCount || !text.trim()) return { text: "", cut: null, focus };
  const range = selection.getRangeAt(0);
  const part = (node: Node, offset: number, side: "before" | "after") => {
    if (!(node instanceof Text)) return "";
    const word = side === "before" ? /[\p{L}\p{N}\p{M}]*$/u : /^[\p{L}\p{N}\p{M}]*/u;
    return word.exec(side === "before" ? node.data.slice(0, offset) : node.data.slice(offset))?.[0] ?? "";
  };
  const before = /^[\p{L}\p{N}]/u.test(text) ? part(range.startContainer, range.startOffset, "before") : "";
  const after = /[\p{L}\p{N}\p{M}]$/u.test(text) ? part(range.endContainer, range.endOffset, "after") : "";
  return { text, cut: { before, after }, focus };
}
