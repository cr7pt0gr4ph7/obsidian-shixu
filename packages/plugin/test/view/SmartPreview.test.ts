// @vitest-environment jsdom
import { render } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import { setLang } from "@quiet-tasks/i18n";
import { setQuickAddLanguages } from "@quiet-tasks/task-parser/quickAdd/quickAdd";
import SmartPreview from "#obsidian-plugin/view/controls/SmartPreview.svelte";

describe("SmartPreview", () => {
  it("is hidden until the text has something recognizable", async () => {
    setLang("en");
    setQuickAddLanguages(["en"]);
    const r = render(SmartPreview, { props: { text: "" } });
    const box = r.container.querySelector(".qx-smart-preview")!;
    expect(box.classList.contains("qx-hidden")).toBe(true);
    await r.rerender({ text: "Buy milk" });
    expect(box.classList.contains("qx-hidden")).toBe(true);
    await r.rerender({ text: "Buy milk tomorrow 9am #shop" });
    expect(box.classList.contains("qx-hidden")).toBe(false);
    expect([...box.querySelectorAll(".qx-smart-chip")].map((c) => c.className.replace("qx-smart-chip ", ""))).toEqual([
      "qx-chip-date",
      "qx-chip-time",
      "qx-chip-tag",
    ]);
    expect(box.textContent).toContain("#shop");
  });
});
