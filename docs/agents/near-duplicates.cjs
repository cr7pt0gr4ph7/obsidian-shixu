// Finds near-duplicated code in .ts and .svelte files: runs of consecutive statements, functions and expressions that
// are equal once local names and literals are ignored. See duplicate-code.md for how to run and read it.
//
//   node near-duplicates.cjs <folder> [exact|ident|all] [minimum number of names, literals and symbols]
//
//   exact: only equal code   ident: ignore local names, literals and types, keep called functions and properties
//   all: ignore property and function names too (finds more, with more false hits)
const ts = require("typescript"),
  fs = require("fs"),
  path = require("path");
const root = process.argv[2],
  mode = process.argv[3] || "ident",
  MIN = +process.argv[4] || 30;
const files = [];
(function w(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    e.isDirectory() ? w(p) : /\.(ts|svelte)$/.test(p) && files.push(p);
  }
})(root);
const map = new Map();
function norm(node, sf) {
  const ids = new Map();
  let n = 0;
  const out = [];
  (function v(x) {
    if (ts.isTypeNode(x) && mode !== "exact") {
      return;
    }
    if (ts.isIdentifier(x)) {
      n++;
      const par = x.parent;
      const isProp =
        par &&
        ((ts.isPropertyAccessExpression(par) && par.name === x) || (ts.isPropertyAssignment(par) && par.name === x));
      if (
        mode === "exact" ||
        (mode === "ident" && isProp) ||
        (mode === "ident" && par && ts.isCallExpression(par) && par.expression === x)
      )
        out.push(x.text);
      else {
        if (!ids.has(x.text)) ids.set(x.text, ids.size);
        out.push("$" + ids.get(x.text));
      }
      return;
    }
    if (ts.isStringLiteralLike(x)) {
      n++;
      out.push(mode === "exact" ? x.text : "S");
      return;
    }
    if (ts.isNumericLiteral(x)) {
      n++;
      out.push(mode === "exact" ? x.text : "N");
      return;
    }
    out.push(x.kind);
    if (x.getChildCount(sf) === 0) {
      n++;
      return;
    }
    x.getChildren(sf).forEach(v);
    out.push(")");
  })(node);
  return [out.join(" "), n];
}
for (const f of files) {
  let s = fs.readFileSync(f, "utf8");
  if (f.endsWith(".svelte")) {
    let o = "",
      i = 0;
    const re = /(<script[^>]*>)([\s\S]*?)<\/script>/g;
    let m;
    while ((m = re.exec(s))) {
      const a = m.index + m[1].length;
      o += s.slice(i, a).replace(/[^\n]/g, " ") + m[2];
      i = a + m[2].length;
    }
    o += s.slice(i).replace(/[^\n]/g, " ");
    s = o;
  }
  const sf = ts.createSourceFile(f, s, 99, true, ts.ScriptKind.TS);
  const ln = (p) => sf.getLineAndCharacterOfPosition(p).line + 1;
  const add = (h, n, a, b) => {
    if (n < MIN) return;
    (map.get(h) || map.set(h, []).get(h)).push({ f: path.relative(root, f), a: ln(a), b: ln(b), n });
  };
  (function v(x) {
    if ((x.statements && !ts.isSourceFile(x)) || ts.isSourceFile(x)) {
      const ss = [...x.statements].filter((s) => !ts.isImportDeclaration(s));
      const ns = ss.map((s) => norm(s, sf));
      for (let i = 0; i < ss.length; i++)
        for (let j = i + 1; j < ss.length && j < i + 8; j++) {
          const [h] = [
            ss
              .slice(i, j + 1)
              .map((_, k) => ns[i + k][0])
              .join(";"),
          ];
          const cnt = ns.slice(i, j + 1).reduce((a, b) => a + b[1], 0);
          add("W" + h, cnt, ss[i].getStart(sf), ss[j].end);
        }
    }
    if (
      (ts.isFunctionLike(x) && x.body) ||
      (ts.isStatement(x) && !ts.isBlock(x) && !ts.isImportDeclaration(x)) ||
      ts.isObjectLiteralExpression(x) ||
      ts.isBinaryExpression(x) ||
      ts.isCallExpression(x)
    ) {
      let t = x;
      if (ts.isFunctionLike(x)) {
        const [h, n] = norm(x.body, sf);
        add("F" + h, n, x.getStart(sf), x.end);
      } else {
        const [h, n] = norm(t, sf);
        add("E" + h, n, x.getStart(sf), x.end);
      }
    }
    ts.forEachChild(x, v);
  })(sf);
}
let g = [...map.values()].filter((l) => l.length > 1).sort((a, b) => b[0].n * (b.length - 1) - a[0].n * (a.length - 1));
const seen = [];
const cov = (o) => seen.some((s) => s.f === o.f && s.a <= o.a && s.b >= o.b);
for (const l of g) {
  if (l.filter(cov).length >= l.length - 0) continue;
  seen.push(...l);
  console.log(
    l.length + "x",
    l[0].n,
    l
      .slice(0, 9)
      .map((o) => `${o.f}:${o.a}-${o.b}`)
      .join("  "),
  );
}
