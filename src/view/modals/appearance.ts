import { Modal, App, setIcon } from "obsidian";
import { tr } from "src/i18n";
import { TaskStore, PALETTE, LIST_ICONS } from "src/store";
import { colorName } from "./modals";

/** Shiguangxu-style: list icon and theme color customization modal (with live preview, 16 icons, 12 theme colors) */

export class ListAppearanceModal extends Modal {
  constructor(app: App, private store: TaskStore, private listName: string) {
    super(app);
  }

  onOpen() {
    this.contentEl.empty();
    this.contentEl.classList.add("sx-modal", "sx-appear-modal");
    this.titleEl.setText(tr("modal.listAppearance"));

    let selColor = this.store.colorOf(this.listName);
    let selIcon = this.store.iconOf(this.listName);


    const preview = this.contentEl.createDiv("sx-appear-preview");
    const renderPreview = () => {
      preview.empty();
      const badge = preview.createDiv("sx-appear-badge c-" + selColor);
      setIcon(badge, selIcon);
      const info = preview.createDiv("sx-appear-info");
      info.createDiv("sx-appear-name").setText(this.listName);
      info.createDiv("sx-appear-sub").setText(tr("modal.colorLabel", { color: colorName(selColor) }));
    };
    renderPreview();

    this.contentEl.createDiv("sx-appear-sec-title").setText(tr("modal.color"));
    const colorGrid = this.contentEl.createDiv("sx-appear-colors");
    const colorBtns: { c: string; el: HTMLButtonElement; }[] = [];
    for (const c of PALETTE) {
      const taken = this.store.lists.filter((l) => l.name !== this.listName && this.store.colorOf(l.name) === c).map((l) => l.name);
      const takenNames = taken.join(tr("common.listSeparator"));
      const b = colorGrid.createEl("button", {
        cls: "sx-appear-swatch c-" + c + (c === selColor ? " is-on" : ""),
        title: colorName(c) + (taken.length ? tr("modal.usedBy", { takenNames }) : ""),
      });
      b.setText(c === selColor ? "✓" : "");
      b.addEventListener("click", () => {
        selColor = c;
        for (const item of colorBtns) {
          item.el.toggleClass("is-on", item.c === selColor);
          item.el.setText(item.c === selColor ? "✓" : "");
        }
        iconGrid.className = "sx-appear-icons c-" + selColor;
        renderPreview();
      });
      colorBtns.push({ c, el: b });
    }

    this.contentEl.createDiv("sx-appear-sec-title").setText(tr("modal.icon"));
    const iconGrid = this.contentEl.createDiv("sx-appear-icons c-" + selColor);
    const iconBtns: { id: string; el: HTMLButtonElement; }[] = [];
    for (const ic of LIST_ICONS) {
      const b = iconGrid.createEl("button", {
        cls: "sx-appear-icon-btn" + (ic.id === selIcon ? " is-on" : ""),
        title: ic.label,
      });
      setIcon(b, ic.id);
      b.addEventListener("click", () => {
        selIcon = ic.id;
        for (const item of iconBtns) item.el.toggleClass("is-on", item.id === selIcon);
        renderPreview();
      });
      iconBtns.push({ id: ic.id, el: b });
    }

    const btns = this.contentEl.createDiv("sx-modal-btns");
    btns.createEl("button", { cls: "sx-btn", text: tr("common.cancel") }).addEventListener("click", () => this.close());
    btns.createEl("button", { cls: "sx-btn-primary", text: tr("modal.apply") }).addEventListener("click", () => {
      void (async () => {
        await this.store.setListAppearance(this.listName, selColor, selIcon);
        this.close();
      })();
    });
  }

  onClose() {
    this.contentEl.empty();
  }
}
