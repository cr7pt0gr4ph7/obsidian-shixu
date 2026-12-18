import { Modal } from "obsidian";
import { mount, unmount, type Component } from "svelte";

/** An Obsidian modal whose content is a Svelte component: mounted into `contentEl` when it opens, unmounted when it closes */
export abstract class SvelteModal extends Modal {
  private content: ReturnType<typeof mount> | null = null;

  protected mountContent<P extends Record<string, unknown>>(component: Component<P>, props: P) {
    this.contentEl.empty();
    this.content = mount(component, { target: this.contentEl, props });
  }

  onClose() {
    if (this.content) void unmount(this.content);
    this.content = null;
    this.contentEl.empty();
  }
}
