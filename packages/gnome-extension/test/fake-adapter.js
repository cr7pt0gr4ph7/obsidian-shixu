// Stands in for the connection in the model's tests: tasks in memory, and every way a request can fail.
import {AdapterError} from '../src/core/adapter.js';

/**
 * @typedef {import('../src/core/adapter.js').Adapter} Adapter
 * @typedef {import('../src/core/adapter.js').Task} Task
 * @typedef {import('../src/core/adapter.js').NewTask} NewTask
 * @typedef {import('../src/core/adapter.js').Subscription} Subscription
 * @typedef {import('../src/core/adapter.js').AdapterErrorKind} AdapterErrorKind
 */

/** @implements {Adapter} */
export class FakeAdapter {
    /** @param {{tasks: Task[], online?: boolean}} options */
    constructor({tasks, online = true}) {
        this.tasks = tasks;
        this.online = online;
        this.paired = true;
        /** How the next request fails @type {AdapterErrorKind | null} */
        this.failNext = null;
        /** What `reopen` was given @type {(string | null)[]} */
        this.undone = [];
        /** @type {Subscription | null} */
        this._handlers = null;
    }

    /** @param {boolean} online */
    setOnline(online) {
        this.online = online;
        if (!online)
            this._close();
    }

    /** Take the pairing away, as a user does in Obsidian */
    revoke() {
        this.paired = false;
        this._close();
    }

    /**
     * Change the tasks as another view of Obsidian would
     *
     * @param {Task[]} tasks
     */
    change(tasks) {
        this.tasks = tasks;
        this._handlers?.onChange();
    }

    async today() {
        await this._answer();
        return {tasks: this.tasks.filter(task => !task.closed).map(task => ({...task})), context: null, truncated: false};
    }

    /** @param {string} ref */
    async complete(ref) {
        return {ref: await this._setClosed(ref, true), undo: `undo ${ref}`};
    }

    /**
     * @param {string} ref
     * @param {string | null} undo
     */
    async reopen(ref, undo) {
        this.undone.push(undo);
        return {ref: await this._setClosed(ref, false)};
    }

    /** @param {NewTask} task */
    async create({text}) {
        await this._answer();
        this.change([...this.tasks, {ref: `Inbox#${text}`, title: text, list: 'Inbox', closed: false, overdue: false, time: null, status: null}]);
        return {list: 'Inbox'};
    }

    async open() {
        await this._answer();
        return {focused: true};
    }

    /** @param {Subscription} handlers */
    subscribe(handlers) {
        let active = true;
        Promise.resolve().then(() => {
            if (!active)
                return;
            if (this.online && this.paired) {
                this._handlers = handlers;
                handlers.onOpen();
            } else {
                handlers.onClose(this._error());
            }
        });
        return () => {
            active = false;
            if (this._handlers === handlers)
                this._handlers = null;
        };
    }

    dispose() {
        this._handlers = null;
    }

    _error() {
        return new AdapterError(this.online ? 'unpaired' : 'offline');
    }

    _close() {
        const handlers = this._handlers;
        this._handlers = null;
        handlers?.onClose(this._error());
    }

    async _answer() {
        await Promise.resolve();
        if (!this.online || !this.paired)
            throw this._error();
        if (this.failNext) {
            const kind = this.failNext;
            this.failNext = null;
            throw new AdapterError(kind);
        }
    }

    /**
     * @param {string} ref
     * @param {boolean} closed
     */
    async _setClosed(ref, closed) {
        await this._answer();
        const task = this.tasks.find(t => t.ref === ref);
        if (!task)
            throw new AdapterError('rejected');
        this.change(this.tasks.map(t => t === task ? {...task, closed} : t));
        return ref;
    }
}
