// The state behind the menu: the connection to Obsidian, today's tasks and the tasks waiting to be sent.
// No GNOME import, so it is tested in Node.
import {AdapterError, errorKind} from './adapter.js';
import {parseQueue, serializeQueue} from './queue.js';
import {localDate} from './tasks.js';

/**
 * @typedef {import('./adapter.js').Adapter} Adapter
 * @typedef {import('./adapter.js').Task} Task
 * @typedef {import('./queue.js').QueuedTask} QueuedTask
 * @typedef {'connecting' | 'online' | 'offline' | 'unpaired'} Connection
 * @typedef {'complete' | 'reopen' | 'add' | 'open'} Action
 *
 * @typedef {object} ModelOptions
 * @property {Adapter} adapter
 * @property {string} queue The stored queue
 * @property {(queue: string) => void} saveQueue
 * @property {() => string} newId
 * @property {() => void} onChange
 * @property {(action: Action) => void} onRejected Obsidian refused what the user asked for
 * @property {(text: string, connection: 'offline' | 'unpaired') => void} onWaiting A new task can't be sent for now
 */

const FIRST_RETRY_MS = 2000;
const LAST_RETRY_MS = 60000;
/** While Obsidian is starting */
const START_RETRY_MS = 1000;
const START_MS = 60000;
/** Before a task that Obsidian was too busy to take is sent again */
const BUSY_RETRY_MS = 30000;
const LONGEST_BUSY_RETRY_MS = 10 * 60 * 1000;

// @tg: implements:: [[openspec:gnome-extension#Completing tasks]]
// @tg: implements:: [[openspec:gnome-extension#Adding tasks]]
// @tg: implements:: [[openspec:gnome-extension#Connection to Obsidian]]
// @tg: implements:: [[openspec:gnome-extension#Notification about a waiting task]] {confidence: partial, note: "when it is shown"}
// @tg: implements:: [[openspec:gnome-extension#Opening a task in Obsidian]]
// @tg: implements:: [[gnome#GNOME extension#Every new task goes through the queue]]
// @tg: implements:: [[gnome#GNOME extension#Completed rows stay until the menu closes]]
export class TaskModel {
    /** @param {ModelOptions} options */
    constructor(options) {
        this._options = options;
        this._adapter = options.adapter;
        /** @type {Connection} */
        this.connection = 'connecting';
        /** @type {QueuedTask[]} */
        this.queue = parseQueue(options.queue);
        /** @type {Task[]} */
        this._tasks = [];
        /** The context that narrows the tasks in Obsidian @type {string | null} */
        this.context = null;
        /** Obsidian has more tasks than it sent */
        this.truncated = false;
        /** The list of the task added last while the menu is open @type {string | null} */
        this.addedTo = null;
        /**
         * Tasks completed or reopened since the menu was opened, by the `ref` they had in the list, with the place
         * of their row and what takes the change back
         *
         * @type {Map<string, {task: Task, index: number, undo: string | null}>}
         */
        this._completed = new Map();
        /** Refs whose change is on its way @type {Set<string>} */
        this._pending = new Set();
        /** Id of the queued task that is being sent @type {string | null} */
        this._sending = null;
        /** Id of the latest new task until it is known whether it has to wait @type {string | null} */
        this._justAdded = null;
        this._startingUntil = 0;
        this._retryDelay = FIRST_RETRY_MS;
        this._running = false;
        /** @type {(() => void) | null} */
        this._unsubscribe = null;
        /** @type {ReturnType<typeof setTimeout> | null} */
        this._retryTimer = null;
        /** @type {ReturnType<typeof setTimeout> | null} */
        this._busyTimer = null;
        /** @type {Promise<void> | null} */
        this._refreshing = null;
        this._refreshAgain = false;
    }

    start() {
        this._running = true;
        this._connect();
    }

    /** Cancels everything; the model is not used afterwards */
    stop() {
        this._running = false;
        this._disconnect();
        this._adapter.dispose();
    }

    /** Number of open tasks, or null while it is not known */
    get count() {
        if (this.connection !== 'online')
            return null;
        return this._shownTasks().filter(task => !task.closed).length;
    }

    /** The tasks as the menu shows them, those completed since it was opened included */
    get groups() {
        const tasks = this._shownTasks();
        return {overdue: tasks.filter(task => task.overdue), today: tasks.filter(task => !task.overdue)};
    }

    _shownTasks() {
        const tasks = this._tasks
            .filter(task => !this._completed.has(task.ref));
        const kept = [...this._completed].sort(([, a], [, b]) => a.index - b.index);
        for (const [ref, {task, index}] of kept)
            tasks.splice(index, 0, {...task, ref});
        return tasks;
    }

    /**
     * Try to connect at once if there is no connection. Called when the user opens the menu.
     */
    wake() {
        if (this._running && !this._unsubscribe) {
            this._retryDelay = FIRST_RETRY_MS;
            this._connect();
        }
    }

    /** Try more often for a minute, because the user is starting Obsidian */
    expectObsidian() {
        this._startingUntil = Date.now() + START_MS;
        this.wake();
    }

    /** Connect anew, after the extension was paired or its pairing was given up */
    reconnect() {
        if (!this._running)
            return;
        this._disconnect();
        this.connection = 'connecting';
        this._forgetTasks();
        this._retryDelay = FIRST_RETRY_MS;
        this._connect();
        this._changed();
    }

    /** Forget what only the open menu shows: the completed tasks and where the last new one went */
    menuClosed() {
        this.addedTo = null;
        for (const ref of this._completed.keys()) {
            if (!this._pending.has(ref))
                this._completed.delete(ref);
        }
        this._changed();
    }

    /**
     * Complete the task, or reopen it if it was completed just now.
     *
     * @param {string} ref The `ref` the task has in `groups`
     */
    async toggle(ref) {
        const index = this._shownTasks().findIndex(t => t.ref === ref);
        if (this._pending.has(ref) || index < 0)
            return;
        const task = this._shownTasks()[index];
        const before = this._completed.get(ref);
        const reopen = task.closed;
        /** @type {(newRef: string, undo: string | null) => void} */
        const show = (newRef, undo) => {
            this._completed.set(ref, {task: {...task, ref: newRef, closed: !reopen}, index, undo});
        };

        this._pending.add(ref);
        try {
            const target = before?.task.ref ?? ref;
            show(target, null);
            this._changed();
            if (reopen) {
                const {ref: newRef} = await this._adapter.reopen(target, before?.undo ?? null);
                show(newRef, null);
            } else {
                const {ref: newRef, undo} = await this._adapter.complete(target);
                show(newRef, undo);
            }
            // Otherwise it would come back as open if the menu closed before the new list arrived
            this._tasks = this._tasks.filter(t => t.ref !== ref);
            const refreshed = this._refresh();
            if (reopen) {
                await refreshed;
                this._completed.delete(ref);
            }
        } catch (error) {
            if (before)
                this._completed.set(ref, before);
            else
                this._completed.delete(ref);
            this._failed(error, reopen ? 'reopen' : 'complete');
        } finally {
            this._pending.delete(ref);
        }
        this._changed();
    }

    /**
     * Add a task. It is stored first, and sent as soon as Obsidian can be reached.
     *
     * @param {string} text
     */
    add(text) {
        text = text.trim();
        if (!text)
            return;
        this._justAdded = this._options.newId();
        this._setQueue([...this.queue, {id: this._justAdded, text, typedOn: localDate(new Date())}]);
        this._send();
        this._tellWaiting();
    }

    /** Whether tasks wait that are sent once Obsidian can be reached */
    get hasWaiting() {
        return this.queue.some(e => !e.rejected);
    }

    /** Say once that the new task has to wait. While connecting it is not known yet */
    _tellWaiting() {
        if (this.connection !== 'offline' && this.connection !== 'unpaired')
            return;
        const entry = this.queue.find(e => e.id === this._justAdded && !e.rejected);
        this._justAdded = null;
        if (entry)
            this._options.onWaiting(entry.text, this.connection);
    }

    /**
     * Take a waiting task out of the queue, for the user to change it.
     *
     * @param {string} id
     * @returns {string | null} Its text, or null if it is being sent or already gone
     */
    takeBack(id) {
        const entry = this.queue.find(e => e.id === id);
        if (!entry || id === this._sending)
            return null;
        this._setQueue(this.queue.filter(e => e !== entry));
        return entry.text;
    }

    /**
     * Show the task in Obsidian.
     *
     * @param {string} ref The `ref` the task has in `groups`
     * @returns {Promise<boolean>} False if Obsidian's window could not come to the front by itself
     */
    async open(ref) {
        try {
            return (await this._adapter.open(this._completed.get(ref)?.task.ref ?? ref)).focused;
        } catch (error) {
            this._failed(error, 'open');
            return true;
        }
    }

    _changed() {
        if (this._running)
            this._options.onChange();
    }

    /** @param {QueuedTask[]} queue */
    _setQueue(queue) {
        this.queue = queue;
        this._options.saveQueue(serializeQueue(queue));
        this._changed();
    }

    _connect() {
        this._disconnect();
        this._unsubscribe = this._adapter.subscribe({
            onOpen: () => {
                this.connection = 'online';
                this._startingUntil = 0;
                this._refresh();
                this._send();
                this._changed();
            },
            onChange: () => this._refresh(),
            onClose: error => this._lost(error),
        });
    }

    _disconnect() {
        this._unsubscribe?.();
        this._unsubscribe = null;
        if (this._retryTimer !== null)
            clearTimeout(this._retryTimer);
        this._retryTimer = null;
        if (this._busyTimer !== null)
            clearTimeout(this._busyTimer);
        this._busyTimer = null;
    }

    _forgetTasks() {
        this._tasks = [];
        this._completed.clear();
    }

    /**
     * The connection is gone: try again later, or wait for the user if the extension has to be paired first.
     *
     * @param {unknown} error
     */
    _lost(error) {
        if (!this._running)
            return;
        this._disconnect();
        this.connection = errorKind(error) === 'unpaired' ? 'unpaired' : 'offline';
        this._forgetTasks();
        if (this.connection === 'offline') {
            const starting = Date.now() < this._startingUntil;
            this._retryTimer = setTimeout(() => {
                this._retryTimer = null;
                this._connect();
            }, starting ? START_RETRY_MS : this._retryDelay);
            if (!starting)
                this._retryDelay = Math.min(this._retryDelay * 2, LAST_RETRY_MS);
        }
        this._changed();
        this._tellWaiting();
    }

    /**
     * @param {unknown} error
     * @param {Action} action
     */
    _failed(error, action) {
        if (!this._running)
            return;
        if (['rejected', 'busy'].includes(errorKind(error))) {
            this._options.onRejected(action);
            // What the user saw may be out of date
            this._refresh();
        } else {
            this._lost(error);
        }
    }

    /** Ask for the tasks; calls during a request lead to one more request after it. Resolves with the last one */
    _refresh() {
        this._refreshAgain = true;
        this._refreshing ??= this._runRefresh().finally(() => {
            this._refreshing = null;
        });
        return this._refreshing;
    }

    async _runRefresh() {
        while (this._refreshAgain && this._running && this.connection === 'online') {
            this._refreshAgain = false;
            try {
                const {tasks, context, truncated} = await this._adapter.today();
                if (!this._running || this.connection !== 'online')
                    return;
                Object.assign(this, {_tasks: tasks, context, truncated});
                // Only now: a server that accepts the connection but cannot answer is not asked every two seconds
                this._retryDelay = FIRST_RETRY_MS;
                this._changed();
            } catch (error) {
                this._lost(error);
            }
        }
    }

    /** Send the waiting tasks one after another, in the order they were typed */
    async _send() {
        if (this._sending !== null)
            return;
        for (;;) {
            const next = this.queue.find(e => !e.rejected);
            if (!next || !this._running || this.connection !== 'online')
                return;
            this._sending = next.id;
            try {
                const {list} = await this._adapter.create({id: next.id, text: next.text, typedOn: next.typedOn});
                // The task stays stored; sent again with its id, it is not added twice
                if (!this._running)
                    return;
                this.addedTo = list;
                this._setQueue(this.queue.filter(e => e.id !== next.id));
            } catch (error) {
                if (errorKind(error) === 'busy') {
                    this._sendLater(error instanceof AdapterError ? error.retryAfterMs : null);
                    return;
                }
                if (errorKind(error) === 'rejected')
                    this._setQueue(this.queue.map(e => e.id === next.id ? {...e, rejected: true} : e));
                this._failed(error, 'add');
            } finally {
                this._sending = null;
            }
        }
    }

    /** @param {number | null} delay What Obsidian asked for */
    _sendLater(delay) {
        if (!this._running || this._busyTimer !== null)
            return;
        // Obsidian is there, so a connection lost later is no news about the new task
        this._justAdded = null;
        this._busyTimer = setTimeout(() => {
            this._busyTimer = null;
            this._send();
        }, Math.min(Math.max(delay ?? BUSY_RETRY_MS, 1000), LONGEST_BUSY_RETRY_MS));
    }
}
