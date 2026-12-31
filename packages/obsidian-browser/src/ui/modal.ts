// Dialogs. The keys and the focus are the dialog's until it closes; then the focus goes back to where it was
import { setIcon, setTooltip } from "../icons";
import { focusableIn, keymap, Scope } from "../keymap";
import { Platform } from "../platform";
import { texts } from "../texts";
import { element, setContent } from "./element";
import { closeOpenMenu } from "./menu";

/** For the ids of the titles, which name the dialogs */
let count = 0;

export class Modal {
  containerEl: HTMLElement;
  bgEl: HTMLElement;
  modalEl: HTMLElement;
  headerEl: HTMLElement;
  titleEl: HTMLElement;
  contentEl: HTMLElement;
  scope = new Scope();
  shouldRestoreSelection = true;
  /** Whether opening the dialog puts the focus on its first control */
  hasInitialInputFocus = true;
  private isOpen = false;
  private focusBefore: HTMLElement | null = null;
  private closeCallback: (() => unknown) | null = null;

  constructor(public app: any) {
    this.containerEl = element("modal-container mod-dim");
    this.bgEl = element("modal-bg", this.containerEl);
    this.modalEl = element("modal", this.containerEl);
    this.modalEl.setAttribute("role", "dialog");
    this.modalEl.setAttribute("aria-modal", "true");
    const closeEl = element("modal-close-button clickable-icon", this.modalEl, "button");
    closeEl.type = "button";
    setIcon(closeEl, "x");
    setTooltip(closeEl, texts.close);
    this.headerEl = element("modal-header", this.modalEl);
    this.titleEl = element("modal-title", this.headerEl);
    this.titleEl.id = `modal-title-${++count}`;
    this.modalEl.setAttribute("aria-labelledby", this.titleEl.id);
    this.contentEl = element("modal-content", this.modalEl);
    closeEl.addEventListener("click", () => this.close());
    this.bgEl.addEventListener("click", (ev) => {
      if (!ev.defaultPrevented) this.close();
    });
    this.scope.setTabFocusContainerEl(this.containerEl);
    // Returns nothing: the elements in the dialog may use the key as well
    this.scope.register([], "Escape", (ev) => this.onEscapeKey(ev));
  }

  open() {
    if (this.isOpen) return;
    this.isOpen = true;
    closeOpenMenu();
    const active = document.activeElement;
    this.focusBefore = this.shouldRestoreSelection && active instanceof HTMLElement && active !== document.body ? active : null;
    if (active instanceof HTMLElement) active.blur();
    keymap.pushScope(this.scope);
    document.body.append(this.containerEl);
    this.onOpen();
    if (Platform.hasPhysicalKeyboard && this.hasInitialInputFocus && this.isOpen && !this.containerEl.contains(document.activeElement))
      this.firstControl()?.focus({ preventScroll: true });
  }

  /** The first control in the dialog; the button that closes it only if there is no other */
  private firstControl(): HTMLElement | undefined {
    const all = focusableIn(this.modalEl);
    return all.find((el) => !el.classList.contains("modal-close-button")) ?? all[0];
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    keymap.popScope(this.scope);
    this.containerEl.remove();
    this.onClose();
    this.closeCallback?.();
    const before = this.focusBefore;
    this.focusBefore = null;
    // Closing may have put the focus somewhere on purpose, or opened another dialog
    const active = document.activeElement;
    if (before?.isConnected && (!active || active === document.body)) before.focus({ preventScroll: true });
  }

  onOpen(): void | Promise<void> {}
  onClose() {}
  onEscapeKey(ev: KeyboardEvent) {
    if (ev.defaultPrevented) return;
    ev.preventDefault();
    this.close();
  }

  setTitle(title: string): this {
    this.titleEl.textContent = title;
    return this;
  }
  setContent(content: string | DocumentFragment): this {
    setContent(this.contentEl, content);
    return this;
  }
  setCloseCallback(callback: () => unknown): this {
    this.closeCallback = callback;
    return this;
  }
}
