# Troubleshooting

Start from the error you actually have: a `ZirconiumError` code, a WhatsApp
disconnect status code, or a symptom with no error at all.

## Reading errors

Errors thrown by the library are `ZirconiumError` instances with a `code` field.
The underlying cause, when there is one, is on `error.cause`.

```js
client.on('error', (error) => {
   if (error?.name === 'ZirconiumError') {
      console.error(error.code, error.message)
      if (error.cause) console.error('caused by', error.cause)
   } else {
      console.error(error)
   }
})
```

## ZirconiumError codes

| Code                 | Thrown when                                                                                                                       | What to do                                                                                                                  |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `NO_ENGINE`          | No object in `engines` provides `makeWASocket`, `initAuthCreds`, `proto` and `DisconnectReason`.                                   | Install `baileys` and pass `engines: [baileys]`. Check that `engines` is an array.                                            |
| `NO_SESSION`         | The session backend cannot be created: unknown type, missing `config`, missing driver package, or `node:sqlite` is unavailable.     | Read the message. Install the named package, set `create_session.config`, or upgrade to Node.js 22.5+ for SQLite.            |
| `NO_FFMPEG`          | FFmpeg is not in `PATH`, or the process could not be started.                                                                      | Install FFmpeg, check `PATH`, then restart the bot. The check is cached per process.                                          |
| `UNSUPPORTED_MEDIA`  | The source cannot be sent or converted: no downloadable media, wrong media type, or FFmpeg exited with a non-zero code.            | Read the message. Use a supported format, and check the FFmpeg error text for conversion failures.                            |
| `NOT_SUPPORTED`      | An option has no documented WhatsApp field, such as sticker `lock` or link-preview `ratio`/`icon`.                                  | Remove the option.                                                                                                          |
| `PLUGIN_ERROR`       | Declared for plugin failures. The executor logs plugin errors rather than throwing this code.                                      | Look for `[zirconium] plugin error` in the logs and fix the handler. Set `error: false` to stop the chat reply.               |
| `LOGGED_OUT`         | WhatsApp reported `401` (`loggedOut`). The stored session was cleared.                                                             | Pair the device again. Reconnecting with the old session cannot work.                                                        |
| `CONNECTION_REPLACED`| WhatsApp reported `440` (`connectionReplaced`). Another socket is using the same credentials.                                      | Stop the stray process or duplicate instance, then start one process.                                                        |
| `CONNECTION_REJECTED`| WhatsApp reported `403` (`forbidden`) or `411` (`multideviceMismatch`).                                                            | Pair the device again. If `403` persists, the account or device is not allowed to connect.                                    |
| `PAIRING_FAILED`     | `requestPairingCode` failed.                                                                                                       | Check the number (digits with country code), the custom code (8 alphanumeric characters) and the network. Or use the QR code. |
| `NOT_CONNECTED`      | `client.socket` was used before a socket existed, or a send ran without a connected user.                                          | Wait for the `ready` event, or check `client.sock` before sending.                                                            |
| `INVALID_BUTTONS`    | Buttons violate WhatsApp's limits, or a carousel card has no image or video header.                                                | See [Invalid buttons](#invalid-buttons).                                                                                     |

## WhatsApp disconnect codes

The status code is in `lastDisconnect.error.output.statusCode` and matches
Baileys' `DisconnectReason`. Zirconium's `Connection` already applies the policy
below, but the raw code is useful when debugging.

| Code               | Name                                                          | Action                                                                 |
| ------------------ | ------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 515                | `restartRequired`                                             | Reconnect immediately. Expected right after pairing.                   |
| 401                | `loggedOut`                                                   | Session is invalid. It is cleared; pair again.                          |
| 440                | `connectionReplaced`                                          | Stop. Another socket is using the session.                              |
| 403                | `forbidden`                                                   | Stop. The account or device is not allowed.                             |
| 411                | `multideviceMismatch`                                         | Stop. Pair the device again.                                            |
| 408                | `connectionLost`                                              | Retry with backoff.                                                    |
| 428                | `connectionClosed`                                            | Retry with backoff.                                                    |
| 500                | `badSession`                                                  | Retry with backoff. If it repeats, pair again.                          |
| 503                | `unavailableService`                                          | Retry with backoff.                                                    |
| other / unknown    | -                                                             | Retry with backoff.                                                    |

Zirconium reconnects after retryable codes with exponential backoff: 1 second,
doubling up to a 30 second cap, plus a small jitter. `515` reconnects at once.
`401`, `440`, `403` and `411` do not reconnect.

To see the raw code, attach to the socket once it exists:

```js
client.on('connect', () => {
   client.sock?.ev.on('connection.update', ({ connection, lastDisconnect }) => {
      if (connection !== 'close') return
      const code = lastDisconnect?.error?.output?.statusCode
      console.log('disconnected with status code', code)
   })
})
```

## Common problems

### Missing engine

Symptom: the bot fails at startup with `NO_ENGINE`.

`engines` must contain a Baileys-compatible module. Install the peer dependency
in your bot project and pass it:

```bash
npm install baileys
```

```js
import * as baileys from 'baileys'

const client = new Client({ ...options, engines: [baileys] })
```

A different Baileys fork works if it exports `makeWASocket`, `initAuthCreds`,
`proto` and `DisconnectReason`.

### Missing database driver

Symptom: `NO_SESSION` when the client starts, with the package name in the
message.

Install only the driver for the backend you use:

| Type       | Package   |
| ---------- | --------- |
| `mongo`    | `mongodb` |
| `redis`    | `ioredis` |
| `postgres` | `pg`      |
| `mysql`    | `mysql2`  |

```bash
npm install mongodb
```

Also check that `create_session.config` is set, for example
`{ type: 'mongo', session: 'bot', config: 'mongodb://localhost:27017' }`. The
`local` backend needs no config, and `sqlite` needs a file path plus Node.js
22.5 or newer.

### FFmpeg not found

Symptom: `NO_FFMPEG` when sending a sticker, voice note or converted image, or
`UNSUPPORTED_MEDIA` when FFmpeg exits with an error.

```bash
ffmpeg -version
which ffmpeg
ffmpeg -encoders 2>/dev/null | grep -E 'libwebp|libopus'
```

Install FFmpeg with your package manager, make sure its directory is in `PATH`
for the service user (systemd, PM2 and Docker have their own environments), and
restart the bot: availability is checked once per process and cached. If the
binary exists but conversion fails, the `UNSUPPORTED_MEDIA` message includes
FFmpeg's stderr, usually an unsupported codec or a corrupt input.

### Invalid buttons

Symptom: `INVALID_BUTTONS` when calling `sendIAMessage` or `sendCarousel`.

For button messages, `sendIAMessage` enforces WhatsApp's limits:

- Do not mix quick replies and call-to-action buttons in one message.
- At most 10 quick reply buttons.
- At most 3 call-to-action buttons (`cta_url`, `cta_call`, `cta_copy`).

`sendCarousel` requires an image or video header on every card.

The `multiple` option adds a selectable list built from the same buttons; it
does not raise the quick-reply limit, and the list button counts toward it.

### Plugin not reloading

Automatic reload only runs with `debug: true`. The watcher is recursive over
`plugsdir`, waits 300 ms after the last change, then reloads everything. It does
not start when the directory does not exist.

- Check that `debug` is true and `plugsdir` points at the real directory.
- Call `client.reload()` manually to test.
- Plugin files must be ESM (`.js` with `"type": "module"`, or `.mjs`) and export
  `run`.
- Watch the logs for an import error: a broken plugin fails during reload, and
  `reload()` clears the registry before loading again.
- Check `client.plugins.size` or `client.plugins.commandNames` after reloading.

### Bot connects but commands do nothing

- The message must start with one of the configured prefixes. Without a prefix,
  only non-command plugins (those without `usage`) run.
- The command name must match a `usage` alias, lowercased.
- Guards can skip silently: `group`, `private`, `bot`, `owner`, `cooldown` and
  `limit`. Check the plugin flags and `Config.owner`.
- If a plugin with `limit` is skipped, `client.limits` returned less than the
  cost. If no limit store is set, the guard is skipped and the plugin runs.
- A handler that throws is logged (`[zirconium] plugin error`) and, unless
  `error: false`, replies with `Config.error`.
- Confirm plugins loaded: `client.plugins.size`.

### 440 connection replaced loop

Two processes are using the same session. Common causes: PM2 cluster mode, two
systemd units, a development copy next to production, or the same session
restored on two hosts.

```bash
pm2 list
ps aux | grep -i node
docker ps
```

Kill the duplicate, keep one process, and use a different number and session for
each bot. Restarting in a loop without removing the duplicate keeps the loop.

### Pairing code or QR never appears

- Attach `pairing` and `qr` listeners right after creating the client; the
  constructor starts connecting asynchronously.
- `pairing.state: true` requires `pairing.number` (digits with country code). A
  custom `pairing.code` must be 8 alphanumeric characters.
- When pairing is enabled no QR is emitted; when it is disabled no pairing code
  is requested.
- A `515` disconnect right after pairing is normal; the client reconnects.
- If the device is already registered, no new code is requested. Remove the old
  session only if you intend to pair again.

### Poll votes, edits or reactions do not decrypt

These need the original message and its `messageSecret`. Provide `getMessage` in
the socket options, store messages by `${remoteJid}:${id}:${fromMe ? 'me' : 'them'}`,
and do not filter out `fromMe: false` keys: other people's polls need them too.
The store must survive restarts. See
[Socket configuration](./socket-config.md#message-store-getmessage).

### Session lost after a restart or deploy

- A container without a persistent volume starts empty.
- The working directory changed, so a relative local session path points
  somewhere else.
- The session was logged out: `client.logout()`, or a `401` disconnect, which
  clears it automatically.
- The session directory was deleted or restored from an old backup.

Back up the session while the bot is stopped and restore it before pairing
again. See [Deployment](./deployment.md#sessions-and-backups).

### Process alive but not connected

Check `client.ready` and whether the last disconnect was terminal (440, 403,
411). The client stops reconnecting in those cases but does not exit the
process. A readiness endpoint returning 503 shows this state. Fix the cause
before restarting, otherwise a supervisor can repeat the same failure.

### Memory grows over time

The message store and group cache grow with traffic. Bound them with a TTL or an
LRU, and prune old messages. Group metadata is large and changes often, so an
unbounded `Map` keyed by group JID is a common leak. See
[Socket configuration](./socket-config.md).

## Debugging tips

1. Enable debug logs: set `debug: true`, or pass a pino logger with level
   `debug`. Without one, the client is silent by default.
2. Always attach an `error` listener. Without it, errors are printed as
   `[zirconium] ...` on stderr.
3. Inspect state at runtime: `client.ready`, `client.user`, `client.sock`,
   `client.plugins.size`.
4. Subscribe to raw Baileys events through `client.sock.ev` when the normalized
   events do not explain the problem.
5. Check versions: `node --version`, the installed `baileys` version, and the
   pinned WhatsApp Web version.
6. Reproduce media problems outside the bot with the same FFmpeg build, and
   reproduce protocol problems with the example bot and a fresh session.
7. Confirm there is exactly one process per number before chasing anything else.
