// The rows of settings and their controls
import { setIcon, setTooltip } from "../icons";
import { element, setContent } from "./element";

export class BaseComponent {
  disabled = false;
  then(cb: (component: this) => unknown): this {
    cb(this);
    return this;
  }
  setDisabled(disabled: boolean): this {
    this.disabled = disabled;
    return this;
  }
}

export abstract class ValueComponent<T> extends BaseComponent {
  protected changeCallback: ((value: T) => unknown) | null = null;
  abstract getValue(): T;
  abstract setValue(value: T): this;
  onChange(callback: (value: T) => unknown): this {
    this.changeCallback = callback;
    return this;
  }
  protected onChanged() {
    void this.changeCallback?.(this.getValue());
  }
}

class AbstractTextComponent<E extends HTMLInputElement | HTMLTextAreaElement> extends ValueComponent<string> {
  constructor(public inputEl: E) {
    super();
    inputEl.spellcheck = false;
    inputEl.addEventListener("input", () => this.onChanged());
  }
  setDisabled(disabled: boolean): this {
    this.inputEl.disabled = disabled;
    return super.setDisabled(disabled);
  }
  getValue() {
    return this.inputEl.value;
  }
  setValue(value: string): this {
    this.inputEl.value = value;
    return this;
  }
  setPlaceholder(placeholder: string): this {
    this.inputEl.placeholder = placeholder;
    return this;
  }
}

export class TextComponent extends AbstractTextComponent<HTMLInputElement> {
  constructor(containerEl: HTMLElement) {
    super(element("", containerEl, "input"));
    this.inputEl.type = "text";
  }
}

export class TextAreaComponent extends AbstractTextComponent<HTMLTextAreaElement> {
  constructor(containerEl: HTMLElement) {
    super(element("", containerEl, "textarea"));
  }
}

export class SearchComponent extends AbstractTextComponent<HTMLInputElement> {
  constructor(containerEl: HTMLElement) {
    super(element("", element("search-input-container", containerEl), "input"));
    // The browser draws the button that empties the field
    this.inputEl.type = "search";
  }
}

export class DropdownComponent extends ValueComponent<string> {
  selectEl: HTMLSelectElement;
  constructor(containerEl: HTMLElement) {
    super();
    this.selectEl = element("dropdown", containerEl, "select");
    this.selectEl.addEventListener("change", () => this.onChanged());
  }
  setDisabled(disabled: boolean): this {
    this.selectEl.disabled = disabled;
    return super.setDisabled(disabled);
  }
  addOption(value: string, display: string): this {
    const option = element("", this.selectEl, "option");
    option.value = value;
    option.textContent = display;
    return this;
  }
  addOptions(options: Record<string, string>): this {
    for (const [value, display] of Object.entries(options)) this.addOption(value, display);
    return this;
  }
  getValue() {
    return this.selectEl.value;
  }
  setValue(value: string): this {
    this.selectEl.value = value;
    return this;
  }
}

/** A switch: a checkbox in a frame that is drawn as the switch */
export class ToggleComponent extends ValueComponent<boolean> {
  toggleEl: HTMLElement;
  private inputEl: HTMLInputElement;
  constructor(containerEl: HTMLElement) {
    super();
    this.toggleEl = element("checkbox-container", containerEl, "label");
    this.inputEl = element("", this.toggleEl, "input");
    this.inputEl.type = "checkbox";
    this.inputEl.addEventListener("change", () => {
      this.toggleEl.classList.toggle("is-enabled", this.inputEl.checked);
      this.onChanged();
    });
  }
  setDisabled(disabled: boolean): this {
    this.inputEl.disabled = disabled;
    this.toggleEl.classList.toggle("is-disabled", disabled);
    return super.setDisabled(disabled);
  }
  getValue() {
    return this.inputEl.checked;
  }
  setValue(on: boolean): this {
    this.inputEl.checked = on;
    this.toggleEl.classList.toggle("is-enabled", on);
    return this;
  }
  setTooltip(tooltip: string): this {
    setTooltip(this.toggleEl, tooltip);
    return this;
  }
}

export class SliderComponent extends ValueComponent<number> {
  sliderEl: HTMLInputElement;
  constructor(containerEl: HTMLElement) {
    super();
    this.sliderEl = element("slider", containerEl, "input");
    this.sliderEl.type = "range";
    this.sliderEl.addEventListener("change", () => this.onChanged());
  }
  setDisabled(disabled: boolean): this {
    this.sliderEl.disabled = disabled;
    return super.setDisabled(disabled);
  }
  setLimits(min: number | null, max: number | null, step: number | "any"): this {
    Object.assign(this.sliderEl, { min: min ?? "", max: max ?? "", step });
    return this;
  }
  getValue() {
    return this.sliderEl.valueAsNumber;
  }
  setValue(value: number): this {
    this.sliderEl.value = String(value);
    this.sliderEl.dispatchEvent(new Event("input"));
    return this;
  }
  /** Shows the value next to the slider */
  setDynamicTooltip(): this {
    const valueEl = element("slider-value", null, "span");
    this.sliderEl.before(valueEl);
    const show = () => (valueEl.textContent = this.sliderEl.value);
    this.sliderEl.addEventListener("input", show);
    show();
    return this;
  }
}

/** Colors as #rrggbb */
export class ColorComponent extends ValueComponent<string> {
  colorPickerEl: HTMLInputElement;
  constructor(containerEl: HTMLElement) {
    super();
    this.colorPickerEl = element("", containerEl, "input");
    this.colorPickerEl.type = "color";
    this.colorPickerEl.addEventListener("change", () => this.onChanged());
  }
  setDisabled(disabled: boolean): this {
    this.colorPickerEl.disabled = disabled;
    return super.setDisabled(disabled);
  }
  getValue() {
    return this.colorPickerEl.value;
  }
  setValue(value: string): this {
    this.colorPickerEl.value = value;
    return this;
  }
}

export class ButtonComponent extends BaseComponent {
  buttonEl: HTMLButtonElement;
  private callback: ((ev: MouseEvent) => unknown) | null = null;
  constructor(containerEl: HTMLElement) {
    super();
    this.buttonEl = element("", containerEl, "button");
    this.buttonEl.addEventListener("click", (ev) => void this.callback?.(ev));
  }
  setDisabled(disabled: boolean): this {
    this.buttonEl.disabled = disabled;
    return super.setDisabled(disabled);
  }
  setButtonText(text: string): this {
    this.buttonEl.textContent = text;
    return this;
  }
  setIcon(icon: string): this {
    setIcon(this.buttonEl, icon);
    return this;
  }
  setTooltip(tooltip: string): this {
    setTooltip(this.buttonEl, tooltip);
    return this;
  }
  setClass(cls: string): this {
    this.buttonEl.classList.add(cls);
    return this;
  }
  setCta(): this {
    return this.setClass("mod-cta");
  }
  removeCta(): this {
    this.buttonEl.classList.remove("mod-cta");
    return this;
  }
  setWarning(): this {
    return this.setClass("mod-warning");
  }
  onClick(callback: (ev: MouseEvent) => unknown): this {
    this.callback = callback;
    return this;
  }
}

export class ExtraButtonComponent extends BaseComponent {
  extraSettingsEl: HTMLElement;
  private callback: (() => unknown) | null = null;
  constructor(containerEl: HTMLElement) {
    super();
    this.extraSettingsEl = element("clickable-icon extra-setting-button", containerEl, "button");
    this.setIcon("lucide-settings");
    this.extraSettingsEl.addEventListener("click", () => {
      if (!this.disabled) void this.callback?.();
    });
  }
  setDisabled(disabled: boolean): this {
    this.extraSettingsEl.classList.toggle("is-disabled", disabled);
    return super.setDisabled(disabled);
  }
  setIcon(icon: string): this {
    setIcon(this.extraSettingsEl, icon);
    return this;
  }
  setTooltip(tooltip: string): this {
    setTooltip(this.extraSettingsEl, tooltip);
    return this;
  }
  onClick(callback: () => unknown): this {
    this.callback = callback;
    return this;
  }
}

export class Setting {
  settingEl: HTMLElement;
  infoEl: HTMLElement;
  nameEl: HTMLElement;
  descEl: HTMLElement;
  controlEl: HTMLElement;
  components: BaseComponent[] = [];

  constructor(containerEl: HTMLElement) {
    this.settingEl = element("setting-item", containerEl);
    this.infoEl = element("setting-item-info", this.settingEl);
    this.nameEl = element("setting-item-name", this.infoEl);
    this.descEl = element("setting-item-description", this.infoEl);
    this.controlEl = element("setting-item-control", this.settingEl);
  }

  setName(name: string | DocumentFragment): this {
    setContent(this.nameEl, name);
    return this;
  }
  setDesc(desc: string | DocumentFragment): this {
    setContent(this.descEl, desc);
    return this;
  }
  setHeading(): this {
    return this.setClass("setting-item-heading");
  }
  setClass(cls: string): this {
    this.settingEl.classList.add(cls);
    return this;
  }
  setTooltip(tooltip: string): this {
    setTooltip(this.nameEl, tooltip);
    return this;
  }
  setDisabled(disabled: boolean): this {
    this.settingEl.classList.toggle("is-disabled", disabled);
    for (const c of this.components) c.setDisabled(disabled);
    return this;
  }
  then(cb: (setting: this) => unknown): this {
    cb(this);
    return this;
  }
  clear(): this {
    this.controlEl.replaceChildren();
    this.components = [];
    return this;
  }

  addComponent<C extends BaseComponent>(make: (el: HTMLElement) => C): this {
    this.components.push(make(this.controlEl));
    return this;
  }
  private add<C extends BaseComponent>(Type: new (el: HTMLElement) => C, cb: (component: C) => unknown): this {
    const component = new Type(this.controlEl);
    this.components.push(component);
    cb(component);
    return this;
  }
  addText(cb: (component: TextComponent) => unknown): this {
    return this.add(TextComponent, cb);
  }
  addTextArea(cb: (component: TextAreaComponent) => unknown): this {
    return this.add(TextAreaComponent, cb);
  }
  addSearch(cb: (component: SearchComponent) => unknown): this {
    return this.add(SearchComponent, cb);
  }
  addDropdown(cb: (component: DropdownComponent) => unknown): this {
    return this.add(DropdownComponent, cb);
  }
  addToggle(cb: (component: ToggleComponent) => unknown): this {
    return this.add(ToggleComponent, cb);
  }
  addSlider(cb: (component: SliderComponent) => unknown): this {
    return this.add(SliderComponent, cb);
  }
  addColorPicker(cb: (component: ColorComponent) => unknown): this {
    return this.add(ColorComponent, cb);
  }
  addButton(cb: (component: ButtonComponent) => unknown): this {
    return this.add(ButtonComponent, cb);
  }
  addExtraButton(cb: (component: ExtraButtonComponent) => unknown): this {
    return this.add(ExtraButtonComponent, cb);
  }
}
