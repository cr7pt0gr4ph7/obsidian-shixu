// What the suggestion inputs that pick something (a list, tag, goal, blocker, person or link) have in common
import { App } from "obsidian";
import type { Attachment } from "svelte/attachments";
import { isImeEvent } from "@quiet-tasks/ui-controls/ime";
import { StableInputSuggest } from "./placement";

/** At most this many suggestions are shown, unless an input has a limit of its own */
export const MAX_SUGGESTIONS = 50;

/**
 * Sent by an input whose suggestion list is open when Ctrl/Cmd+F is pressed; bubbles, `detail` is the key event. Obsidian
 * gives the key to the list's Scope instead of the view's, so the view listens for this. `preventDefault()` claims the key
 */
export const SEARCH_KEY_EVENT = "qx-search-key";

/**
 * An input that picks something from its suggestions. Enter and Escape belong to the open suggestion list, which
 * `consumes` tells; the input has the class `is-suggesting` while it is open
 */
export abstract class PickerSuggest<T> extends StableInputSuggest<T> {
  private isOpen = false;
  /** The event that picked the last suggestion */
  protected lastSelectEvent: Event | null = null;

  constructor(
    app: App,
    protected inputEl: HTMLInputElement,
    limit = MAX_SUGGESTIONS + 1
  ) {
    super(app, inputEl);
    this.limit = limit;
    this.scope.register(["Mod"], "F", (ev: KeyboardEvent) => {
      if (inputEl.dispatchEvent(new CustomEvent(SEARCH_KEY_EVENT, { bubbles: true, cancelable: true, detail: ev }))) return;
      return false;
    });
  }

  /**
   * Whether this key press is handled by the suggestion list (it is open, or this key press just picked a suggestion):
   * the outer handler should then no longer respond to Enter / Escape
   */
  consumes(ev: KeyboardEvent): boolean {
    return this.isOpen || ev.defaultPrevented || this.lastSelectEvent === ev;
  }

  open() {
    super.open();
    this.isOpen = true;
    this.inputEl.addClass("is-suggesting");
  }

  close() {
    super.close();
    this.isOpen = false;
    this.inputEl.removeClass("is-suggesting");
  }

  /** Call `onEnter` for Enter, and open the suggestions again for arrow down (e.g. after Escape closed them), while the list is closed */
  protected onKeysWhileClosed(onEnter: (ev: KeyboardEvent) => void) {
    this.inputEl.addEventListener("keydown", (ev) => {
      if (isImeEvent(ev) || this.consumes(ev)) return;
      if (ev.key === "Enter") onEnter(ev);
      else if (ev.key === "ArrowDown" && !ev.altKey && !ev.ctrlKey && !ev.metaKey) {
        ev.preventDefault();
        this.inputEl.dispatchEvent(new Event("input"));
      }
    });
  }
}

/** Gives an input the suggester that `make` builds for it, and closes it with the input; `use` gets it, then null */
export function suggester<S extends { close(): void }>(make: (el: HTMLInputElement) => S, use?: (s: S | null) => void): Attachment<HTMLInputElement> {
  return (el) => {
    const s = make(el);
    use?.(s);
    return () => {
      s.close();
      use?.(null);
    };
  };
}
