// Lists what each source file of a folder needs, from a dependency-cruiser graph. See packages.md for how to run it.
//
//   node package-candidates.cjs graph.json
//
// Files that reach the view (Svelte or src/view/) are only named. The others are listed as:
//   <file> | <direct dependencies, "t:" for types only> | <number of files it reaches> obsidian: <files that import it>
const g = JSON.parse(require("fs").readFileSync(process.argv[2], "utf8"));
const SRC = "src/";
const modules = new Map(g.modules.map((m) => [m.source, m]));
const short = (p) => p.slice(SRC.length);
const typeOnly = (d) => d.typeOnly || (d.dependencyTypes || []).includes("type-only");
const deps = (p) => modules.get(p)?.dependencies || [];

function reached(start) {
  const seen = new Set(),
    queue = [start];
  while (queue.length) {
    const p = queue.pop();
    if (seen.has(p)) continue;
    seen.add(p);
    for (const d of deps(p)) if (d.resolved.startsWith(SRC)) queue.push(d.resolved);
  }
  return [...seen];
}

const missing = new Set(g.modules.flatMap((m) => m.dependencies.filter((d) => d.couldNotResolve).map((d) => d.module)));
console.log("not followed:", [...missing].join(" "));
for (const m of g.modules) {
  if (!m.source.startsWith(SRC) || m.source.endsWith(".json")) continue;
  const all = reached(m.source);
  if (all.some((p) => p.endsWith(".svelte") || p.startsWith(SRC + "view/"))) {
    if (!m.source.startsWith(SRC + "view/")) console.log("VIEW", short(m.source));
    continue;
  }
  const direct = m.dependencies.map((d) => (typeOnly(d) ? "t:" : "") + (d.resolved.startsWith(SRC) ? short(d.resolved) : d.module));
  const obsidian = all.filter((p) => deps(p).some((d) => d.module === "obsidian")).map(short);
  console.log(`${short(m.source)} | ${direct.join(" ")} | ${all.length} obsidian: ${obsidian.length > 5 ? obsidian.length + " files" : obsidian.join(" ") || "none"}`);
}
