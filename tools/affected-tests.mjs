// Runs only the tests that the changes of this branch are likely to break: `pnpm test:affected`.
// The full suite still runs on every push (.github/workflows/build.yml) and with `pnpm test`.
//
//   pnpm test:affected                    changes since the merge base with origin/v2, uncommitted ones included
//   pnpm test:affected --since HEAD       only uncommitted changes
//   pnpm test:affected --list             print the selection and don't run it
//   pnpm test:affected <file>...          as if these files had changed
//   pnpm test:affected ... -- -t "name"   everything after `--` goes to Vitest
//
// Every UI test boots the whole plugin, so Vitest's own `--changed` selects nearly all of them for any change. This uses
// the `@tg:` comments instead: a changed source file implements requirements, and the UI tests that verify one of them
// run. See "Affected tests" in lat.md/testing.md.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PLUGIN = "packages/plugin";
const UI = `${PLUGIN}/test/ui/`;
const BROWSER = "packages/obsidian-browser"; // what the UI tests have in place of Obsidian
const CODE = /\.(ts|svelte|mts|mjs|js)$/;
const TEST = /\.test\.ts$/;

const git = (...args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28 }).split("\n").filter(Boolean);
const fail = (message) => {
  console.error(message);
  process.exit(2);
};

// ---------- Arguments ----------

const argv = process.argv.slice(2);
const cut = argv.indexOf("--");
const own = cut < 0 ? argv : argv.slice(0, cut);
const vitestArgs = cut < 0 ? [] : argv.slice(cut + 1);
let since = "origin/v2";
let list = false;
const named = [];
for (let i = 0; i < own.length; i++) {
  if (own[i] === "--list") list = true;
  else if (own[i] === "--since") since = own[++i] ?? fail("--since needs a commit or branch");
  else if (own[i].startsWith("-")) fail(`Unknown option ${own[i]}`);
  else named.push(own[i]);
}

function changedFiles() {
  if (named.length)
    return named.map((f) => {
      const path = [resolve(process.env.INIT_CWD ?? process.cwd(), f), resolve(ROOT, f)].find((p) => existsSync(p));
      return path ? relative(ROOT, path) : fail(`No file ${f}`);
    });
  let base;
  try {
    [base] = git("merge-base", since, "HEAD");
  } catch {
    fail(`Can't compare with ${since}: fetch it first (git fetch origin v2), or pass --since <commit>`);
  }
  return [...new Set([...git("diff", "--name-only", "--no-renames", base), ...git("ls-files", "--others", "--exclude-standard")])];
}

// ---------- The packages and their dependencies ----------

const packages = new Map(); // folder → { name, deps }
for (const parent of ["packages", "packages/integrations", "packages/shared"])
  for (const entry of readdirSync(join(ROOT, parent))) {
    const manifest = join(ROOT, parent, entry, "package.json");
    if (!existsSync(manifest)) continue;
    const { name, dependencies, devDependencies } = JSON.parse(readFileSync(manifest, "utf8"));
    packages.set(`${parent}/${entry}`, { name, deps: Object.keys({ ...dependencies, ...devDependencies }) });
  }
const packageOf = (file) => [...packages.keys()].find((dir) => file.startsWith(`${dir}/`));

/** The package and all packages that depend on it, directly or not */
function withDependents(dir, found = new Set()) {
  if (found.has(dir)) return found;
  found.add(dir);
  for (const [other, { deps }] of packages) if (deps.includes(packages.get(dir).name)) withDependents(other, found);
  return found;
}

// ---------- Requirements in `@tg:` comments ----------

const files = [...new Set([...git("ls-files", "packages"), ...git("ls-files", "--others", "--exclude-standard", "packages")])].filter((f) => CODE.test(f) && existsSync(join(ROOT, f)));
const sources = files.filter((f) => f.includes("/src/"));
const uiTests = files.filter((f) => f.startsWith(UI) && TEST.test(f));
const texts = new Map();
const read = (f) => texts.get(f) ?? (texts.set(f, readFileSync(join(ROOT, f), "utf8")), texts.get(f));

/** Targets of the file's `implements` or `verifies` edges, without the scenario: `openspec:sidebar#Sidebar header` */
const edges = (file, type) =>
  new Set([...read(file).matchAll(new RegExp(`@tg: +${type}:: +\\[\\[([^\\]|]+)`, "g"))].map((m) => m[1].split("#").slice(0, 2).join("#")));

/** Source files that import `file`, matched by the end of the import path */
function importers(file) {
  const inPackage = file.slice(file.indexOf("/src/") + 5).replace(/(\.svelte)?\.ts$/, "$1").replace(/\/index$/, "");
  const base = inPackage.split("/").pop();
  const { name } = packages.get(packageOf(file)) ?? {};
  return sources.filter((other) => {
    if (other === file || !read(other).includes(base)) return false;
    for (const [, spec] of read(other).matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)) {
      const path = spec.replace(/\.(js|ts)$/, "").replace(/\/index$/, "");
      if (path.startsWith(".")) {
        const target = join(dirname(other), path);
        if (target === file.replace(/(\.svelte)?\.ts$/, "$1").replace(/\/index$/, "")) return true;
      } else if (path === `${name}/${inPackage}` || (path.startsWith("#") && packageOf(other) === packageOf(file) && path.slice(path.indexOf("/") + 1) === inPackage)) return true;
    }
    return false;
  });
}

/** The requirements a source file implements; for a file without any, those of the nearest files that import it */
function requirements(file) {
  const seen = new Set([file]);
  for (let level = [file]; level.length; ) {
    const found = level.flatMap((f) => [...edges(f, "implements")]);
    if (found.length) return found;
    level = [...new Set(level.flatMap(importers))].filter((f) => !seen.has(f));
    level.forEach((f) => seen.add(f));
  }
  return null;
}

// ---------- Selection ----------

const selected = new Set(); // test files, or folders whose tests all run
const reasons = [];
const select = (why, paths) => {
  reasons.push(`${why}: ${paths.length > 4 ? `${paths.length} files` : paths.map((p) => p.replace(UI, "")).join(", ") || "no UI test"}`);
  paths.forEach((p) => selected.add(p));
};
const wanted = new Set();
let everything = false;

for (const file of changedFiles()) {
  const dir = packageOf(file);
  if (/^(package\.json|pnpm-(lock|workspace)\.yaml|vitest\.config\.mts|(packages\/)?tsconfig[^/]*\.json)$/.test(file) || (dir && /^[^/]+$/.test(file.slice(dir.length + 1)) && /\.(json|mts|mjs)$/.test(file))) {
    reasons.push(`${file}: configuration, everything runs`);
    everything = true;
    continue;
  }
  if (!dir) continue; // docs, specs, tools
  if (file.startsWith(`${dir}/test/`)) {
    if (TEST.test(file)) {
      if (existsSync(join(ROOT, file))) select(file, [file]);
    } else if (dir === PLUGIN && file.startsWith(UI)) {
      // A helper of the UI tests: the tests that import it, or all for the harness that every one of them uses
      const base = file.slice(UI.length).replace(/\.ts$/, "");
      const users = uiTests.filter((t) => read(t).includes(`"./${base}"`));
      select(file, /^(harness|app|dom)$/.test(base) ? [UI] : users);
    } else if (dir === PLUGIN && /\/(setup|obsidian-stub)\.ts$/.test(file)) select(file, [`${PLUGIN}/test/`]);
    else select(file, files.filter((f) => f.startsWith(`${dir}/test/`) && TEST.test(f) && !f.startsWith(UI)));
    continue;
  }
  if (file.startsWith(`${PLUGIN}/dev/`)) select(file, [`${PLUGIN}/test/dev-page.test.ts`, `${PLUGIN}/test/demo-state.test.ts`]);
  if (!file.startsWith(`${dir}/src/`)) continue;
  // The tests of the package and of those that depend on it are quick, except the plugin's UI tests
  for (const d of withDependents(dir))
    for (const f of files) if (f.startsWith(`${d}/test/`) && TEST.test(f) && !f.startsWith(UI)) selected.add(f);
  if (!withDependents(dir).has(PLUGIN)) continue;
  if (dir === BROWSER) {
    select(file, [UI]);
    continue;
  }
  if (!CODE.test(file) || !existsSync(join(ROOT, file))) {
    // Styles, translations, deleted files: no comments to go by
    if (/\/locales\//.test(file)) select(file, [`${UI}localization.test.ts`]);
    else if (/\.scss$/.test(file)) select(file, uiTests.filter((t) => /getComputedStyle|main\.scss|\bcss\(/.test(read(t))));
    continue;
  }
  const reqs = requirements(file);
  if (!reqs) {
    select(`${file} (implements no requirement)`, []);
    continue;
  }
  reqs.forEach((r) => wanted.add(r));
  select(file, uiTests.filter((t) => [...edges(t, "verifies")].some((r) => reqs.includes(r))));
}

const paths = everything ? [] : [...selected];
if (!everything && !paths.length) {
  console.log("No tests are affected.");
  process.exit(0);
}
const ui = uiTests.filter((t) => everything || paths.some((p) => t.startsWith(p)));
for (const r of reasons) console.log(`  ${r}`);
console.log(`Affected: ${everything ? "all tests" : `${ui.length} of ${uiTests.length} UI test files and ${paths.filter((p) => !p.startsWith(UI)).length} others`}. CI runs the full suite on every push.`);
if (list) {
  if (!everything) for (const p of paths.sort()) console.log(p);
  process.exit(0);
}
const vitest = join(ROOT, "node_modules/vitest/vitest.mjs");
const { status } = spawnSync(process.execPath, [vitest, "run", ...paths, ...vitestArgs], { cwd: ROOT, stdio: "inherit" });
process.exit(status ?? 1);
