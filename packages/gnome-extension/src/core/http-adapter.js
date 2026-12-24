// The connection to the plugin's local server.
import {AdapterError} from './adapter.js';
import {ApiError, locate, send} from './api.js';

/**
 * @typedef {import('./adapter.js').Adapter} Adapter
 * @typedef {import('./adapter.js').NewTask} NewTask
 * @typedef {import('./adapter.js').Subscription} Subscription
 * @typedef {import('./api.js').Connection} Connection
 * @typedef {import('./api.js').Platform} Platform
 */

/** After this long without a sign of the server it has to prove itself again before it gets the token */
const VERIFIED_MS = 30000;

/** Errors of the request itself: sending it again would fail again */
const REJECTED = ['invalid', 'not-found', 'unknown-list', 'ambiguous', 'undo-expired', 'idempotency-conflict', 'too-large'];

/** @param {unknown} error */
function toAdapterError(error) {
    if (!(error instanceof ApiError))
        return error;
    const kind = [401, 403].includes(error.status) ? 'unpaired' : REJECTED.includes(error.code) ? 'rejected' : 'busy';
    return new AdapterError(kind, error.message, error.retryAfterMs);
}

// @tg: implements:: [[gnome#GNOME extension#One adapter for the connection]]
/** @implements {Adapter} */
export class HttpAdapter {
    /**
     * @param {Platform} platform
     * @param {Connection | null} connection Null before the extension was paired
     */
    constructor(platform, connection) {
        this._platform = platform;
        this._connection = connection;
        this._port = connection?.port ?? 0;
        /** When the server last gave a sign, 0 if it has to prove itself first */
        this._seenAt = 0;
        /** @type {Promise<number> | null} */
        this._locating = null;
        /** The state of the plugin that `today` returned last @type {string | null} */
        this._revision = null;
    }

    /** @param {Connection | null} connection */
    setConnection(connection) {
        this._connection = connection;
        this._port = connection?.port ?? 0;
        this._seenAt = 0;
        this._locating = null;
        this._revision = null;
    }

    async today() {
        const view = await this._send('GET', '/views/today');
        this._revision = view.revision;
        return {
            /** @param {import('@quiet-tasks/app-client').Task} task */
            tasks: view.tasks.map(({id, titleText, statusType, closed, overdue, list, time}) => ({
                ref: id,
                title: titleText,
                status: statusType === 'in-progress' || statusType === 'waiting' ? statusType : null,
                closed,
                overdue,
                list: listTitle(list),
                time,
            })),
            context: view.context,
            truncated: view.truncated,
        };
    }

    /** @param {string} ref */
    async complete(ref) {
        const {task, undo} = await this._send('POST', `/tasks/${encodeURIComponent(ref)}/complete`);
        return {ref: task.id, undo};
    }

    /**
     * @param {string} ref
     * @param {string | null} undo
     */
    async reopen(ref, undo) {
        if (undo !== null) {
            try {
                // Unlike reopening, this also removes the next occurrence of a repeating task
                await this._send('POST', `/undo/${encodeURIComponent(undo)}`);
                return {ref};
            } catch (error) {
                if (!(error instanceof AdapterError && error.kind === 'rejected'))
                    throw error;
            }
        }
        const {task} = await this._send('POST', `/tasks/${encodeURIComponent(ref)}/reopen`);
        return {ref: task.id};
    }

    /** @param {NewTask} task */
    async create({id, text, typedOn}) {
        const {task} = await this._send('POST', '/tasks', {key: id, body: {text, typedOn}});
        return {list: task ? listTitle(task.list) : null};
    }

    /** @param {string} ref */
    open(ref) {
        return this._send('POST', '/open', {body: {task: ref}});
    }

    /** Give up the token, so that Obsidian forgets the extension */
    async disconnect() {
        await this._send('DELETE', '/app');
    }

    /** @param {Subscription} handlers */
    subscribe(handlers) {
        let active = true;
        let cancel = () => {};
        const follow = async () => {
            const {connection, port} = await this._verify();
            if (!active)
                return;
            let event = '';
            const stream = this._platform.stream({
                port,
                path: '/v1/events',
                headers: {Authorization: `Bearer ${connection.token}`},
                onLine: line => {
                    if (!active)
                        return;
                    this._seenAt = Date.now();
                    if (line.startsWith('event:'))
                        event = line.slice(6).trim();
                    else if (line.startsWith('data:'))
                        this._onEvent(event, line.slice(5), handlers);
                },
            });
            cancel = stream.cancel;
            const status = await stream.ended;
            this._seenAt = 0;
            throw new AdapterError([401, 403].includes(status) ? 'unpaired' : 'offline');
        };
        follow().catch(error => {
            if (active)
                handlers.onClose(error);
        });
        return () => {
            active = false;
            cancel();
        };
    }

    dispose() {
        this._platform.dispose();
    }

    /**
     * @param {string} event
     * @param {string} data
     * @param {Subscription} handlers
     */
    _onEvent(event, data, handlers) {
        if (event === 'ready')
            handlers.onOpen();
        // The extension's own changes come back as events, when the new list may have been loaded already
        else if ((event === 'change' && JSON.parse(data).revision !== this._revision) || event === 'day')
            handlers.onChange();
    }

    /**
     * Make sure that the server on the port is the one that was paired. The token must not be sent without this.
     *
     * @returns {Promise<{connection: Connection, port: number}>}
     */
    async _verify() {
        const connection = this._connection;
        if (!connection)
            throw new AdapterError('unpaired');
        if (Date.now() - this._seenAt >= VERIFIED_MS) {
            this._locating ??= this._locate(connection).finally(() => {
                this._locating = null;
            });
            return {connection, port: await this._locating};
        }
        return {connection, port: this._port};
    }

    /** @param {Connection} connection */
    async _locate(connection) {
        const port = await locate(this._platform, connection, this._port);
        if (typeof port !== 'number')
            throw new AdapterError(port ?? 'offline');
        if (connection === this._connection) {
            this._port = port;
            this._seenAt = Date.now();
        }
        return port;
    }

    /**
     * @param {string} method
     * @param {string} path
     * @param {{key?: string, body?: object}} [options]
     */
    async _send(method, path, options) {
        const {connection, port} = await this._verify();
        try {
            const answer = await send(this._platform, port, method, path, {...options, token: connection.token});
            this._seenAt = connection === this._connection ? Date.now() : 0;
            return answer;
        } catch (error) {
            if (!(error instanceof ApiError))
                this._seenAt = 0;
            throw toAdapterError(error);
        }
    }
}

/** @param {string} name */
function listTitle(name) {
    return name.slice(name.lastIndexOf('/') + 1);
}
