<script lang="ts">
  import { onMount, tick } from "svelte";
  import { LIMITS } from "@quiet-tasks/app-client";
  import { ChevronRight, Plus, Settings as Gear } from "lucide";
  import { BackendError, type ConnectionState, type ListChoice, type PanelTask, type Subscription, type TaskBackend, type TaskView, type ViewChoice, type WaitingTask } from "#chrome-extension/backend/backend";
  import type { Storage } from "@quiet-tasks/webextension-client/storage";
  import { tr } from "#chrome-extension/i18n";
  import { ask, WAITING_CHANGED } from "#chrome-extension/messages";
  import Connect from "./Connect.svelte";
  import Icon from "./Icon.svelte";
  import Settings from "./Settings.svelte";
  import TaskRow from "./TaskRow.svelte";
  import Waiting from "./Waiting.svelte";

  interface Props {
    backend: TaskBackend;
    storage: Storage;
    showSettings?: boolean;
  }

  let { backend, storage, showSettings = false }: Props = $props();

  // svelte-ignore state_referenced_locally
  let settings = $state(showSettings);
  let connection: ConnectionState = $state("connecting");
  // @tg: implements:: [[openspec:chrome-extension#Starting Obsidian]]
  let vault: { name: string; openUrl: string } | null = $state(null);
  let lists: ListChoice[] = $state([]);
  /** Name of the shown list; empty for today */
  let list = $state("");
  let view: TaskView | null = $state.raw(null);
  let waiting: WaitingTask[] = $state([]);
  let busy: string[] = $state([]);
  let message = $state("");
  /** Tasks completed here, the last one at the end. A completed one leaves the open tasks at once, so its row cannot take it back */
  let completions: { id: string; title: string }[] = $state([]);
  const last = $derived(completions.at(-1));
  let showClosed = $state(false);
  let subscription: Subscription | undefined;
  let starting: ReturnType<typeof setInterval> | undefined;
  let rows: HTMLElement | undefined = $state();

  const VIEW = "view";
  const choice = $derived<ViewChoice>(list ? { kind: "list", list } : { kind: "today" });

  let loads = 0;
  let shown = 0;
  async function load() {
    const current = ++loads;
    try {
      const names = await backend.lists();
      // The list may have been deleted or renamed
      if (list && !names.some((l) => l.name === list)) list = "";
      const loaded = await backend.view(choice);
      // A later request may have been answered first
      if (current < shown) return;
      shown = current;
      [lists, view] = [names, loaded];
    } catch (e) {
      // `subscribe` tells about a lost connection
      if (!(e instanceof BackendError)) throw e;
    }
  }

  const loadWaiting = async () => {
    waiting = await ask({ type: "waiting" });
  };

  // @tg: implements:: [[openspec:chrome-extension#Tasks in the side panel]]
  onMount(() => {
    let closed = false;
    const start = async () => {
      list = (await storage.get<string>(VIEW)) ?? "";
      if (closed) return;
      subscription = backend.subscribe({
        onChange: load,
        onState: async (s) => {
          connection = s;
          if (s === "connected") clearInterval(starting);
          if (s === "unpaired") completions = [];
          vault = await backend.vault();
          if (s === "connected") await Promise.all([load(), ask({ type: "flush" })]);
        },
      });
    };
    const onMessage = (m: unknown) => {
      if (m !== WAITING_CHANGED) return;
      // What it says is about an earlier attempt
      message = "";
      void loadWaiting();
    };
    chrome.runtime.onMessage.addListener(onMessage);
    void loadWaiting();
    void start();
    return () => {
      closed = true;
      subscription?.close();
      clearInterval(starting);
      chrome.runtime.onMessage.removeListener(onMessage);
    };
  });

  /** Obsidian takes some seconds to start: try more often than usual for a minute */
  function awaitObsidian() {
    clearInterval(starting);
    let tries = 60;
    starting = setInterval(() => (tries-- ? subscription?.retry() : clearInterval(starting)), 1000);
  }

  async function show(name: string) {
    list = name;
    message = "";
    await Promise.all([storage.set(VIEW, name), load()]);
  }

  // @tg: implements:: [[openspec:chrome-extension#Complete and reopen]]
  async function toggle({ id, title, status }: { id: string; title: string; status: PanelTask["status"] }) {
    if (busy.includes(id)) return;
    const buttons = () => [...(rows?.querySelectorAll<HTMLElement>("li button") ?? [])];
    const at = buttons().indexOf(document.activeElement as HTMLElement);
    // "Undo" changes only when the task is not busy any more, so that a click on it always counts
    const without = (id: string) => () => completions.filter((c) => c.id !== id);
    let after = () => completions;
    message = "";
    busy.push(id);
    try {
      if (status === "open") {
        const done = await backend.complete(id);
        after = () => [...without(done)(), { id: done, title }];
      } else {
        await backend.reopen(id);
        after = without(id);
      }
    } catch (e) {
      if (!(e instanceof BackendError)) throw e;
      if (e.reason === "refused") {
        message = tr("taskFailed");
        after = without(id);
      }
    } finally {
      await load();
      busy = busy.filter((b) => b !== id);
      completions = after();
      await tick();
      // The button went away with the focus: go on with the row that took its place, or with the first after "Undo"
      const left = buttons();
      if (document.activeElement === document.body) left[Math.min(Math.max(at, 0), left.length - 1)]?.focus();
    }
  }

  async function capture() {
    message = "";
    const { id } = await chrome.windows.getCurrent();
    const answer = await ask({ type: "capture", windowId: id! });
    message = answer === "sent" ? tr("sent") : answer === "no-access" ? tr("noAccess") : answer === "failed" ? tr("saveFailed") : "";
  }

  async function discard(key: string) {
    await ask({ type: "discard", key });
    await loadWaiting();
  }
</script>

{#snippet row(task: PanelTask)}
  <TaskRow {task} today={view!.today} hideList={!!list} busy={busy.includes(task.id)} onToggle={() => toggle(task)} />
{/snippet}

<svelte:document onvisibilitychange={() => document.visibilityState === "visible" && subscription?.retry()} />

<main>
  {#if settings}
    <Settings {backend} {storage} {connection} vault={vault?.name ?? null} onBack={() => (settings = false)} />
  {:else}
    <header>
      {#if connection === "connected"}
        <select aria-label={tr("view")} value={list} onchange={(e) => show(e.currentTarget.value)}>
          <option value="">{tr("today")}</option>
          {#each lists as { name, title } (name)}<option value={name}>{title}</option>{/each}
        </select>
      {:else}
        <h1>Quiet Tasks</h1>
      {/if}
      <button class="icon-button" aria-label={tr("newFromPage")} title={tr("newFromPage")} onclick={capture}><Icon icon={Plus} /></button>
      <button class="icon-button" aria-label={tr("settings")} title={tr("settings")} onclick={() => (settings = true)}><Icon icon={Gear} /></button>
    </header>

    <p class="message" role="status">{message}</p>

    <!-- @tg: implements:: [[chrome#Undo for a completed task]] -->
    <div class="undo" role="status">
      {#if last && connection === "connected"}
        <span title={last.title}>{tr("justCompleted", { title: last.title })}</span>
        <button class="button" onclick={() => toggle({ ...last, status: "done" })}>{tr("undo")}</button>
      {/if}
    </div>

    {#if waiting.length}<Waiting tasks={waiting} onDiscard={discard} />{/if}

    {#if connection === "unpaired"}
      <Connect {backend} />
    {:else if connection === "unreachable"}
      <section class="card stopped">
        <h2>{tr("unreachableTitle")}</h2>
        <p>{tr("unreachableText")}</p>
        <!-- A plain link: Chrome opens other apps from it without an empty tab -->
        <a class="button primary" href={vault?.openUrl ?? "obsidian://open"} onclick={awaitObsidian}>{tr("startObsidian")}</a>
        <p class="hint">{tr("unreachableHint")}</p>
      </section>
    {:else if !view}
      <p class="hint">{tr("loading")}</p>
    {:else}
      {#if !list && view.progress.total}
        <div class="progress">
          <progress value={view.progress.done} max={view.progress.total} aria-label={tr("progress", view.progress)}></progress>
          <span>{tr("progress", view.progress)}</span>
        </div>
      {/if}
      {#if view.context}<p class="hint">{tr("context", { name: view.context })}</p>{/if}
      <div class="tasks" bind:this={rows}>
        {#if view.open.length}
          <ul class="card">
            {#each view.open as task (task.id)}{@render row(task)}{/each}
          </ul>
        {:else}
          <p class="hint none">{tr("noTasks")}</p>
        {/if}
        {#if view.closed.length}
          <h2>
            <button class="fold" aria-expanded={showClosed} onclick={() => (showClosed = !showClosed)}>
              <Icon icon={ChevronRight} size={14} />
              {tr("completed", { count: view.closed.length })}
            </button>
          </h2>
          {#if showClosed}
            <ul class="card">
              {#each view.closed as task (task.id)}{@render row(task)}{/each}
            </ul>
          {/if}
        {/if}
        {#if view.truncated}<p class="hint">{tr("truncated", { count: LIMITS.tasks })}</p>{/if}
      </div>
    {/if}
  {/if}
</main>

<style>
  main {
    display: grid;
    gap: 10px;
    max-width: 640px;
    margin: 0 auto;
    padding: 12px;
  }

  header {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  h1,
  select {
    flex: 1;
    min-width: 0;
    font-size: 16px;
    font-weight: 600;
  }

  select {
    padding: 4px;
    border: 0;
    border-radius: 6px;
    background: var(--canvas);
  }

  select:hover {
    background: var(--hover);
  }

  .message {
    padding: 8px 10px;
    border-radius: 8px;
    background: var(--hover);
  }

  .undo {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .undo span {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* Not `display: none`, which would keep screen readers from telling a new message */
  .message:empty,
  .undo:not(:has(span)) {
    align-self: start;
    margin-bottom: -10px;
    padding: 0;
  }

  .stopped {
    display: grid;
    gap: 10px;
    justify-items: start;
    padding: 16px;
  }

  .stopped h2 {
    font-size: 15px;
  }

  .hint {
    color: var(--meta);
  }

  .none {
    padding: 24px;
    text-align: center;
  }

  .progress {
    display: flex;
    align-items: center;
    gap: 10px;
    color: var(--meta);
    font-size: 11.5px;
  }

  progress {
    flex: 1;
    height: 5px;
    appearance: none;
  }

  progress::-webkit-progress-bar {
    border-radius: 3px;
    background: var(--line);
  }

  progress::-webkit-progress-value {
    border-radius: 3px;
    background: var(--primary);
  }

  .tasks {
    display: grid;
    gap: 10px;
  }

  .tasks h2 {
    font-size: 12px;
  }

  .fold {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 4px;
    border-radius: 4px;
    color: var(--meta);
    font-weight: 600;
  }

  .fold :global(svg) {
    transition: transform 0.15s;
  }

  .fold[aria-expanded="true"] :global(svg) {
    transform: rotate(90deg);
  }

  @media (prefers-reduced-motion: reduce) {
    .fold :global(svg) {
      transition: none;
    }
  }
</style>
