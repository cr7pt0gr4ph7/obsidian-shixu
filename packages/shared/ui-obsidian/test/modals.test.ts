import type { App } from "obsidian";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Empty from "@quiet-tasks/ui-controls/Empty.svelte";
import { ConfirmModal } from "#ui-obsidian/modals/confirm";
import { TextPromptModal } from "#ui-obsidian/modals/prompt";
import { SvelteModal } from "#ui-obsidian/modals/svelteModal";

const app = {} as App;
const button = (text: string) => [...document.querySelectorAll("button")].find((b) => b.textContent === text)!;

beforeEach(() => {
  vi.useFakeTimers();
  return () => vi.useRealTimers();
});

describe("ConfirmModal", () => {
  it("confirms with its button, which has the focus, and closes", () => {
    const onConfirm = vi.fn();
    new ConfirmModal(app, { title: "Delete list", message: "Delete it?", confirmText: "Delete", danger: true, onConfirm }).open();
    vi.runAllTimers();
    expect(document.body.textContent).toContain("Delete it?");
    expect(document.activeElement).toBe(button("Delete"));
    expect(button("Delete").getAttribute("aria-label")).toBe("Delete (Enter)");
    button("Delete").click();
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(document.body.childElementCount).toBe(0);
  });

  it("does nothing but close with Cancel, and tells the caller who asked for it", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    new ConfirmModal(app, { title: "", message: "", onConfirm, onCancel }).open();
    button("Cancel").click();
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onConfirm).not.toHaveBeenCalled();
    expect(document.body.childElementCount).toBe(0);
  });
});

describe("TextPromptModal", () => {
  const open = () => {
    const onSubmit = vi.fn();
    new TextPromptModal(app, { title: "Rename", initial: "Work", onSubmit }).open();
    const input = document.querySelector("input")!;
    const press = (init: KeyboardEventInit) => input.dispatchEvent(new KeyboardEvent("keydown", init));
    return { onSubmit, input, press };
  };

  it("submits the trimmed text with Enter", () => {
    const { onSubmit, input, press } = open();
    input.value = "  Home ";
    press({ key: "Enter" });
    expect(onSubmit).toHaveBeenCalledWith("Home");
    expect(document.querySelector("input")).toBeNull();
  });

  it("stays open for an empty text and while an input method composes", () => {
    const { onSubmit, input, press } = open();
    press({ key: "Enter", isComposing: true });
    input.value = " ";
    press({ key: "Enter" });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(document.querySelector("input")).toBe(input);
  });

  it("closes without a result with Escape", () => {
    const { onSubmit, press } = open();
    press({ key: "Escape" });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(document.querySelector("input")).toBeNull();
  });
});

describe("SvelteModal", () => {
  it("mounts its component while it is open", () => {
    class Message extends SvelteModal {
      onOpen() {
        this.mountContent(Empty, { text: "Nothing here" });
      }
    }
    const modal = new Message(app);
    modal.open();
    expect(modal.contentEl.textContent).toContain("Nothing here");
    modal.close();
    expect(modal.contentEl.childNodes).toHaveLength(0);
  });
});
