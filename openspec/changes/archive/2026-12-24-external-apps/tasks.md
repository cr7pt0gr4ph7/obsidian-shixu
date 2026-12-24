## 1. Links to mails

- [x] 1.1 Read, write, show and open `[Subject](mid:…)` as a link in `packages/task-parser/src/text/links.ts` and what uses it. Verify: tests for the new
      scenarios of [[openspec:task-links#Links in a task line]] and [[openspec:task-links#Links in the drawer]], and the task syntax fixtures.

## 2. Server

- [x] 2.1 Add `@quiet-tasks/app-client` to the dependencies of `packages/plugin` and create `packages/plugin/src/features/external-apps/` with the state kept on the
      device. Verify: a test that nothing is written to `data.json`.
- [x] 2.2 Add the server: starting and stopping, ports, the checks of every request, reading and limiting bodies, errors. Verify: tests for
      [[openspec:external-apps#Local server for apps]], [[openspec:external-apps#Server ports]], [[openspec:external-apps#No access for web pages]],
      [[openspec:external-apps#Text and links from apps]] and [[openspec:external-apps#Stability of the interface]].
- [x] 2.3 Add `hello`, pairing with its dialog, tokens and disconnecting. Verify: tests for [[openspec:external-apps#Recognizing the server]],
      [[openspec:external-apps#Connecting an app]] and [[openspec:external-apps#Connected apps]].
- [x] 2.4 Add info, lists, views and the conversion of tasks with their ids. Verify: tests for [[openspec:external-apps#Vault and lists for apps]],
      [[openspec:external-apps#Views for apps]] and [[openspec:external-apps#Tasks for apps]]; one compares the view `today` with the Today panel.
- [x] 2.5 Add keys, captures with their queue, and adding tasks. Verify: tests for [[openspec:external-apps#Repeated requests of an app]],
      [[openspec:external-apps#Capturing from an app]] and [[openspec:external-apps#Adding a task from an app]].
- [x] 2.6 Add completing, reopening, undo, `open` and the focus of the window. Verify: tests for [[openspec:external-apps#Closing tasks from an app]] and
      [[openspec:external-apps#Showing something from an app]].
- [x] 2.7 Add the change stream. Verify: tests for [[openspec:external-apps#Change stream for apps]].
- [x] 2.8 Run `conformanceTests` of `@quiet-tasks/app-client/conformance` against the plugin's server in its unit tests. Verify: all pass without changes to
      the suite; a change to the contract is made in `packages/app-client`, the mock server and `docs/external-apps-api.md` together.

## 3. Settings and texts

- [x] 3.1 Add the group "External apps". Verify: tests for [[openspec:settings#External apps settings]].
- [x] 3.2 Add the English and Chinese texts. Verify: the locale test finds no missing key.
- [x] 3.3 Run `npm run check`, `npm run build` and `npm test`. All pass, and the built `main.js` requires `http` only inside the function that starts the server.

## 4. Check in Obsidian

- [x] 4.1 In a test vault run the conformance tests against real Obsidian. Verify: all pass.
- [x] 4.2 Send a capture while Obsidian's window is minimized and while it is behind another. Verify: the dialog is in front, or `focused` is false.
- [x] 4.3 Leave the window hidden for ten minutes with a stream open. Verify: the longest silence is below 90 seconds and a change arrives within two.
- [x] 4.4 Click a mail link with Thunderbird installed. Verify: the mail opens. Tested on Linux with Thunderbird 153 and 162: from a
      note with Thunderbird running and closed, from the task's details with Thunderbird running. Not on Windows and macOS.
- [x] 4.5 Load the plugin in Obsidian's mobile emulation (`app.emulateMobile(true)`). Verify: it loads, without the settings group.

## 5. Traceability and docs

- [x] 5.1 Annotate the code that implements each requirement listed in the proposal with
      `@tg: implements:: [[openspec:<capability>#<Requirement>]]`.
- [x] 5.2 Annotate the test of each scenario with
      `@tg: verifies:: [[openspec:<capability>#<Requirement>#<Scenario>]]` above the test call.
- [x] 5.3 Record the design's decisions 2 and 4 to 9 in `lat.md/decisions.md` as `Decision` sections with `motivated_by` edges, and add `constrains`
      edges from the constraints above to the requirements they bind.
- [x] 5.4 Describe the plugin's side in [[external-apps]], the settings group in `settings.md`, mail links in `data-model.md` and the new folder in
      `architecture.md`; add `external-apps` to the `openspec:` frontmatter of `external-apps.md`.
- [x] 5.5 Describe "Allow external apps" in `README.md`, with a link to `docs/external-apps-api.md`.
- [x] 5.6 Run `tg check`, `tg ontology check` and `tg trace external-apps --gaps` and close every gap they report.
