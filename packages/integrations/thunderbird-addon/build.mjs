// Builds the add-on into dist/addon (to load as a temporary add-on) and packs the same files into an .xpi.
import esbuild from "esbuild";
import { zipSync } from "fflate";
import fs from "node:fs";
import path from "node:path";

const OUT = "dist/addon";
const { version } = JSON.parse(fs.readFileSync("package.json", "utf8"));

fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync("static", OUT, { recursive: true });

// The version is kept in package.json only
// @tg: implements:: [[openspec:thunderbird-extension#Permissions]] {note: "they are listed in static/manifest.json"}
const manifest = JSON.parse(fs.readFileSync("static/manifest.json", "utf8"));
fs.writeFileSync(`${OUT}/manifest.json`, JSON.stringify({ ...manifest, version }, null, 2) + "\n");

// Not minified: reviewers of addons.thunderbird.net read the packed code
await esbuild.build({
  entryPoints: ["src/background.ts", "src/connectDialog.ts", "src/popup.ts", "src/settings.ts"],
  bundle: true,
  format: "iife",
  target: ["firefox153"],
  outdir: OUT,
  logLevel: "info",
});

const files = {};
for (const entry of fs.readdirSync(OUT, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const file = path.join(entry.parentPath, entry.name);
  // A fixed time, so that the same source gives the same file
  files[path.relative(OUT, file).split(path.sep).join("/")] = [fs.readFileSync(file), { mtime: new Date(2020, 0, 1) }];
}
const xpi = `dist/quiet-tasks-thunderbird-${version}.xpi`;
fs.writeFileSync(xpi, zipSync(files));
console.log(`[xpi] ${xpi}: ${Object.keys(files).length} files`);
