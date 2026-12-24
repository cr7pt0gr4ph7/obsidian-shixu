// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { Notice } from "obsidian";
import { setLang } from "#obsidian-plugin/i18n";
import { savingNotice } from "#obsidian-plugin/savingNotice";

describe("savingNotice", () => {
  beforeEach(() => {
    setLang("en");
    Notice.instances.length = 0;
  });

  // @tg: verifies:: [[openspec:main-view#Progress indicator for slow saves#Announced to screen readers]]
  it("shows one notice that stays while busy and hides it when done", () => {
    const show = savingNotice();
    show(true);
    show(true);
    expect(Notice.instances).toHaveLength(1);
    const n = Notice.instances[0] as Notice & { duration?: number; hidden: boolean; message: string; noticeEl: { attrs: Record<string, string> } };
    expect(n.message).toBe("Saving changes to tasks…");
    expect(n.duration).toBe(0);
    expect(n.noticeEl.attrs.role).toBe("status");
    expect(n.hidden).toBe(false);
    show(false);
    expect(n.hidden).toBe(true);
    show(true);
    expect(Notice.instances).toHaveLength(2);
  });

  it("does nothing when told it is idle without a notice", () => {
    const show = savingNotice();
    show(false);
    expect(Notice.instances).toHaveLength(0);
  });
});
