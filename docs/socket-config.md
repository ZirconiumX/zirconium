# Socket configuration

`new Client(connectionOptions, socketOptions)` passes `socketOptions` to Baileys'
`makeWASocket`. Zirconium fills in `auth` and `logger`, and resolves the WhatsApp
Web version when you do not pass one. The options below are the ones that matter
in production. The same object also works with `makeWASocket` directly.

Connection options such as `create_session`, `pairing` and `online` are covered
in [Client](./client.md). For running a bot in production, see
[Deployment](./deployment.md).

## Message store: `getMessage`

Baileys calls `getMessage(key)` when it needs a message that is no longer in
memory. There are two cases:

- **Retry resends.** A recipient could not decrypt a message you sent, so Baileys
  fetches it by key and sends it again. These keys always have `fromMe: true`.
- **Message secrets.** Poll votes, event responses, encrypted reactions and
  comments, edits and bot replies are encrypted with the `messageSecret` of the
  message they point at. Baileys asks `getMessage` when the secret is not in the
  auth key store (messages from before 7.2.0, expired or deleted records). These
  keys can have `fromMe: false`, for example for a poll someone else created.

Return the stored `proto.IMessage`, or `undefined` when you do not have it. Do
not filter out `fromMe: false` keys. Store messages under
`${remoteJid}:${id}:${fromMe ? 'me' : 'them'}` so that your message and theirs
with the same id never overwrite each other:

```js
const store = new Map()
const storeKey = (key) => `${key.remoteJid}:${key.id}:${key.fromMe ? 'me' : 'them'}`

// Client
const client = new Client(options, {
   getMessage: async (key) => store.get(storeKey(key))
})

// makeWASocket
const sock = makeWASocket({
   auth,
   getMessage: async (key) => store.get(storeKey(key))
})
```

An in-memory `Map` is fine for an example bot, but a restart loses it. Production
bots persist the store (SQLite, Redis, ...) and prune old entries.

## Group cache: `cachedGroupMetadata`

Without this option, Baileys fetches group metadata over the network before a
group send (participants, admin list, addressing mode). With
`cachedGroupMetadata(jid)`, Baileys uses the cached copy and falls back to a fetch
on a miss or when the cached participant list looks incomplete.

The cache only helps while it is fresh, so warm it from group events and refresh
it when the roster changes:

```js
const groupCache = new Map()

// Client
const client = new Client(options, {
   cachedGroupMetadata: async (jid) => groupCache.get(jid)
})

const warmGroup = async ({ chat }) =>
   groupCache.set(chat, await client.sock.groupMetadata(chat).catch(() => undefined))
client.on('group.add', warmGroup)
client.on('group.remove', warmGroup)
client.on('group.promote', warmGroup)
client.on('group.demote', warmGroup)
```

```js
// makeWASocket
const sock = makeWASocket({
   auth,
   cachedGroupMetadata: async (jid) => groupCache.get(jid)
})
```

Bound the cache in a long-running bot: group metadata is large (one entry per
participant) and membership changes often. A TTL or an LRU keeps it small.

## Retry counter: `msgRetryCounterCache`

Baileys counts delivery retries per message and participant. When the counter
passes `maxMsgRetryCount` (5 by default), it gives up on that message. If the
counter lives in a per-socket cache, it resets on every reconnect and a broken
message is retried forever.

Keep the cache outside the connect/reconnect function and reuse the same object
for every socket. Any `CacheStore` works (`get`, `set`, `del`, `flushAll`):

```js
const retryCounters = new Map()
const msgRetryCounterCache = {
   get: (key) => retryCounters.get(key),
   set: (key, value) => retryCounters.set(key, value),
   del: (key) => retryCounters.delete(key),
   flushAll: () => retryCounters.clear()
}

// makeWASocket
const sock = makeWASocket({ auth, msgRetryCounterCache })

// Client
const client = new Client(options, { msgRetryCounterCache })
```

Zirconium's `Connection` keeps the socket options for the lifetime of the client
and reuses them on reconnect, so define the cache once at startup. Without this
option, Baileys creates its own per-socket cache (one hour TTL) and closes it with
the socket.

## Presence: `markOnlineOnConnect`

Baileys marks the account online as soon as the socket connects
(`markOnlineOnConnect: true` is the default). While the bot is online, WhatsApp
does not push notifications to the phone. Set it to `false` when you want your
phone to keep buzzing:

```js
// makeWASocket
const sock = makeWASocket({ auth, markOnlineOnConnect: false })

// Client: equivalent, the connection option overrides the socket option
const client = new Client({ ...options, online: false })
```

Zirconium's `online` connection option overrides `markOnlineOnConnect`. With
`online: true`, Zirconium also sends an `available` presence once connected. See
[Client](./client.md) for the connection options.

## Ignore list: `shouldIgnoreJid`

Return `true` for JIDs the bot should ignore. No events are emitted for them and
their messages are not decrypted, which saves CPU on broadcast lists and
newsletters:

```js
import { isJidBroadcast, isJidNewsletter, isJidStatusBroadcast } from 'baileys'

// Client
const client = new Client(options, {
   shouldIgnoreJid: (jid) => Boolean(isJidBroadcast(jid) || isJidNewsletter(jid))
})

// makeWASocket
const sock = makeWASocket({
   auth,
   shouldIgnoreJid: (jid) => Boolean(isJidBroadcast(jid) || isJidNewsletter(jid))
})
```

`isJidBroadcast` is also `true` for `status@broadcast`, so the snippet above also
stops `client.on('stories')`. Exclude status when you handle it:

```js
shouldIgnoreJid: (jid) =>
   Boolean((isJidBroadcast(jid) && !isJidStatusBroadcast(jid)) || isJidNewsletter(jid))
```

## Connection status codes

When the connection closes, the reason is in
`lastDisconnect.error.output.statusCode` (the values are Baileys'
`DisconnectReason`). Handle them like this:

| Code               | Name                                                                     | What to do                                                          |
| ------------------ | ------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| 515                | `restartRequired`                                                        | Reconnect immediately. Expected right after pairing.                |
| 401                | `loggedOut`                                                              | Delete the stored session and pair again. Reconnecting cannot work. |
| 440                | `connectionReplaced`                                                     | Stop. Another socket is using the same credentials.                 |
| 403                | `forbidden`                                                              | Stop. The account or device is not allowed.                         |
| 411                | `multideviceMismatch`                                                    | Stop. Pair the device again.                                        |
| 408, 428, 500, 503 | `connectionLost`, `connectionClosed`, `badSession`, `unavailableService` | Retry with backoff.                                                 |

Zirconium already implements this in `Connection`:

- 515 reconnects immediately.
- 401 clears the session and emits an error with code `LOGGED_OUT`.
- 440, 403 and 411 stop and emit `CONNECTION_REPLACED` or `CONNECTION_REJECTED`.
- Everything else, including unknown codes, reconnects with exponential backoff
  (1s doubling up to 30s).

`client.close()` keeps the session and `client.logout()` clears it; both are
described in [Client](./client.md).

When you listen on the raw socket yourself, apply the same rules:

```js
import { DisconnectReason } from 'baileys'

let attempt = 0
const connect = async () => {
   // create the socket, reset attempt once connection === 'open'
}
const clearSession = async () => {
   // delete the session directory/keys and pair again
}

sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
   if (connection !== 'close') return
   const code = lastDisconnect?.error?.output?.statusCode
   if (code === DisconnectReason.restartRequired) return connect()
   if (code === DisconnectReason.loggedOut) return clearSession()
   if ([440, 403, 411].includes(code)) return
   setTimeout(connect, Math.min(1000 * 2 ** attempt++, 30_000))
})
```

## One active socket per number

A WhatsApp session (the credentials stored in `session/`) may have only one live
socket. When a second socket connects with the same credentials, WhatsApp
disconnects one of them with 440 (`connectionReplaced`). If both keep
reconnecting, they keep kicking each other.

- Run one process per session: no PM2 cluster mode, no two apps pointing at the
  same session directory, and no development copy next to the production bot.
- Use a different number (and session directory) for every bot instance.
- If you see 440 in a loop, look for a stray process first.

Process managers and multi-instance setups are covered in
[Deployment](./deployment.md).

## Pin the version

The `version` option is the WhatsApp Web version sent during the handshake. When
it is missing, Zirconium calls Baileys' `fetchLatestBaileysVersion()` on every
connect, which is a network request on every reconnect. Pin the version you
tested instead:

```js
// Client: the version shipped with the installed Baileys
const client = new Client(options, {
   version: baileys.DEFAULT_CONNECTION_CONFIG.version
})

// or a literal pin, tested with Baileys 7.2.3
const pinned = new Client(options, { version: [2, 3000, 1058448691] })
```

```js
// makeWASocket
const sock = makeWASocket({ auth, version: [2, 3000, 1058448691] })
```

Do not call `fetchLatestWaWebVersion()` on every connect either; if you want to
refresh the version, do it rarely and cache the result. Pin the `baileys` package
version too (exact range plus lockfile) so the version you tested is the version
you deploy. See [Deployment](./deployment.md) for a reproducible install.

## Putting it together

```js
const messageStore = new Map()
const groupCache = new Map()
const retryCounters = new Map()
const storeKey = (key) => `${key.remoteJid}:${key.id}:${key.fromMe ? 'me' : 'them'}`

const client = new Client(
   {
      custom_id: 'my-bot',
      engines: [baileys],
      create_session: { type: 'local', session: 'session' },
      debug: false
   },
   {
      version: baileys.DEFAULT_CONNECTION_CONFIG.version,
      markOnlineOnConnect: false,
      shouldIgnoreJid: (jid) =>
         Boolean(baileys.isJidBroadcast(jid) || baileys.isJidNewsletter(jid)),
      getMessage: async (key) => messageStore.get(storeKey(key)),
      cachedGroupMetadata: async (jid) => groupCache.get(jid),
      msgRetryCounterCache: {
         get: (key) => retryCounters.get(key),
         set: (key, value) => retryCounters.set(key, value),
         del: (key) => retryCounters.delete(key),
         flushAll: () => retryCounters.clear()
      }
   }
)

client.on('message', (m) => messageStore.set(storeKey(m.key), m.message.message))
const warmGroup = async ({ chat }) =>
   groupCache.set(chat, await client.sock.groupMetadata(chat).catch(() => undefined))
client.on('group.add', warmGroup)
client.on('group.remove', warmGroup)
```

The connection options used here (`custom_id`, `engines`, `create_session`,
`debug`) are documented in [Client](./client.md). For process management,
restarts and updates, see [Deployment](./deployment.md).
