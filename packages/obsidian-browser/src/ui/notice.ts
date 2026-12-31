// Notices: messages in the corner of the page that go away by themselves or with a click
import { element, setContent } from "./element";

const DEFAULT_DURATION = 4000;

/** Screen readers read out what is added to it */
function noticeList(): HTMLElement {
  const el = element("notice-container", document.body);
  el.setAttribute("role", "status");
  return el;
}

export class Notice {
  /** The frame of the notice, and its message */
  containerEl: HTMLElement;
  messageEl: HTMLElement;
  /** The same as `messageEl`, its name before Obsidian 1.8.7 */
  noticeEl: HTMLElement;
  private timer: ReturnType<typeof setTimeout> | null = null;

  /** `duration` in ms; 0 keeps the notice until it is clicked or hidden */
  constructor(message: string | DocumentFragment, duration: number = DEFAULT_DURATION) {
    const list = document.body.querySelector(":scope > .notice-container") ?? noticeList();
    this.containerEl = element("notice", list);
    this.messageEl = this.noticeEl = element("notice-message", this.containerEl);
    this.setMessage(message);
    this.containerEl.addEventListener("click", () => this.hide());
    this.setAutoHide(duration);
  }

  setMessage(message: string | DocumentFragment): this {
    setContent(this.messageEl, message);
    return this;
  }

  /** Counts the time anew */
  setAutoHide(duration: number): this {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = duration > 0 ? setTimeout(() => this.hideUnlessRead(), duration) : null;
    return this;
  }

  /** A notice under the pointer stays a little longer */
  private hideUnlessRead() {
    if (this.containerEl.matches(":hover")) this.setAutoHide(1000);
    else this.hide();
  }

  hide() {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    const list = this.containerEl.parentElement;
    this.containerEl.remove();
    if (list && !list.childElementCount) list.remove();
  }
}
