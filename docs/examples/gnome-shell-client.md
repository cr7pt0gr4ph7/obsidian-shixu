# Example for GNOME Shell

The requests of the [External apps API](../external-apps-api.md) in plain JavaScript for GJS and libsoup 3, checked with GJS
1.80 and libsoup 3.4. It covers a request, the check that a server is the one the app was paired with, and the change stream.

```js
import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import Soup from 'gi://Soup?version=3.0';

Gio._promisify(Soup.Session.prototype, 'send_and_read_async', 'send_and_read_finish');
Gio._promisify(Soup.Session.prototype, 'send_async', 'send_finish');
Gio._promisify(Gio.DataInputStream.prototype, 'read_line_async', 'read_line_finish_utf8');

// libsoup's default of 60 seconds without data is shorter than the 90 after which a stream counts as dead
const session = new Soup.Session({ timeout: 90 });
const utf8 = (s) => new TextEncoder().encode(s);

async function call(port, token, method, path, body = null, key = null, cancellable = null) {
    const message = Soup.Message.new(method, `http://127.0.0.1:${port}/v1${path}`);
    if (token)
        message.request_headers.append('Authorization', `Bearer ${token}`);
    if (key)
        message.request_headers.append('Idempotency-Key', key);
    if (body)
        message.set_request_body_from_bytes('application/json', new GLib.Bytes(utf8(JSON.stringify(body))));
    const bytes = await session.send_and_read_async(message, GLib.PRIORITY_DEFAULT, cancellable);
    const text = new TextDecoder().decode(bytes.get_data() ?? new Uint8Array());
    return { status: message.status_code, body: text ? JSON.parse(text) : null };
}

// Is this the server the app was paired with?
async function isMine(port, { appId, token, server }) {
    const nonce = GLib.uuid_string_random();
    const { body } = await call(port, null, 'GET', `/hello?app=${appId}&nonce=${nonce}`);
    const key = GLib.compute_checksum_for_string(GLib.ChecksumType.SHA256, token, -1);
    return body.server === server &&
        body.proof === GLib.compute_hmac_for_string(GLib.ChecksumType.SHA256, utf8(key), `${nonce}:${port}`, -1);
}

// The change stream; `cancellable.cancel()` ends it
async function follow(port, token, onEvent, cancellable) {
    const message = Soup.Message.new('GET', `http://127.0.0.1:${port}/v1/events`);
    message.request_headers.append('Authorization', `Bearer ${token}`);
    const base_stream = await session.send_async(message, GLib.PRIORITY_DEFAULT, cancellable);
    if (message.status_code !== 200)
        throw new Error(`HTTP ${message.status_code}`);
    const lines = new Gio.DataInputStream({ base_stream, close_base_stream: true });
    let event = null;
    for (;;) {
        const [line] = await lines.read_line_async(GLib.PRIORITY_DEFAULT, cancellable);
        if (line === null)
            return;
        if (line.startsWith('event: '))
            event = line.slice(7);
        else if (line.startsWith('data: '))
            onEvent(event, JSON.parse(line.slice(6)));
    }
}
```
