// 输入框自动补全：基于 Obsidian 原生 AbstractInputSuggest（标签补全等）
import { AbstractInputSuggest, App } from "obsidian";
import { TaskStore } from "./store";

const TAG_SEPARATOR = /[\s,，]/;

/** Obsidian 内部的候选列表对象（未公开的 API，仅用到这两个方法） */
interface SuggestChooser {
  setSuggestions(values: unknown[]): void;
  addMessage(text: string): HTMLElement;
}

export class TagSuggest extends AbstractInputSuggest<string> {
  private isOpen = false;
  private lastSelectEvent: Event | null = null;
  /** 本次查询是否有内容（为空时不弹出列表；有内容但无匹配时显示占位提示） */
  private hasQuery = false;
  /** 列表当前显示的是「无匹配标签」占位提示，而非候选项 */
  private showingEmpty = false;

  /**
   * @param multi true：输入框可含多个标签（新建弹窗），补全光标处的标签；false：一次一个标签（详情抽屉），选中即通过 onPick 添加
   * @param exclude 不再建议的标签（已添加的标签）
   */
  constructor(
    app: App,
    private inputEl: HTMLInputElement,
    private store: TaskStore,
    private opts: { multi: boolean; exclude?: () => string[]; onPick?: (tag: string) => void }
  ) {
    super(app, inputEl);
    this.limit = 20;
    this.passEnterThroughWhenEmpty();
  }

  /**
   * 仅显示占位提示时没有可选的候选项：Enter 不应被列表吞掉，而应按原样提交（新建弹窗）
   * 或添加输入的新标签（详情抽屉）。列表的 Enter 处理函数总是返回 false，Obsidian 随即阻止事件传播，
   * 因此包装该函数：占位提示状态下关闭列表并返回 undefined，让按键继续传给输入框。
   */
  private passEnterThroughWhenEmpty() {
    type KeyEntry = { key: string | null; func: (ev: KeyboardEvent, ctx: unknown) => unknown };
    const keys = (this.scope as unknown as { keys?: KeyEntry[] }).keys;
    const enter = keys?.find((k) => k.key === "Enter");
    if (!enter) return;
    const orig = enter.func;
    enter.func = (ev, ctx) => {
      if (!this.showingEmpty || ev.isComposing) return orig(ev, ctx);
      this.close();
      return undefined;
    };
  }

  /** 该按键是否由候选列表处理（列表已打开，或本次按键刚选中了候选项）：此时外层不应再响应 Enter / Escape */
  consumes(ev: KeyboardEvent): boolean {
    return this.isOpen || ev.defaultPrevented || this.lastSelectEvent === ev;
  }

  /**
   * 覆盖 AbstractInputSuggest 的内部方法：无匹配时原实现会直接关闭列表，
   * 这里改为显示「无匹配标签」占位提示（Obsidian 原生 .suggestion-empty 样式）
   */
  showSuggestions(results: string[]) {
    this.showingEmpty = false;
    const chooser = (this as unknown as { suggestions?: SuggestChooser }).suggestions;
    if (results.length || !this.hasQuery || !chooser?.addMessage || !this.inputEl.isShown()) {
      (AbstractInputSuggest.prototype as unknown as { showSuggestions(r: string[]): void }).showSuggestions.call(
        this,
        results
      );
      return;
    }
    chooser.setSuggestions([]);
    chooser.addMessage(this.opts.multi ? "无匹配标签" : "无匹配标签，按 Enter 添加新标签");
    this.showingEmpty = true;
    this.open();
  }

  open() {
    super.open();
    this.isOpen = true;
    this.inputEl.addClass("is-suggesting");
  }

  close() {
    super.close();
    this.isOpen = false;
    this.showingEmpty = false;
    this.inputEl.removeClass("is-suggesting");
  }

  /** 光标所在标签片段的起止位置 */
  private currentToken(): { start: number; end: number; text: string } {
    const value = this.inputEl.value;
    if (!this.opts.multi) return { start: 0, end: value.length, text: value.trim() };
    const caret = this.inputEl.selectionStart ?? value.length;
    let start = caret;
    while (start > 0 && !TAG_SEPARATOR.test(value[start - 1])) start--;
    let end = caret;
    while (end < value.length && !TAG_SEPARATOR.test(value[end])) end++;
    return { start, end, text: value.slice(start, end) };
  }

  protected getSuggestions(): string[] {
    const raw = this.currentToken().text;
    const query = raw.replace(/^#+/, "").toLowerCase();
    // 至少输入一个字符，或单独输入「#」以列出全部标签
    this.hasQuery = !!query || raw.startsWith("#");
    if (!this.hasQuery) return [];

    const taken = new Set((this.opts.exclude?.() ?? []).map((t) => t.toLowerCase()));
    if (this.opts.multi) {
      for (const part of this.inputEl.value.split(TAG_SEPARATOR)) {
        const t = part.replace(/^#+/, "").toLowerCase();
        if (t && t !== query) taken.add(t);
      }
    }

    const prefix: string[] = [];
    const contains: string[] = [];
    for (const { tag } of this.store.allTags()) {
      const lower = tag.toLowerCase();
      if (taken.has(lower)) continue;
      if (lower.startsWith(query)) prefix.push(tag);
      else if (lower.includes(query)) contains.push(tag);
    }
    return [...prefix, ...contains];
  }

  renderSuggestion(tag: string, el: HTMLElement) {
    el.setText(`#${tag}`);
  }

  selectSuggestion(tag: string, evt: MouseEvent | KeyboardEvent) {
    this.lastSelectEvent = evt;
    if (this.opts.multi) {
      const value = this.inputEl.value;
      const { start, end } = this.currentToken();
      const rest = value.slice(end).replace(/^[\s,，]+/, "");
      const inserted = `#${tag} `;
      this.inputEl.value = value.slice(0, start) + inserted + rest;
      const caret = start + inserted.length;
      this.inputEl.setSelectionRange(caret, caret);
    } else {
      this.inputEl.value = "";
      this.opts.onPick?.(tag);
    }
    this.close();
  }
}
