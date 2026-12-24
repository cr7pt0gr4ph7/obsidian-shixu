// HTTP and hashes for core/, with libsoup and GLib. Used by the shell and by the settings window.
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Soup from 'gi://Soup?version=3.0';

/** Without data for this long a stream counts as dead; the server sends something every 20 seconds */
const STREAM_TIMEOUT_S = 90;
/** Far more than an answer of the plugin has. Another program on the port must not fill the shell's memory */
const MAX_ANSWER_BYTES = 16 * 1024 * 1024;

const utf8 = text => new TextEncoder().encode(text);

/** Call `object[start]` and `object[finish]` as a promise. `Gio._promisify` would change the class for all extensions */
function call(object, start, finish, ...args) {
    return new Promise((resolve, reject) => {
        object[start](...args, (_object, result) => {
            try {
                resolve(object[finish](result));
            } catch (error) {
                reject(error);
            }
        });
    });
}

function newMessage(method, port, path, headers) {
    const message = Soup.Message.new(method, `http://127.0.0.1:${port}${path}`);
    // The token must not follow a redirect
    message.add_flags(Soup.MessageFlags.NO_REDIRECT);
    for (const [name, value] of Object.entries(headers))
        message.request_headers.append(name, value);
    return message;
}

// @tg: implements:: [[gnome#GNOME extension#Libsoup connections must be closed]]
/** @returns {import('./core/api.js').Platform} */
export function createPlatform() {
    const session = new Soup.Session({timeout: STREAM_TIMEOUT_S, proxy_resolver: null});
    const running = new Set();

    const start = () => {
        const cancellable = new Gio.Cancellable();
        running.add(cancellable);
        return cancellable;
    };

    return {
        async request({method, port, path, headers, body, timeoutMs}) {
            const cancellable = start();
            const timer = setTimeout(() => cancellable.cancel(), timeoutMs);
            let stream = null;
            try {
                const message = newMessage(method, port, path, headers);
                if (body !== undefined)
                    message.set_request_body_from_bytes('application/json', new GLib.Bytes(utf8(body)));
                stream = await call(session, 'send_async', 'send_finish', message, GLib.PRIORITY_DEFAULT, cancellable);
                const answer = Gio.MemoryOutputStream.new_resizable();
                for (;;) {
                    const bytes = await call(stream, 'read_bytes_async', 'read_bytes_finish',
                        65536, GLib.PRIORITY_DEFAULT, cancellable);
                    if (bytes.get_size() === 0)
                        break;
                    answer.write_bytes(bytes, null);
                    if (answer.get_data_size() > MAX_ANSWER_BYTES)
                        throw new Error('The answer is too large');
                }
                answer.close(null);
                const text = new TextDecoder().decode(answer.steal_as_bytes().toArray());
                return {status: message.status_code, text, retryAfter: message.response_headers.get_one('Retry-After')};
            } finally {
                clearTimeout(timer);
                running.delete(cancellable);
                stream?.close(null);
            }
        },

        stream({port, path, headers, onLine}) {
            const cancellable = start();
            const read = async () => {
                let lines = null;
                const message = newMessage('GET', port, path, headers);
                try {
                    const stream = await call(session, 'send_async', 'send_finish',
                        message, GLib.PRIORITY_DEFAULT, cancellable);
                    lines = new Gio.DataInputStream({base_stream: stream, close_base_stream: true});
                    while (message.status_code === 200) {
                        const [line] = await call(lines, 'read_line_async', 'read_line_finish_utf8',
                            GLib.PRIORITY_DEFAULT, cancellable);
                        if (line === null)
                            break;
                        onLine(line);
                    }
                    return message.status_code;
                } finally {
                    running.delete(cancellable);
                    // Otherwise it keeps one of the session's two connections to the host
                    lines?.close(null);
                }
            };
            return {ended: read(), cancel: () => cancellable.cancel()};
        },

        sha256: text => GLib.compute_checksum_for_string(GLib.ChecksumType.SHA256, text, -1),
        hmacSha256: (key, text) => GLib.compute_hmac_for_string(GLib.ChecksumType.SHA256, utf8(key), text, -1),
        randomId: () => GLib.uuid_string_random(),

        dispose() {
            for (const cancellable of running)
                cancellable.cancel();
        },
    };
}
