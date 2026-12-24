// New tasks that Obsidian has not confirmed yet. They are kept as JSON in the settings, so they survive a logout.

/**
 * @typedef {import('./adapter.js').NewTask & {rejected?: boolean}} QueuedTask
 */

/**
 * Read the stored queue. Entries that are not what `serializeQueue` writes are dropped.
 *
 * @param {string} json
 * @returns {QueuedTask[]}
 */
export function parseQueue(json) {
    let entries;
    try {
        entries = JSON.parse(json);
    } catch {
        return [];
    }
    if (!Array.isArray(entries))
        return [];
    return entries
        .filter(e => ['id', 'text', 'typedOn'].every(key => typeof e?.[key] === 'string'))
        .map(({id, text, typedOn, rejected}) => ({id, text, typedOn, ...rejected === true && {rejected}}));
}

/**
 * @param {QueuedTask[]} queue
 */
export function serializeQueue(queue) {
    return JSON.stringify(queue);
}
