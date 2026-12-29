// The parts of the "obsidian" module that the package uses (the npm package only ships type declarations)

export const Platform = { isMobile: false, isMacOS: false };

export class Modal {
  containerEl = document.createElement("div");
  titleEl = this.containerEl.appendChild(document.createElement("div"));
  contentEl = this.containerEl.appendChild(document.createElement("div"));
  constructor(public app: unknown) {}
  open() {
    document.body.appendChild(this.containerEl);
    this.onOpen();
  }
  close() {
    this.onClose();
    this.containerEl.remove();
  }
  onOpen() {}
  onClose() {}
}

/** Opens and closes; the suggestions themselves are Obsidian's */
export class AbstractInputSuggest<T> {
  scope = { register: () => ({}) };
  limit = 100;
  constructor(
    public app: unknown,
    private readonly field: HTMLInputElement
  ) {}
  open() {}
  close() {}
  setValue(value: string) {
    this.field.value = value;
  }
  protected getSuggestions(_query: string): T[] {
    return [];
  }
}
