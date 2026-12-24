import fs from "node:fs";
import process from "node:process";
import esbuild from "esbuild";
import sveltePlugin from "esbuild-svelte";
import { zipSync } from "fflate";

const prod = process.argv[2] === "production";
const OUT = "dist";
const json = (file) => JSON.parse(fs.readFileSync(file, "utf8"));

/** The folder that Chrome loads: everything but the scripts */
function copyFiles() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT);
  const manifest = { ...json("src/manifest.json"), version: json("package.json").version };
  fs.writeFileSync(`${OUT}/manifest.json`, JSON.stringify(manifest, null, 2));
  fs.copyFileSync("src/panel/panel.html", `${OUT}/panel.html`);
  fs.cpSync("icons", `${OUT}/icons`, { recursive: true, filter: (f) => !f.endsWith(".svg") });
  // Chrome reads the texts of the manifest from files of its own. It has no language "zh", only these two
  for (const [lang, folders] of Object.entries({ en: ["en"], zh: ["zh_CN", "zh_TW"] })) {
    const texts = Object.entries(json(`src/locales/${lang}.json`)).filter(([key]) => /^(ext|command)[A-Z]/.test(key));
    const messages = Object.fromEntries(texts.map(([key, message]) => [key, { message }]));
    for (const folder of folders) {
      fs.mkdirSync(`${OUT}/_locales/${folder}`, { recursive: true });
      fs.writeFileSync(`${OUT}/_locales/${folder}/messages.json`, JSON.stringify(messages, null, 2));
    }
  }
}

/** The file to upload to the Chrome Web Store */
function pack() {
  const files = {};
  for (const f of fs.readdirSync(OUT, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())) {
    const path = `${f.parentPath}/${f.name}`.replaceAll("\\", "/");
    files[path.slice(OUT.length + 1)] = fs.readFileSync(path);
  }
  // A fixed time, so that the same files give the same archive
  fs.writeFileSync(`${OUT}/quiet-tasks-chrome.zip`, zipSync(files, { mtime: "2020-01-01T00:00:00" }));
}

copyFiles();
const ctx = await esbuild.context({
  entryPoints: { background: "src/background.ts", panel: "src/panel/main.ts" },
  bundle: true,
  plugins: [sveltePlugin({ compilerOptions: { css: "external", dev: !prod } })],
  conditions: ["svelte", "browser"],
  mainFields: ["svelte", "browser", "module", "main"],
  format: "esm",
  target: "chrome140",
  logLevel: "info",
  sourcemap: prod ? false : "inline",
  minify: prod,
  outdir: OUT,
});
if (prod) {
  await ctx.rebuild();
  await ctx.dispose();
  pack();
} else {
  await ctx.watch();
}
