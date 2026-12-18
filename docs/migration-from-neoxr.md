# Migrating from @neoxr/wb

Zirconium targets the `@neoxr/wb` v6 feature set, but it is ESM-only, written in
TypeScript, and moves the messaging helpers from the socket to the `Client`
instance. Most helper names and connection option names are unchanged, so a
migration is mostly a change of wiring, not of bot logic.

> The `@neoxr/wb` snippets below follow the neoxr-bot style and are illustrative:
> exact option names vary between neoxr versions. The Zirconium side matches this
> repository's API exactly.

## Concept mapping

| Topic               | `@neoxr/wb` style                                                       | Zirconium                                                                                                       |
| ------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Client construction | `const waSocket = new Socket(...)`, then `const client = waSocket.sock` | `const client = new Client(connectionOptions, socketOptions)`                                                   |
| Pairing             | pairing flag + phone number on the socket wrapper, QR otherwise         | `pairing: { state: true, number: '6285...' }`; omit it or use `state: false` for QR                             |
| Session             | a `session` folder or auth state handed to the socket                   | `create_session: { type: 'local', session: 'session' }`, or a database backend                                  |
| Plugin `run`        | CommonJS `exports.run = { ... }`                                        | ESM `export const run = { ... }` (one object or an array)                                                       |
| Helpers             | attached to `waSocket.sock` (`client.reply`, `client.sendFile`, ...)    | methods of `Client` (`client.reply`, `client.sendFile`, ...); `client.sock` stays raw                           |
| Database            | `global.db` (`global.db.setting`, `global.db.users`, ...)               | `client.context.db = db` (spread into every plugin context) plus `client.setting` for bot settings              |
| Status strings      | `global.status` (`global.status.error`, `global.status.wait`, ...)      | `Config.error` for the executor's error reply; keep your own strings in `client.setting` or `client.context`    |
| Menu / registry     | the loader's plugin table, grouped by hand                              | `client.plugins` (`PluginRegistry` with `categories`, `commands`, `list`, `commandNames`, `get`, `has`, `size`) |
| Config              | `global.config` / setting files                                         | `Config.setup({ owner, ownerName, header, footer, prefixes, error })` plus `client.setting`                     |
| Raw socket          | `waSocket.sock` (helpers mixed in)                                      | `client.sock` (may be `undefined` before connect), `client.socket` (throws `NOT_CONNECTED`), `client.ev`        |

## 1. Create the client

Before:

```js
// @neoxr/wb style
const { Socket } = require('@neoxr/wb')

const waSocket = new Socket({ session: 'session' /* ...connection options */ })
const client = waSocket.sock
```

After:

```js
// Zirconium
import * as baileys from 'baileys'
import { Client, Config } from '@zirconiumx/zirconium'

Config.setup({ owner: '6285xxxxxxxx', prefixes: ['.', '!'] })

const client = new Client({
   custom_id: 'my-bot',
   engines: [baileys],
   pairing: { state: true, number: '6285xxxxxxxx' },
   create_session: { type: 'local', session: 'session' },
   plugsdir: 'plugins',
   setting: { prefix: '.' },
   debug: false
})

client.on('pairing', (code) => console.log('Pairing code:', code))
client.on('ready', () => console.log('Connected'))
client.on('error', (error) => console.error(error))
```

- `custom_id` and `engines` are required. `engines` is an array of
  Baileys-compatible engines; the first valid one wins.
- The constructor loads plugins and connects automatically. `client.connect()` is
  available if you closed the socket earlier.
- With `pairing.state: true` Zirconium requests a pairing code on the first QR and
  emits `pairing`; otherwise it emits `qr`.

## 2. The plugin `run` contract

Before:

```js
// plugins/example.js - @neoxr/wb style
exports.run = {
   usage: ['example'],
   category: 'misc',
   async: async (m, { client, text, isPrefix, command }) => {
      if (!text) return client.reply(m.chat, global.status.invalid, m)
      if (!global.db.setting.prefix) return client.reply(m.chat, global.status.error, m)
      client.reply(m.chat, `You said: ${text}`, m)
   },
   error: true
}
```

After:

```js
// plugins/example.js - Zirconium (ESM)
import { Config } from '@zirconiumx/zirconium'

export const run = {
   usage: ['example'],
   category: 'misc',
   async: async (m, { client, text, prefix, command, setting, db }) => {
      if (!text) return client.reply(m.chat, 'Send some text: .example hello', m)
      if (!setting.prefix) return client.reply(m.chat, Config.error, m)
      await client.reply(m.chat, `You said: ${text}`, m)
   },
   error: true
}
```

Notes:

- `exports.run` becomes `export const run`. A file may export an array of plugins.
- The context keeps `client`, `m`, `body`, `prefix`, `command`, `args` and `text`.
- `isPrefix` is gone: `prefix` is the matched prefix string (`''` for a
  non-command plugin), so test `if (prefix)` instead.
- `command` is lowercased, or `null` for non-command plugins.
- `setting` is `ctx.setting`, the same object as `client.setting`; every value
  from `client.context` (here `db`) is spread into the context as well.
- Plugins without `usage` run on every message that does not match a command.
- See [Plugins](./plugins.md).

## 3. Helpers live on Client

Before:

```js
// @neoxr/wb style - helpers are attached to the socket
const client = waSocket.sock

await client.reply(m.chat, 'Hello', m)
await client.sendFile(m.chat, './photo.jpg', 'photo.jpg', 'Caption', m)
```

After:

```js
// Zirconium - the same helper names, on the Client
await client.reply(m.chat, 'Hello', m)
await client.sendFile(m.chat, './photo.jpg', 'photo.jpg', 'Caption', m)

// the raw Baileys socket is still there when you need it
await client.sock.sendMessage(m.chat, { text: 'raw Baileys' })
```

`client.sock` is the raw `WASocket` and can be `undefined` before the socket is
created. `client.socket` is a getter that throws a `ZirconiumError` with code
`NOT_CONNECTED` in that case. `client.ev` is the raw Baileys event emitter. See
[Messaging helpers](./messages.md).

## 4. Database and status globals

Before:

```js
// @neoxr/wb style
global.db = await Database.connect('data/database.json')
global.status = {
   wait: 'Please wait...',
   error: 'An error occurred.',
   invalid: 'Invalid input.'
}
```

After:

```js
// Zirconium
import * as baileys from 'baileys'
import { Client, Config } from '@zirconiumx/zirconium'

const db = await Database.connect('data/database.json')

Config.setup({
   owner: '6285xxxxxxxx',
   error: 'An error occurred.'
})

const client = new Client({
   custom_id: 'my-bot',
   engines: [baileys],
   create_session: { type: 'local', session: 'session' },
   setting: { prefix: '.', menu: 'dynamic' },
   debug: false
})

client.context.db = db // available as ctx.db in every plugin
client.context.status = { wait: 'Please wait...', invalid: 'Invalid input.' }
client.limits = {
   get: (id) => db.get(`limits.${id}`, 15),
   set: (id, value) => db.set(`limits.${id}`, value)
}
```

- There is no global database: each `Client` has its own `context`, `setting` and
  optional `limits`.
- `Config.error` is the message the executor replies with when a plugin throws
  (unless the plugin sets `error: false`). Other status strings have no special
  meaning; keep them in your own settings or context.
- `Config` is static and process-wide. In a multi-tenant process prefer
  `client.setting`.

## 5. Menu and the plugin registry

In the neoxr style, a menu plugin usually walks the loader's plugin table by
hand:

```js
// @neoxr/wb style - pluginTable is whatever global your loader exposes
exports.run = {
   usage: ['menu'],
   category: 'main',
   async: async (m, { client }) => {
      const lines = []
      for (const plugin of pluginTable) {
         if (plugin.hidden) continue
         lines.push(`${plugin.category ?? 'other'}: ${plugin.usage?.[0]}`)
      }
      client.reply(m.chat, lines.join('\n'), m)
   }
}
```

In Zirconium, `client.plugins` is a `PluginRegistry`:

```js
// plugins/menu.js - Zirconium
export const run = {
   usage: ['menu'],
   category: 'main',
   async: async (m, { client }) => {
      const lines = []
      for (const [category, plugins] of client.plugins.categories) {
         lines.push(`*${category.toUpperCase()}*`)
         for (const plugin of plugins) {
            if (plugin.hidden) continue
            const names = Array.isArray(plugin.usage) ? plugin.usage : [plugin.usage]
            lines.push(`- ${names.filter(Boolean).join(', ')}`)
         }
      }
      await client.reply(m.chat, lines.join('\n'), m)
   }
}
```

Useful registry members: `commands` (`Map<command, Plugin>`), `categories`,
`list`, `nonCommand`, `commandNames`, `get(name)`, `has(name)` and `size`.

## 6. Session migration

The local session backend is file-compatible with Baileys' multi-file auth state:
one JSON file per key, with the same `BufferJSON` encoding. If your neoxr bot
stores its session as a Baileys-style folder (the common case), point Zirconium at
the same folder and keep the login:

```js
create_session: { type: 'local', session: 'session' }
```

Back the folder up first. If the old bot used a different session layout, either
pair the device again or implement a `SessionStore` for your storage.

Database-backed sessions use the same option with another type:

```js
create_session: { type: 'sqlite', session: 'bot', config: 'data/session.sqlite' }
create_session: { type: 'mongo', session: 'bot', config: 'mongodb://localhost:27017' }
create_session: { type: 'redis', session: 'bot', config: 'redis://localhost:6379' }
create_session: { type: 'postgres', session: 'bot', config: 'postgres://user:pass@localhost/db' }
create_session: { type: 'mysql', session: 'bot', config: 'mysql://user:pass@localhost/db' }
```

If you wire authentication yourself, `createSession(engine, options)` is exported
and returns `{ state, saveCreds, store }`:

```js
import * as baileys from 'baileys'
import { createSession, resolveEngine } from '@zirconiumx/zirconium'

const engine = resolveEngine([baileys])
const { state, saveCreds, store } = await createSession(engine, {
   type: 'mongo',
   session: 'my-bot',
   config: 'mongodb://localhost:27017'
})
```

`client.logout()` logs out and clears the session; `client.close()` keeps it for
the next start. See [Sessions](./sessions.md).

## 7. Behavioral differences

- **Helpers moved to `Client`.** `waSocket.sock` is now `client.sock` and stays a
  raw Baileys socket. Helper names and their chat-first arguments are unchanged.
- **Declarative plugin guards.** `group`, `private`, `bot`, `owner`, `cooldown` and
  `limit` are plugin fields checked by the executor. A plugin that fails a guard is
  silently skipped. `limit` only works when `client.limits` is set, and owner
  matching also understands LIDs (`participantAlt` / `remoteJidAlt`).
- **Error handling.** A thrown plugin error is logged and answered with
  `Config.error`, unless the plugin sets `error: false`.
- **Button validation.** `sendIAMessage` and `sendCarousel` throw
  `INVALID_BUTTONS` before sending when quick replies and call-to-action buttons
  are mixed, when there are more than 10 quick replies, or more than 3 CTAs.
  WhatsApp does not render those combinations.
- **Best-effort features.** `photo_live` (requires a video source; sends the first
  frame plus a motion video), sticker `meta` / `premium` flags, `sendFromAI`,
  interactive `v2`, `groupStatus` private audiences and `ads` link previews are
  implemented against the proto but may not render on every WhatsApp client.
- **Rejected options.** `lock` for stickers and `ratio` / `icon` for
  `sendMessageModify` throw a `ZirconiumError` with code `NOT_SUPPORTED`. Remove
  them from your calls.
- **ESM only.** No `require` / `module.exports`; use `import` and `export`.
- **Naming.** Connection options keep neoxr's snake_case (`create_session`,
  `bypass_disappearing`, ...); messaging helper options are camelCase.

## Checklist

- [ ] Set `"type": "module"` (or use `.mjs`) and convert `require` to `import`.
- [ ] Convert `exports.run` to `export const run`.
- [ ] Replace `const client = waSocket.sock` with `new Client(...)`.
- [ ] Reuse the Baileys-compatible session folder, or configure a database backend.
- [ ] Move `global.db` to `client.context.db` and bot settings to `client.setting`.
- [ ] Replace `global.status.error` with `Config.error` (or your own string).
- [ ] Read menus from `client.plugins` instead of a global plugin table.
- [ ] Remove `lock`, `ratio` and `icon` options.
- [ ] Test buttons, media and rich messages on a real device.
