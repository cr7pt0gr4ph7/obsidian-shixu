// Inline quick add at the bottom of a list column, with a live preview of the parsed input
import { setIcon } from "obsidian";
import { renderSmartPreview } from "../../controls/smartPreview";
import { isImeEvent } from "../../utils";
import type { ShixuViewContext } from "../context";

export function buildQuickAdd(ctx: ShixuViewContext, col: HTMLElement, listName: string) {
  const wrap = col.createDiv("sx-quickadd");
  const box = wrap.createDiv("sx-quickadd-box");
  setIcon(box.createSpan("sx-quickadd-ic"), "plus");
  const input = box.createEl("input", { type: "text", placeholder: "" });
  const preview = wrap.createDiv("sx-smart-preview");
  preview.addClass("sx-hidden");

  box.addEventListener("mousedown", (ev) => {
    if (ev.target === box) {
      ev.preventDefault();
      input.focus();
    }
  });
  input.addEventListener("input", () => renderSmartPreview(preview, input.value));
  input.addEventListener("keydown", (ev) => {
    void (async () => {
    if (isImeEvent(ev)) return;
    if (ev.key === "Enter") {
      const v = input.value.trim();
      if (!v) return;
      ctx.focusList = listName;
      await ctx.store.addTask(listName, v, undefined, ctx.activeTag ? { tags: [ctx.activeTag] } : undefined);
      input.value = "";
      preview.addClass("sx-hidden");
    } else if (ev.key === "Escape") {
      input.blur();
    }

    })();
  });
}
