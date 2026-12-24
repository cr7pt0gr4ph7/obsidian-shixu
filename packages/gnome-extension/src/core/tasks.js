// What the menu shows of the tasks, without any GNOME import.

/** @param {number} n */
const pad = n => String(n).padStart(2, '0');

/**
 * @param {Date} date
 * @returns {string} YYYY-MM-DD in local time
 */
export function localDate(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// @tg: implements:: [[openspec:gnome-extension#Task text is plain text]]
/**
 * Text on one line.
 *
 * @param {string} text
 */
export function oneLine(text) {
    return text.replace(/[\p{Cc}\u2028\u2029]+/gu, ' ').trim();
}
