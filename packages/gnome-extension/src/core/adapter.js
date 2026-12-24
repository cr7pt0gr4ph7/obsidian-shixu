// What the extension needs from Obsidian. The interface is the only thing the rest of the extension knows about the
// connection, so a change of the protocol only changes the module that implements it.

/**
 * @typedef {object} Task
 * @property {string} ref Names the task in requests
 * @property {string} title Plain text
 * @property {boolean} closed
 * @property {boolean} overdue
 * @property {string} list The name of its list without folders
 * @property {'in-progress' | 'waiting' | null} status What an open task is shown with, null for any other status
 * @property {string | null} time HH:MM
 *
 * @typedef {object} Today
 * @property {Task[]} tasks Open tasks, overdue ones included, in the plugin's order
 * @property {string | null} context The context that narrows the tasks in Obsidian
 * @property {boolean} truncated There are more tasks than these
 *
 * @typedef {object} NewTask
 * @property {string} id Chosen by the extension; the same id is never added twice
 * @property {string} text Read by the plugin's quick add
 * @property {string} typedOn YYYY-MM-DD, the day "tomorrow" counts from
 *
 * @typedef {object} Subscription
 * @property {() => void} onOpen The connection stands
 * @property {() => void} onChange Tasks have changed; ask again
 * @property {(error: unknown) => void} onClose The connection ended or was never made; called at most once
 *
 * @typedef {object} Adapter
 * @property {() => Promise<Today>} today
 * @property {(ref: string) => Promise<{ref: string, undo: string | null}>} complete Returns what `reopen` takes
 * @property {(ref: string, undo: string | null) => Promise<{ref: string}>} reopen
 * @property {(task: NewTask) => Promise<{list: string | null}>} create Returns the list the task went to
 * @property {(ref: string) => Promise<{focused: boolean}>} open Shows the task in Obsidian
 * @property {(handlers: Subscription) => () => void} subscribe Returns a function that ends the subscription silently
 * @property {() => void} dispose Cancels everything that is still running
 */

/**
 * `offline`: Obsidian cannot be reached. `unpaired`: it does not know this extension (any more).
 * `rejected`: it answered that the request is not possible. `busy`: it could not answer the request now.
 *
 * @typedef {'offline' | 'unpaired' | 'rejected' | 'busy'} AdapterErrorKind
 */

export class AdapterError extends Error {
    /**
     * @param {AdapterErrorKind} kind
     * @param {string} [message]
     * @param {number | null} [retryAfterMs] When Obsidian wants to be asked again
     */
    constructor(kind, message = kind, retryAfterMs = null) {
        super(message);
        this.name = 'AdapterError';
        this.kind = kind;
        this.retryAfterMs = retryAfterMs;
    }
}

/**
 * @param {unknown} error
 * @returns {AdapterErrorKind}
 */
export function errorKind(error) {
    return error instanceof AdapterError ? error.kind : 'offline';
}
