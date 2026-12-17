// Lightweight rendering of task notes and memos: [[wikilinks]] and a small Markdown subset
export function renderLinkedText(container: HTMLElement, text: string, onOpenLink: (link: string) => void) {
  container.empty();
  const re = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
  let lastIdx = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > lastIdx) container.appendText(text.slice(lastIdx, m.index));
    const target = m[1].trim();
    const display = (m[2] || m[1]).trim();
    const a = container.createSpan("sx-wikilink");
    a.setText(display);
    a.title = target;
    a.addEventListener("click", (ev) => {
      ev.stopPropagation();
      onOpenLink(target);
    });
    lastIdx = m.index + m[0].length;
  }
  if (lastIdx < text.length) container.appendText(text.slice(lastIdx));
}

export function renderMarkdownPreview(container: HTMLElement, md: string) {
  container.empty();
  const lines = md.split(/\r?\n/);
  let inCode = false;
  let codeLines: string[] = [];

  const appendInline = (el: HTMLElement, text: string) => {
    const re = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) {
      if (m.index > last) el.appendText(text.slice(last, m.index));
      const tok = m[0];
      if (tok.startsWith("`")) el.createEl("code", { text: tok.slice(1, -1) });
      else if (tok.startsWith("**")) el.createEl("strong", { text: tok.slice(2, -2) });
      else el.createEl("em", { text: tok.slice(1, -1) });
      last = m.index + tok.length;
    }
    if (last < text.length) el.appendText(text.slice(last));
  };

  for (const line of lines) {
    if (/^```/.test(line.trim())) {
      if (!inCode) {
        inCode = true;
        codeLines = [];
      } else {
        inCode = false;
        container.createEl("pre").createEl("code", { text: codeLines.join("\n") });
      }
      continue;
    }
    if (inCode) {
      codeLines.push(line);
      continue;
    }
    if (!line.trim()) {
      container.createDiv("sx-md-sp");
      continue;
    }
    const hm = /^(#{1,4})\s+(.+)$/.exec(line);
    if (hm) {
      const h = container.createEl(`h${hm[1].length}` as keyof HTMLElementTagNameMap);
      appendInline(h, hm[2]);
      continue;
    }
    if (/^>\s?/.test(line)) {
      const bq = container.createEl("blockquote");
      appendInline(bq, line.replace(/^>\s?/, ""));
      continue;
    }
    const tm = /^\s*-\s+\[([ xX])\]\s+(.+)$/.exec(line);
    if (tm) {
      const row = container.createDiv("sx-md-check" + (tm[1] !== " " ? " is-done" : ""));
      row.createSpan("sx-md-box").setText(tm[1] !== " " ? "☑" : "☐");
      const sp = row.createSpan();
      appendInline(sp, tm[2]);
      continue;
    }
    const lm = /^\s*[-*]\s+(.+)$/.exec(line);
    if (lm) {
      const row = container.createDiv("sx-md-li");
      row.createSpan("sx-md-bullet").setText("•");
      const sp = row.createSpan();
      appendInline(sp, lm[1]);
      continue;
    }
    const p = container.createEl("p");
    appendInline(p, line);
  }
}
