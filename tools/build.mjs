// Checks the types of all packages and bundles the plugin and the apps, as many steps at a time as there are processors:
// `npm run build`. With --check, only the checks: `npm run check`. A package takes part with its scripts `check` and
// `bundle`; `npm run build -w <package>` does the same for one package.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const checkOnly = process.argv.includes("--check");
const json = (file) => JSON.parse(fs.readFileSync(file, "utf8"));

/** The folders of the workspace; every pattern in package.json is a folder or ends in `/*` */
const packages = json(path.join(root, "package.json")).workspaces.flatMap((pattern) => {
  if (!pattern.endsWith("/*")) return [pattern];
  const parent = pattern.slice(0, -2);
  return fs.readdirSync(path.join(root, parent)).map((name) => `${parent}/${name}`);
}).filter((dir) => fs.existsSync(path.join(root, dir, "package.json")));

/** Packages that `tsc -b` checks. One run checks them all: two at once would write the same declarations */
const projects = [];
const steps = [];
for (const dir of packages) {
  const { check, bundle } = json(path.join(root, dir, "package.json")).scripts ?? {};
  const commands = (check ?? "").split(" && ");
  if (commands[0] === "tsc -b") {
    projects.push(dir);
    commands.shift();
  }
  const rest = commands.join(" && ");
  if (rest) steps.push({ name: `${dir}: check`, dir, command: rest });
  if (bundle && !checkOnly) steps.push({ name: `${dir}: bundle`, dir, command: bundle });
}
if (projects.length) steps.unshift({ name: "tsc -b", dir: ".", command: `tsc -b ${projects.join(" ")}` });

/** Runs a step as npm would, without the time npm needs to start. Its output is shown at once when it ends */
function run({ name, dir, command }) {
  const start = performance.now();
  const cwd = path.join(root, dir);
  const bin = [cwd, root].map((folder) => path.join(folder, "node_modules", ".bin"));
  const pathKey = Object.keys(process.env).find((key) => key.toUpperCase() === "PATH") ?? "PATH";
  const env = { ...process.env, [pathKey]: [...bin, process.env[pathKey]].join(path.delimiter) };
  return new Promise((resolve) => {
    const output = [];
    const child = spawn(command, { cwd, env, shell: true, stdio: ["ignore", "pipe", "pipe"] });
    child.stdout.on("data", (data) => output.push(data));
    child.stderr.on("data", (data) => output.push(data));
    child.on("error", (error) => output.push(Buffer.from(`${error}\n`)));
    child.on("close", (code) => {
      const seconds = ((performance.now() - start) / 1000).toFixed(1);
      console.log(`${code === 0 ? "✓" : "✗"} ${name} (${seconds} s)`);
      process.stdout.write(Buffer.concat(output));
      resolve(code === 0);
    });
  });
}

const failed = [];
const queue = [...steps];
await Promise.all(Array.from({ length: os.availableParallelism() }, async () => {
  for (let step = queue.shift(); step; step = queue.shift()) if (!(await run(step))) failed.push(step.name);
}));
if (failed.length) {
  console.error(`\nFailed: ${failed.join(", ")}`);
  process.exitCode = 1;
}
