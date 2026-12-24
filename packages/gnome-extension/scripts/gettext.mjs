// Reads .po files and writes the .mo files GNOME loads, so that a build needs no gettext tools.

/**
 * @typedef {object} Message
 * @property {string} id
 * @property {string} [plural]
 * @property {string[]} translations
 */

/**
 * @param {string} po
 * @returns {Message[]}
 */
export function parsePo(po) {
    return po.split(/\n\s*\n/).map(block => {
        /** @type {Record<string, string>} */
        const fields = {};
        let key = '';
        for (const line of block.split('\n')) {
            const match = /^(?:(msgid|msgid_plural|msgstr(?:\[\d+\])?)\s+)?(".*")\s*$/.exec(line);
            if (match) {
                key = match[1] ?? key;
                fields[key] = (fields[key] ?? '') + JSON.parse(match[2]);
            } else if (line.trim() && !line.startsWith('#')) {
                throw new Error(`Not understood: ${line}`);
            }
        }
        const translations = Object.keys(fields).filter(k => k.startsWith('msgstr')).sort().map(k => fields[k]);
        return {id: fields.msgid, plural: fields.msgid_plural, translations};
    }).filter(message => message.id !== undefined);
}

/**
 * @param {Message[]} messages
 * @returns {Buffer}
 */
export function writeMo(messages) {
    const entries = messages
        .map(({id, plural, translations}) => ({
            key: Buffer.from(plural === undefined ? id : `${id}\0${plural}`),
            value: Buffer.from(translations.join('\0')),
        }))
        .sort((a, b) => Buffer.compare(a.key, b.key));

    const HEADER = 28;
    const keysAt = HEADER;
    const valuesAt = keysAt + entries.length * 8;
    const tables = Buffer.alloc(valuesAt + entries.length * 8);
    [0x950412de, 0, entries.length, keysAt, valuesAt, 0, 0].forEach((n, i) => tables.writeUInt32LE(n, i * 4));

    /** @type {Buffer[]} */
    const strings = [];
    let offset = tables.length;
    /** @type {(text: Buffer, at: number) => void} */
    const add = (text, at) => {
        tables.writeUInt32LE(text.length, at);
        tables.writeUInt32LE(offset, at + 4);
        strings.push(text, Buffer.from([0]));
        offset += text.length + 1;
    };
    entries.forEach(({key}, i) => add(key, keysAt + i * 8));
    entries.forEach(({value}, i) => add(value, valuesAt + i * 8));
    return Buffer.concat([tables, ...strings]);
}
