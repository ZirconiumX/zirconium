# Migrating from plain Baileys

Zirconium is a thin wrapper around Baileys, not a replacement. The same
`WASocket` runs underneath, so you can migrate one piece at a time: start with
`Client`, keep your existing socket options, and move message handling to
semantic events and plugins when you are ready.

## A minimal Baileys app

The following bot uses Baileys directly:

```js
// bot.js - plain Baileys
import {
   DisconnectReason,
   fetchLatestBaileysVersion,
   makeWASocket,
   useMultiFileAuthState
} from 'baileys'

async function start() {
   const { state, saveCreds } = await useMultiFileAuthState('session')
   const { version } = await fetchLatestBaileysVersion()

   const sock = makeWASocket({ version, auth: state })

   sock.ev.on('creds.update', saveCreds)

   sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
      if (qr) console.log('Scan this QR:', qr)
      if (connection === 'open') console.log('connected')
      if (connection === 'close') {
         const code = lastDisconnect?.error?.output?.statusCode
         if (code !== DisconnectReason.loggedOut) void start()
      }
   })

   sock.ev.on('messages.upsert', ({ messages, type }) => {
      if (type !== 'notify') return
      for (const msg of messages) {
         if (!msg.message || msg.key.fromMe) continue
         const chat = msg.key.remoteJid
         const text = msg.message.conversation ?? msg.message.extendedTextMessage?.text ?? ''
         if (text === '.ping') {
            void sock.sendMessage(chat, { text: 'Pong!' }, { quoted: msg })
         }
      }
   })
}

void start()
```

The same bot with Zirconium:

```js
// bot.js - Zirconium
import * as baileys from 'baileys'
import { Client, Config } from '@zirconiumx/zirconium'

Config.setup({ owner: '6285xxxxxxxx', prefixes: ['.'] })

const client = new Client({
   custom_id: 'my-bot',
   engines: [baileys],
   create_session: { type: 'local', session: 'session' },
   plugsdir: 'plugins',
   debug: false
})

client.on('qr', (qr) => console.log('Scan this QR:', qr))
client.on('ready', () => console.log('connected'))
client.on('error', (error) => console.error(error))

// Optional: a plain handler next to the plugin system
client.on('message', (m) => {
   if (m.body === '.ping') void client.reply(m.chat, 'Pong!', m)
})
```

The same command as a plugin (drop the manual handler if you use it):

```js
// plugins/ping.js
export const run = {
   usage: ['ping'],
   category: 'example',
   async: async (m, { client }) => {
      await client.reply(m.chat, 'Pong!', m)
   }
}
```

To request a pairing code instead of scanning a QR code:

```js
const client = new Client({
   custom_id: 'my-bot',
   engines: [baileys],
   pairing: { state: true, number: '6285xxxxxxxx' },
   create_session: { type: 'local', session: 'session' },
   debug: false
})

client.on('pairing', (code) => console.log('Pairing code:', code))
```

## Before and after by concern

You do not have to migrate everything at once. Each concern below is independent:
the raw socket stays available while you move the rest.

### Session

Before, you create the auth state and persist credentials yourself:

```js
// Baileys
const { state, saveCreds } = await useMultiFileAuthState('session')
const sock = makeWASocket({ auth: state })
sock.ev.on('creds.update', saveCreds)
```

After, `create_session` names the backend and Zirconium wires `creds.update`:

```js
// Zirconium
const client = new Client({
   custom_id: 'my-bot',
   engines: [baileys],
   create_session: { type: 'local', session: 'session' },
   debug: false
})
```

The local backend reads and writes the same files as `useMultiFileAuthState`, so
an existing `session/` folder keeps working. Change `type` and `config` to move
the session into SQLite, MongoDB, Redis, PostgreSQL or MySQL. See
[Sessions](./sessions.md).

### Events

Before, you filter raw Baileys events and unwrap the message yourself:

```js
// Baileys
sock.ev.on('connection.update', ({ connection, qr }) => {
   if (qr) console.log('QR:', qr)
   if (connection === 'open') console.log('connected')
})

sock.ev.on('messages.upsert', ({ messages, type }) => {
   if (type !== 'notify') return
   for (const msg of messages) {
      if (!msg.message || msg.key.fromMe) continue
      const text = msg.message.conversation ?? msg.message.extendedTextMessage?.text ?? ''
      console.log(msg.key.remoteJid, text)
   }
})
```

After, the same information arrives as semantic events with a normalized
context:

```js
// Zirconium
client.on('qr', (qr) => console.log('QR:', qr))
client.on('ready', () => console.log('connected'))

client.on('message', (m) => {
   if (m.fromMe) return
   console.log(m.chat, m.body)
})

client.on('group.add', ({ chat, participants }) => {
   console.log(`${participants.length} joined ${chat}`)
})
```

`m.body` is ready for parsing, `m.quoted` is the quoted context and
`m.download()` returns media as a `Buffer`. Every raw event is still available on
`client.ev`. See [Events](./events.md).

### Commands

Before, you parse prefixes and arguments in the message handler:

```js
// Baileys
const text = msg.message?.conversation ?? msg.message?.extendedTextMessage?.text ?? ''
if (text.startsWith('.')) {
   const [command, ...args] = text.slice(1).trim().split(/\s+/)
   if (command === 'ping') {
      await sock.sendMessage(chat, { text: 'Pong!' }, { quoted: msg })
   }
   if (command === 'echo') {
      await sock.sendMessage(chat, { text: args.join(' ') }, { quoted: msg })
   }
}
```

After, each command is a plugin file and the executor parses the prefix,
command, `args` and `text` for you:

```js
// plugins/ping.js
export const run = {
   usage: ['ping'],
   category: 'example',
   async: async (m, { client }) => {
      await client.reply(m.chat, 'Pong!', m)
   }
}
```

```js
// plugins/echo.js
export const run = {
   usage: ['echo'],
   category: 'example',
   async: async (m, { client, text }) => {
      await client.reply(m.chat, text || 'Nothing to echo.', m)
   }
}
```

Prefixes come from `prefixes` in the client options or `Config.prefixes`. Guards
replace the `if` checks you would otherwise write: `group`, `private`, `owner`,
`bot`, `cooldown` and `limit`. See [Plugins](./plugins.md).

### Helpers

Before, you build the proto content for every send:

```js
// Baileys
await sock.sendMessage(chat, { text: 'Pong!' }, { quoted: msg })
await sock.sendMessage(chat, { image: { url: './photo.jpg' }, caption: 'Hello' }, { quoted: msg })
await sock.sendMessage(chat, { react: { text: '🔥', key: msg.key } })
```

After, the helpers take the chat and the optional context:

```js
// Zirconium
await client.reply(chat, 'Pong!', m)
await client.sendFile(chat, './photo.jpg', 'photo.jpg', 'Hello', m)
await client.sendReact(chat, '🔥', m.key)

// inside a plugin or message handler
await m.reply('Short form')
await m.react('🔥')
const buffer = await m.download()
```

`sendFile` detects the media type, and there are helpers for stickers, albums,
polls, contacts, forwarding, buttons, carousels, group status and rich messages.
See [Messaging helpers](./messages.md).

### Raw socket

Before, everything goes through `sock`:

```js
// Baileys
sock.ev.on('groups.update', console.log)
await sock.sendMessage(chat, { text: 'Sent through Baileys' })
const metadata = await sock.groupMetadata(chat)
```

After, the same calls stay available next to the wrapper:

```js
// Zirconium
client.ev.on('groups.update', console.log)
await client.sock.sendMessage(chat, { text: 'Sent through Baileys' })
const metadata = await client.socket.groupMetadata(chat)
```

`client.sock` is the `WASocket` and may be `undefined` before it exists.
`client.socket` is a getter that throws `NOT_CONNECTED` instead, and `client.ev`
is `client.sock.ev`. See [Keeping raw Baileys](#keeping-raw-baileys).

## What Zirconium handles for you

| Concern           | Plain Baileys                                       | Zirconium                                                                           |
| ----------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Auth / session    | `useMultiFileAuthState` and `creds.update` yourself | `create_session` store, `saveCreds` wiring, atomic writes                           |
| Reconnect         | your own backoff and logout handling                | reconnect policy in `Connection`                                                    |
| Events            | raw `sock.ev` events                                | semantic events (`message`, `group.add`, ...) plus raw `client.ev`                  |
| Serialization     | unwrap and read the message yourself                | `MessageContext` with `body`, `quoted`, media flags, `reply` / `react` / `download` |
| Commands          | your own parser                                     | plugin loader, registry and executor with guards                                    |
| Messaging helpers | `sock.sendMessage` building proto content           | `client.reply`, `client.sendFile`, `client.sendSticker`, ...                        |

- **Session store.** `create_session` supports local files, SQLite, MongoDB,
  Redis, PostgreSQL and MySQL. Credentials are saved on `creds.update`; the local
  store is Baileys multi-file compatible and writes atomically.
- **Reconnect policy.** Baileys owns reconnection and reuses the same socket and
  caches across attempts. Zirconium maps the status codes and performs the side
  effects: `515` reconnects immediately, `401` clears the session and reports
  `LOGGED_OUT`, `440` / `403` / `411` stop with `CONNECTION_REPLACED` or
  `CONNECTION_REJECTED`, and everything else backs off exponentially (up to 30 s
  with jitter).
- **Event mapping.** `messages.upsert` (`notify`) becomes `message` (after
  serialization), status broadcasts become `stories`, revokes become
  `message.delete`, receipts `message.receipt`, group participant updates
  `group.add` / `group.remove` / `group.promote` / `group.demote`, join requests
  `group.request`, calls `caller`, poll updates `poll`, plus `presence.update` and
  `lid-mapping`. See [Events](./events.md).
- **Serializer.** Containers (ephemeral, view-once, edited, ...) are unwrapped,
  `body` is ready for command parsing, and the quoted message is available as
  `m.quoted`.

## What Zirconium does not handle

- **Message store / `getMessage`.** Retry resends and message-secret decryption
  (poll votes, edits, reactions, comments) need a store you provide. See
  [Socket configuration](./socket-config.md#message-store-getmessage).
- **Group cache.** Pass `cachedGroupMetadata` if you want to avoid a network
  fetch before every group send. See
  [Socket configuration](./socket-config.md#group-cache-cachedgroupmetadata).
- **Retry counters.** Keep `msgRetryCounterCache` outside the socket so counters
  survive reconnects.
- **User data, limits and menus.** The library has no database. `client.limits`
  is only an interface; you provide the store.
- **Baileys bug fixes or protocol changes.** Zirconium forwards Baileys behavior;
  it does not patch it.

All of these are standard Baileys socket options and can be passed as the second
constructor argument.

## Keeping raw Baileys

The raw socket and event emitter remain available:

```js
// raw events, exactly as in Baileys
client.ev.on('messages.upsert', (update) => console.log(update))
client.ev.on('groups.update', (update) => console.log(update))

// raw sends
await client.sock.sendMessage(chat, { text: 'sent through Baileys' })

// group metadata (client.socket throws NOT_CONNECTED before the socket exists)
const metadata = await client.socket.groupMetadata(chat)
```

- `client.sock` is the `WASocket`; it may be `undefined` before the socket is
  created.
- `client.socket` is a getter that throws a `ZirconiumError` with code
  `NOT_CONNECTED` when no socket exists.
- `client.ev` is `client.sock.ev`.

The second constructor argument is forwarded to `makeWASocket`:

```js
const client = new Client(
   {
      custom_id: 'my-bot',
      engines: [baileys],
      create_session: { type: 'local', session: 'session' },
      debug: false
   },
   {
      version: baileys.DEFAULT_CONNECTION_CONFIG.version,
      browser: baileys.Browsers.ubuntu('Chrome'),
      getMessage: async (key) => messageStore.get(storeKey(key)),
      cachedGroupMetadata: async (jid) => groupCache.get(jid),
      shouldIgnoreJid: (jid) => Boolean(baileys.isJidBroadcast(jid) || baileys.isJidNewsletter(jid))
   }
)
```

Zirconium supplies `auth`, a default `logger`, and the WhatsApp Web version when
you do not pass them. The `online` connection option overrides Baileys'
`markOnlineOnConnect`.

## Migration checklist

Work through this in order. Each item can ship on its own.

- [ ] **Install.** `npm install @zirconiumx/zirconium baileys` on Node.js 20 or
      newer.
- [ ] **Swap the socket.** Replace `makeWASocket` with
      `new Client(connectionOptions, socketOptions)`.
- [ ] **Reuse the session.** Point `create_session` at the existing `session/`
      folder or at your database, and remove your own `useMultiFileAuthState`
      and `creds.update` handler.
- [ ] **Move raw listeners.** Register anything you still need from `sock.ev` on
      `client.ev`.
- [ ] **Move connection handling.** Replace your reconnect code with the `qr`,
      `pairing`, `ready` and `error` events. Check the status-code policy in
      [Socket configuration](./socket-config.md#connection-status-codes).
- [ ] **Move message handling.** Replace the `messages.upsert` parser with
      `client.on('message', (m) => ...)`; `m.body`, `m.quoted`, and `m.download()`
      are ready to use.
- [ ] **Move commands to plugins.** Put one command per file with
      `export const run`, loaded from `plugsdir`.
- [ ] **Replace guards.** Use `group`, `private`, `owner`, `cooldown` and `limit`
      instead of hand-written checks.
- [ ] **Replace sends with helpers** where they save proto work
      (`client.reply`, `sendFile`, `sendSticker`, ...).
- [ ] **Carry over socket options.** Pass `getMessage`, `cachedGroupMetadata`,
      `msgRetryCounterCache` and your ignore list as the second argument. See
      [Socket configuration](./socket-config.md).
- [ ] **Retire the old process.** Run only one process per number and session: a
      second socket using the same credentials disconnects the first with `440`
      (`connectionReplaced`). See
      [Socket configuration](./socket-config.md#one-active-socket-per-number).
- [ ] **Test pairing, a command, a group event and a reconnect** before deleting
      the old bot.

An existing Baileys `session/` folder can be reused as-is because the local
backend is multi-file compatible. To move the session into a database, change
`create_session` instead. See [Sessions](./sessions.md).

## When not to use Zirconium

- **Browser runtimes.** Zirconium targets Node.js >= 20 and relies on Node APIs
  such as `node:fs`, `node:events`, and child processes for FFmpeg. Use Baileys
  directly in a browser.
- **Non-Baileys engines.** `engines` must expose `makeWASocket`, `initAuthCreds`,
  `proto`, and `DisconnectReason`. If your engine or protocol is not
  Baileys-compatible, use it directly.
- **Custom protocols.** Zirconium speaks WhatsApp through Baileys; it is not a
  generic transport layer.
- **CommonJS-only projects.** The package is ESM-only. You can `import()` it from
  CommonJS, but you cannot `require` it.
- **Node < 20.** Not supported.
