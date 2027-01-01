// `pnpm -C packages/integrations/app-client mock`: the mock server in a terminal, with keys for what the user would do in Obsidian
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";
import { MockServer } from "#app-client/mock/server";

const { values } = parseArgs({
  options: {
    port: { type: "string" },
    vault: { type: "string", default: "Mock vault" },
    ask: { type: "boolean", default: false },
    unfocused: { type: "boolean", default: false },
    help: { type: "boolean", default: false },
  },
});

const HELP = `Options:
  --port <n>      Listen on this port (default: the first free one from 27184 to 27193)
  --vault <name>  The name of the vault; start a second server for a second vault
  --ask           Wait for "a" or "d" when an app asks to be connected (default: allow it after a second)
  --unfocused     Answer that Obsidian's window could not be brought to the front

Commands:
  a / d   allow / refuse the app that asks to be connected
  r       disconnect all apps
  t / x   create the task of the open "New task" dialog / close it without one
  c       change something, as if the user edited a list
  n       tell that a new day has begun
  s       stop answering, as if Obsidian was closed; again to go on
  q       quit`;

if (values.help) {
  console.log(HELP);
  process.exit();
}

const mock = new MockServer({
  port: values.port === undefined ? undefined : Number(values.port),
  vault: { id: Buffer.from(values.vault).toString("hex").padEnd(16, "0").slice(0, 16), name: values.vault },
  autoApproveMs: values.ask ? undefined : 1000,
  focused: !values.unfocused,
  log: (line) => console.log(line),
});

await mock.start();
console.log(`Mock of Quiet Tasks for "${values.vault}" on http://127.0.0.1:${mock.port}/v1 ("h" for help)`);

let stopped = false;
const commands: Record<string, () => unknown> = {
  a: () => mock.approvePairing(),
  d: () => mock.denyPairing(),
  r: () => mock.revoke(),
  t: () => mock.closeCapture(true),
  x: () => mock.closeCapture(false),
  c: () => {
    mock.tasks.add({ title: `Task of ${new Date().toLocaleTimeString()}`, date: mock.today() }, null);
    mock.changed();
  },
  n: () => mock.newDay(),
  s: async () => {
    stopped = !stopped;
    await (stopped ? mock.stop() : mock.start());
    console.log(stopped ? "Stopped answering" : "Answering again");
  },
  h: () => console.log(HELP),
  q: () => process.exit(),
};

createInterface({ input: process.stdin }).on("line", async (line) => {
  try {
    await commands[line.trim()]?.();
  } catch (e) {
    console.log((e as Error).message);
  }
});
