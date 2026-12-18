# Client

`Client` is the main entry point of Zirconium. It extends `EventEmitter`, owns a `Connection`, loads plugins and exposes the messaging helpers. The raw Baileys socket stays available as `client.sock`.

```js
import * as baileys from 'baileys'
import { Client } from '@zirconiumx/zirconium'

const client = new Client({
   custom_id: 'my-bot',
   engines: [baileys],
   create_session: { type: 'local', session: 'session' },
   debug: false
})
```

## Constructor

```ts
new Client(options: ConnectionOpts, socketOptions?: ClientSocketOptions)
```

`options` is required. `socketOptions` is optional and defaults to `{}`.

`ClientSocketOptions` is `Partial<Omit<UserFacingSocketConfig, 'auth'>>`, where `UserFacingSocketConfig` is Baileys' socket configuration type. Zirconium supplies `auth`, `logger`, `autoConnect: false` and the reconnect policy, and resolves `version` and `browser` when they are not given. Everything else is forwarded to `makeWASocket`. See [Socket configuration](./socket-config.md) for the options that matter in production.

The constructor:

1. Stores `options` and `socketOptions`, and sets `client.setting` to `options.setting ?? {}`.
2. Creates a `Connection` and forwards its `connect`, `pairing`, `qr`, `ready` and `error` events to the client.
3. Registers an internal `message` listener that runs plugins.
4. Calls `loadPlugins()` and `connect()` in the background. Failures are emitted as `error` events, or logged to the console when there is no `error` listener.

## Connection options

`ConnectionOpts` is exported by the package.

| Option                | Type                                | Default                                | Description                                                                                                            |
| --------------------- | ----------------------------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `custom_id`           | `string`                            | Required                               | Stable identifier for the client, stored as `client.options.custom_id`. Sender bot detection is configured with `bot`. |
| `engines`             | `unknown[]`                         | Required                               | Baileys compatible engines. The first valid one is used.                                                                |
| `pairing`             | `PairingOptions`                    | `undefined` (QR code)                  | Pair with a code instead of scanning a QR code.                                                                         |
| `create_session`      | `SessionOptions`                    | `{ type: 'local', session: 'session' }` | Session storage backend.                                                                                                |
| `plugsdir`            | `string`                            | `'plugins'`                            | Plugin directory, scanned recursively.                                                                                  |
| `prefixes`            | `string[]`                          | `Config.prefixes`                      | Command prefixes. An empty array also falls back to `Config.prefixes`.                                                  |
| `online`              | `boolean`                           | `undefined` (Baileys default)           | Overrides Baileys' `markOnlineOnConnect`. When `true`, an `available` presence is sent after connecting.                  |
| `presence`            | `boolean`                           | `undefined`                            | Reserved. Accepted by the type but not read by the implementation.                                                      |
| `bypass_disappearing` | `boolean`                           | `undefined` (off)                      | When `true`, replies in disappearing chats are sent with `ephemeralExpiration: 0` unless the reply options set one.     |
| `stealth`             | `'ios' \| 'android' \| 'web' \| 'desktop'` | `undefined`                       | Best-effort browser description. Ignored when `socketOptions.browser` is set.                                            |
| `bot`                 | `(id: string) => boolean`            | `undefined`                            | Marks bot senders in `m.isBot`. Receives the sender JID.                                                                 |
| `setting`             | `Record<string, unknown>`           | `{}`                                   | Free-form per-client settings, exposed as `client.setting` and `ctx.setting`.                                            |
| `server`              | `boolean`                           | `undefined`                            | Reserved. Accepted by the type but not read by the implementation.                                                      |
| `multiple`            | `boolean`                           | `undefined`                            | Reserved. Accepted by the type but not read by the implementation.                                                      |
| `debug`               | `boolean`                           | Required                               | Debug logging, plugin cache busting and plugin hot reload. Pass `false` in production.                                   |

### Pairing

```ts
interface PairingOptions {
   /** true to log in with a pairing code, false to scan a QR code. */
   state: boolean
   /** The WhatsApp number the bot runs on. */
   number: string | number
   /** Optional custom pairing code (8 alphanumeric characters). */
   code?: string
}
```

With `state: true`, the first QR update requests a pairing code instead of emitting `qr`. The number is reduced to digits before it is sent. The code is emitted as the `pairing` event. With `state: false` or no `pairing` option, QR strings are emitted as `qr`.

### Session

`create_session` is a `SessionOptions`:

```ts
interface SessionOptions {
   type: 'local' | 'mongo' | 'postgres' | 'mysql' | 'sqlite' | 'redis'
   session: string
   config?: unknown
   number?: string | number
   owner?: string | number
}
```

`type` and `session` are required. `config` holds the connection string or file path for backends that need one. The default is applied only when `create_session` is omitted entirely. See [Sessions](./sessions.md).

### Engines

An engine must expose `makeWASocket`, `initAuthCreds`, `proto` and `DisconnectReason`. `fetchLatestBaileysVersion`, `makeCacheableSignalKeyStore` and `Browsers` are used when present. If no entry qualifies, the client reports a `ZirconiumError` with code `NO_ENGINE`.

### Stealth browser descriptions

| `stealth` | Browser description                                                    |
| --------- | ---------------------------------------------------------------------- |
| `ios`     | `['iOS', 'IOS_PHONE', '17.0']`                                          |
| `android` | `['Android', 'ANDROID_PHONE', '14']`                                    |
| `web`     | `Browsers.ubuntu('Chrome')`, or `['Ubuntu', 'Chrome', '22.04.4']`       |
| `desktop` | `Browsers.windows('Chrome')`, or `['Windows', 'Chrome', '10.0.22631']`  |

This is a best-effort hint, not a guarantee that WhatsApp sees the device as genuine.

## Members

| Member            | Type                      | Description                                                                 |
| ----------------- | ------------------------- | --------------------------------------------------------------------------- |
| `options`         | `ConnectionOpts`          | The first constructor argument.                                              |
| `socketOptions`   | `ClientSocketOptions`     | The second constructor argument.                                             |
| `connection`      | `Connection`              | Socket lifecycle, session and reconnect handling.                           |
| `setting`         | `Record<string, unknown>` | `options.setting ?? {}`. The reference is readonly; its entries are not.     |
| `context`         | `Record<string, unknown>` | Extra values injected into every plugin context. Starts as `{}`.            |
| `plugins`         | `PluginRegistry`          | Loaded command and non-command plugins.                                     |
| `limits`          | `LimitStore \| undefined` | Optional backend for plugins with `limit`.                                   |
| `sock`            | `WASocket \| undefined`    | Raw Baileys socket, or `undefined` before it exists.                         |
| `socket`          | `WASocket`                | Getter for `sock` that throws `ZirconiumError` (`NOT_CONNECTED`) when absent. |
| `ev`              | `WASocket['ev']`          | Raw Baileys event emitter (`socket.ev`).                                     |
| `user`            | `Contact \| undefined`    | Bot contact once connected.                                                 |
| `ready`           | `boolean`                 | `true` while the connection is open.                                         |
| `logger`          | `Logger`                  | Pino logger: `socketOptions.logger` when provided, otherwise silent unless `debug` is set. |

## Lifecycle

| Method             | Returns          | Description                                                       |
| ------------------ | ---------------- | ----------------------------------------------------------------- |
| `connect()`        | `Promise<void>`  | Create the socket if needed and connect. Called by the constructor. |
| `close()`          | `void`           | Disconnect and keep the session for the next start.                |
| `logout()`         | `Promise<void>`  | Log out from WhatsApp and wipe the stored session.                 |

`connect()` is idempotent while a connection attempt is in progress. The Baileys socket, its engine and its session are created once and reused; after `close()` or `logout()` the socket is cleared, so the next `connect()` creates a new one. Errors from `connect()` are the caller's responsibility when it is called manually.

`close()` stops the plugin watcher, marks the connection as stopped, clears `sock`, sets `ready` to `false` and calls `disconnect()` on the socket without logging out.

`logout()` stops the plugin watcher, calls `logout()` on the socket, clears the session store in every case, and clears `sock` and `ready`. Pair the device again afterwards.

## Reconnect behavior

Baileys owns reconnection: Zirconium passes a `reconnect` callback to `makeWASocket`, and Baileys reuses the same socket and caches across attempts. The callback returns the delay before the next attempt, or `false` to stay disconnected.

- A disconnect initiated locally (`close()` or `logout()`) never reconnects.
- Status codes are mapped with Baileys' `DisconnectReason`:

| Status code | Reason                 | Action                      | Result                                                                  |
| ----------- | ---------------------- | --------------------------- | ----------------------------------------------------------------------- |
| `515`       | `restartRequired`      | Reconnect immediately       | Delay `0`. Expected right after pairing.                                |
| `401`       | `loggedOut`            | Clear the session           | No reconnect. The session is wiped and a `LOGGED_OUT` error is reported. |
| `440`       | `connectionReplaced`   | Stop                        | No reconnect. A `CONNECTION_REPLACED` error is reported.                |
| `403`       | `forbidden`            | Stop                        | No reconnect. A `CONNECTION_REJECTED` error is reported.                |
| `411`       | `multideviceMismatch`  | Stop                        | No reconnect. A `CONNECTION_REJECTED` error is reported.                |

- Every other code, including `408`, `428`, `500`, `503` and unknown codes, retries with exponential backoff:

  ```text
  attempt = max(attempt ?? 1, 1)
  base    = min(30000, 1000 * 2 ** min(attempt - 1, 5))
  delay   = base + random(0..249) ms
  ```

  That is roughly 1s, 2s, 4s, 8s, 16s, then 30s for every later attempt, each with up to 250 ms of jitter.

`ready` becomes `false` when the connection closes and `true` again when it reopens. If the client was stopped by `close()` or `logout()`, close updates are ignored. Running two sockets on the same credentials causes `440`; see [One active socket per number](./socket-config.md#one-active-socket-per-number).

## Events

`Client` is typed with `ClientEvents`:

| Event             | Payload                 | When                                      |
| ----------------- | ----------------------- | ----------------------------------------- |
| `connect`         | -                       | A socket has been created                 |
| `pairing`         | `code: string`          | A pairing code was requested              |
| `qr`              | `qr: string`            | A QR string is available                  |
| `ready`           | -                       | The connection opened                     |
| `error`           | `error: Error`          | Connection, pairing or plugin error       |
| `message`         | `MessageContext`        | Incoming message                          |
| `stories`         | `MessageContext`        | Status broadcast                          |
| `message.delete`  | `MessageDeleteContext`  | Revoked message                           |
| `message.receipt` | `MessageReceiptContext` | Delivery or read receipt                  |
| `group.add`       | `GroupContext`          | Participant added                         |
| `group.remove`    | `GroupContext`          | Participant removed                       |
| `group.promote`   | `GroupContext`          | Participant promoted                      |
| `group.demote`    | `GroupContext`          | Participant demoted                       |
| `group.request`   | `GroupRequestContext`   | Join request                              |
| `caller`          | `WACallEvent`           | Incoming call event                       |
| `poll`            | `PollUpdateContext`     | Poll vote update                          |
| `presence.update` | `PresenceUpdateContext` | Presence update                           |
| `lid-mapping`     | `LIDMapping`            | LID to phone-number mapping               |

`on` and `emit` are overloaded with these names. Raw Baileys events remain available through `client.ev`. See [Events](./events.md).

Without an `error` listener, connection and plugin errors are printed to the console with a `[zirconium]` prefix instead of being thrown.

## Messaging helpers

All helpers take the chat JID as the first argument. Exact signatures:

```ts
reply(chat: string, text: string, m?: QuotedLike, options?: TextOptions): Promise<WAMessage | undefined>
sendReact(chat: string, emoji: string, key: WAMessageKey): Promise<WAMessage | undefined>
sendProgress(chat: string, text: string, m?: QuotedLike, options?: ProgressOptions): Promise<void>
sendMessageModify(chat: string, text: string, m?: QuotedLike, options?: ModifyOptions): Promise<WAMessage | undefined>
sendFile(chat: string, source: string | Buffer, filename: string, caption: string, m?: QuotedLike, options?: SendFileOptions): Promise<WAMessage | undefined>
sendAlbumMessage(chat: string, items: AlbumItem[], m?: QuotedLike): Promise<WAMessage | undefined>
sendPtv(chat: string, source: string | Buffer, m?: QuotedLike): Promise<WAMessage | undefined>
sendSticker(chat: string, source: string | Buffer, m?: QuotedLike, options?: SendStickerOptions): Promise<WAMessage | undefined>
sendPoll(chat: string, name: string, options: PollOptions, m?: QuotedLike): Promise<WAMessage | undefined>
pollResult(chat: string, result: PollResult, m?: QuotedLike): Promise<WAMessage>
sendContact(chat: string, contacts: ContactInfo[], m?: QuotedLike, org?: OrgInfo): Promise<WAMessage | undefined>
copyNForward(chat: string, m: QuotedLike, forceForward?: boolean): Promise<WAMessage | undefined>
sendIAMessage(chat: string, buttons: RawButton[], m?: QuotedLike, options?: IAMessageOptions): Promise<WAMessage | undefined>
sendCarousel(chat: string, cards: CarouselCard[], m?: QuotedLike, options?: { content?: string }): Promise<WAMessage | undefined>
replyButton(chat: string, buttons: RawButton[], m?: QuotedLike, options?: ReplyButtonOptions): Promise<WAMessage | undefined>
groupStatus(chat: string, content: GroupStatusContent | WAMessage, options?: GroupStatusOptions): Promise<WAMessage | undefined>
sendMetaMsg(chat: string, sections: MetaSection[], m?: QuotedLike, options?: MetaOptions): Promise<WAMessage>
sendMessageModifyV2(chat: string, text: string, quoted: QuotedLike | string, options?: ModifyOptions): Promise<WAMessage | undefined>
sendMessageVerify(chat: string, text: string, fakeQuoteText: string): Promise<WAMessage | undefined>
sendFromAI(chat: string, text: string, m?: QuotedLike): Promise<WAMessage>
```

| Method                  | Sends                                                        |
| ----------------------- | ------------------------------------------------------------ |
| `reply`                 | Text, optionally quoting a message                           |
| `sendReact`             | A reaction to a message key                                  |
| `sendProgress`          | An animated progress bar, edited into the final text         |
| `sendMessageModify`     | Text with a custom link preview                               |
| `sendFile`              | Image, video, audio (optionally a voice note) or document     |
| `sendAlbumMessage`      | An album of images and/or videos                             |
| `sendPtv`               | A video note (PTV)                                           |
| `sendSticker`           | An image, GIF or video as a sticker                           |
| `sendPoll`              | A poll                                                       |
| `pollResult`            | A poll result snapshot                                       |
| `sendContact`           | One or more contact cards, optionally with an organization   |
| `copyNForward`          | A forwarded copy of a message                                |
| `sendIAMessage`         | An interactive message with native flow buttons              |
| `sendCarousel`          | An interactive carousel                                      |
| `replyButton`           | Legacy reply buttons, optionally with media, document or location |
| `groupStatus`           | A group status update                                        |
| `sendMetaMsg`           | A rich ("meta") message                                      |
| `sendMessageModifyV2`   | Like `sendMessageModify`, quoting a fake message              |
| `sendMessageVerify`     | Text quoting a fake message                                  |
| `sendFromAI`            | Text carrying AI bot metadata (best effort)                  |

Media helpers that decode or convert media need FFmpeg. All helpers use `client.socket`, so they throw `NOT_CONNECTED` before a socket exists.

## Plugin management

| Method            | Returns           | Description                                              |
| ----------------- | ----------------- | -------------------------------------------------------- |
| `loadPlugins()`   | `Promise<string[]>` | Load plugins from `plugsdir` (default `plugins`) and return the loaded file paths. |
| `reload()`        | `Promise<string[]>` | Clear the registry, then load every plugin again.         |

With `debug: true`, the plugin directory is watched and reloaded 300 ms after a change. `close()` and `logout()` stop the watcher.
