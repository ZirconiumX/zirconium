<p align="center">
  <img src="https://raw.githubusercontent.com/ZirconiumX/zirconium/main/docs/assets/banner.png" alt="Zirconium banner" />
</p>

# Zirconium

Lightweight, plugin-first WhatsApp bot library built on top of [Baileys](https://github.com/WhiskeySockets/Baileys).

[![npm](https://img.shields.io/npm/v/@zirconiumx/zirconium)](https://www.npmjs.com/package/@zirconiumx/zirconium)
[![CI](https://github.com/ZirconiumX/zirconium/actions/workflows/ci.yml/badge.svg)](https://github.com/ZirconiumX/zirconium/actions/workflows/ci.yml)
[![Coverage](https://github.com/ZirconiumX/zirconium/actions/workflows/coverage.yml/badge.svg)](https://github.com/ZirconiumX/zirconium/actions/workflows/coverage.yml)
[![License](https://img.shields.io/npm/l/@zirconiumx/zirconium)](./LICENSE)
[![Node](https://img.shields.io/node/v/@zirconiumx/zirconium)](https://nodejs.org)

- ESM-only, TypeScript, Node >= 20
- Plugin system: one file can hold one or many plugins, with guards (group, private, owner, limit, cooldown)
- Full messaging helpers: text and link previews, media and albums, stickers (with sound), polls, contacts, forwarding, buttons and carousels, group status, rich ("meta") messages
- Pluggable session storage: local files, SQLite, MongoDB, Redis, PostgreSQL, MySQL, with key enumeration (`listIds`) for Baileys cleanup
- Thin wrapper: the raw Baileys socket is always available at `client.sock`

## Requirements

- Node.js >= 20 (SQLite sessions need >= 22.5)
- FFmpeg for stickers, voice notes and image conversion (optional otherwise)
- Git

## Install

```bash
npm install @zirconiumx/zirconium baileys
```

## Quick start

```js
import * as baileys from 'baileys'
import { Client, Config } from '@zirconiumx/zirconium'

Config.setup({ owner: '6285xxxxxxxx', prefixes: ['.'] })

const client = new Client({
   custom_id: 'my-bot',
   engines: [baileys],
   pairing: { state: true, number: '6285xxxxxxxx' },
   create_session: { type: 'local', session: 'session' },
   plugsdir: 'plugins',
   debug: false
})

client.on('pairing', (code) => console.log('Pairing code:', code))
client.on('ready', () => console.log('Connected'))
client.on('message', (m) => console.log(m.chat, m.body))
```

Write `plugins/hello.js`:

```js
export const run = {
   usage: ['hello'],
   category: 'example',
   async: async (m, { client }) => {
      await client.reply(m.chat, `Hello, ${m.pushName}!`, m)
   }
}
```

Send `.hello` to the bot. A complete runnable bot lives in [`example/`](./example).

## Client

```js
const client = new Client(connectionOptions, baileysSocketOptions)
```

### Connection options

| Option                | Default                                 | Description                                                          |
| --------------------- | --------------------------------------- | -------------------------------------------------------------------- |
| `custom_id`           | —                                       | Identifier used for bot detection (required)                         |
| `engines`             | —                                       | Array of Baileys-compatible engines, first valid one wins (required) |
| `pairing`             | QR                                      | `{ state: true, number, code? }` for a pairing code                  |
| `create_session`      | `{ type: 'local', session: 'session' }` | Session backend                                                      |
| `plugsdir`            | `plugins`                               | Plugin directory                                                     |
| `prefixes`            | `Config.prefixes`                       | Command prefixes                                                     |
| `online`              | Baileys default                         | Marks the bot online on connect                                      |
| `presence`            | —                                       | Presence behaviour (reserved)                                        |
| `bypass_disappearing` | `false`                                 | Replies are not disappearing                                         |
| `stealth`             | —                                       | Best-effort device spoof: `ios`, `android`, `web`, `desktop`         |
| `bot`                 | —                                       | `(id) => boolean` used to flag bot senders in `m.isBot`              |
| `setting`             | `{}`                                    | Free-form bot settings exposed as `client.setting`                   |
| `debug`               | `false`                                 | Debug logs, plugin cache busting and hot reload                      |
| `server`, `multiple`  | —                                       | Reserved                                                             |

The second argument is passed to `makeWASocket` (`browser`, `version`, `logger`, ...). Zirconium fills `auth`, `logger` and the resolved version for you.

Production socket settings (message store, group cache, retry counters, presence, ignore list and reconnect codes) are covered in [`docs/socket-config.md`](./docs/socket-config.md).

### Client members

| Member                                      | Description                                            |
| ------------------------------------------- | ------------------------------------------------------ |
| `client.sock`                               | Raw Baileys `WASocket`                                 |
| `client.ev`                                 | Raw Baileys event emitter (`client.sock.ev`)           |
| `client.socket`                             | Getter, throws `NOT_CONNECTED` when there is no socket |
| `client.user`                               | Bot contact once connected                             |
| `client.ready`                              | Connection state                                       |
| `client.plugins`                            | `PluginRegistry`                                       |
| `client.setting`                            | Settings passed in the options                         |
| `client.context`                            | Extra values injected into every plugin context        |
| `client.limits`                             | Optional `LimitStore` for plugins with `limit`         |
| `client.connect()` / `close()` / `logout()` | Lifecycle                                              |
| `client.loadPlugins()` / `reload()`         | Plugin management                                      |

### Messaging helpers

All helpers are methods of `Client` and take the chat JID first:

```js
// text
await client.reply(chat, 'Hello!', m)
await client.sendReact(chat, '🔥', m.key)
await client.sendProgress(chat, 'Done!', m)
await client.sendMessageModify(chat, 'Look', m, { title: 'Title', url, thumbnail })
await client.sendMessageModifyV2(chat, 'Look', 'fake quoted text', { title: 'Title', url })
await client.sendMessageVerify(chat, 'Look', 'fake quoted text')
await client.sendFromAI(chat, 'Hi!', m)

// media
await client.sendFile(chat, './image.jpg', 'image.jpg', 'caption', m)
await client.sendFile(chat, buffer, '', '', m, { document: true })
await client.sendFile(chat, './audio.mp3', '', '', m, { ptt: true })
await client.sendPtv(chat, './video.mp4', m)
await client.sendAlbumMessage(
   chat,
   [{ url: './first.jpg' }, { url: './second.jpg', caption: 'Second' }],
   m
)
await client.sendSticker(chat, './image.png', m, { packname: 'Pack', author: 'Me' })

// polls, contacts, forwarding
await client.sendPoll(chat, 'Do you like it?', { options: ['Yes', 'No'] })
await client.pollResult(chat, { name: 'Demo', votes: [{ name: 'Yes', count: 10 }] })
await client.sendContact(chat, [{ name: 'Alice', number: '628123' }], m)
await client.copyNForward(chat, m)

// interactive
await client.sendIAMessage(chat, buttons, m, { header: '', content: 'Hi!', footer: '' })
await client.sendCarousel(chat, cards, m, { content: 'Hi!' })
await client.replyButton(chat, buttons, m, { text: 'Hi', footer: '© Bot' })

// group status and rich messages
await client.groupStatus(groupJid, { text: 'Hi!', background: '#FF0000', color: '#222222' })
await client.sendMetaMsg(chat, [{ text: 'Hello' }, { table: { headers: ['A'], rows: [['1']] } }], m)
```

See [`docs/messages.md`](./docs/messages.md) for every helper with examples.

## Plugins

```js
export const run = {
   usage: ['hello', 'hi'], // aliases; omit to run on every message
   category: 'example',
   group: false,
   private: false,
   owner: false,
   limit: false,
   cooldown: 0,
   error: true,
   async: async (m, ctx) => {
      await ctx.client.reply(m.chat, 'Hello!', m)
   }
}
```

A file can export an array of plugins, and entries without `usage` run as non-command plugins on every message. See [`docs/plugins.md`](./docs/plugins.md).

## Events

```js
client.on('connect', () => {})
client.on('pairing', (code) => {})
client.on('qr', (qr) => {})
client.on('ready', () => {})
client.on('error', (error) => {})

client.on('message', (m) => {})
client.on('stories', (m) => {})
client.on('message.delete', (ctx) => {})
client.on('message.receipt', (ctx) => {})
client.on('group.add', (ctx) => {})
client.on('group.remove', (ctx) => {})
client.on('group.promote', (ctx) => {})
client.on('group.demote', (ctx) => {})
client.on('group.request', (ctx) => {})
client.on('caller', (ctx) => {})
client.on('poll', (ctx) => {})
client.on('presence.update', (ctx) => {})
client.on('lid-mapping', (ctx) => {})
```

Every raw Baileys event is still available through `client.sock.ev`. See [`docs/events.md`](./docs/events.md) for payload details.

## Message context

`message` handlers and plugins receive a normalized context:

```js
{
   key,
      id,
      chat,
      sender,
      fromMe,
      isGroup,
      isBot,
      broadcast,
      pushName,
      messageTimestamp,
      message,
      msg,
      mtype,
      text,
      body,
      mentionedJid,
      quoted,
      isMedia,
      media,
      mimetype,
      fileLength,
      isAudio,
      ptt,
      isSticker,
      isAnimatedSticker,
      poll,
      reply(text, options),
      react(emoji),
      download()
}
```

`quoted` is a nested context (one level), `download()` returns a `Buffer` for media messages.

## Sessions

```js
create_session: { type: 'local', session: 'session' }
create_session: { type: 'sqlite', session: 'bot', config: 'data/session.sqlite' }
create_session: { type: 'mongo', session: 'bot', config: 'mongodb://localhost:27017' }
create_session: { type: 'redis', session: 'bot', config: 'redis://localhost:6379' }
create_session: { type: 'postgres', session: 'bot', config: 'postgres://user:pass@localhost/db' }
create_session: { type: 'mysql', session: 'bot', config: 'mysql://user:pass@localhost/db' }
```

Database drivers are optional peer dependencies; install only the ones you use. The local backend is file-compatible with Baileys' multi-file auth state. Every bundled store also implements `listIds(type)`, which Baileys uses to clean up `message-secret` records. See [`docs/sessions.md`](./docs/sessions.md).

## Config and Utils

```js
import { Config, Utils } from '@zirconiumx/zirconium'

Config.setup({ owner: '6285', header: 'My Bot', prefixes: ['.', '!'] })
await Utils.sleep(500)
Utils.sizeFormat(1_500_000) // '1.43 MB'
await Utils.getBuffer('https://example.com/file.jpg')
```

## Development

```bash
npm install
npm run typecheck
npm test
npm run build
node example/index.js   # after configuring example/config.json
```

The full design and roadmap are in [`DESIGN.md`](./DESIGN.md) and [`ROADMAP.md`](./ROADMAP.md), and the generated API reference is in [`docs/api/README.md`](./docs/api/README.md).

More documentation:

- [`docs/migration-from-neoxr.md`](./docs/migration-from-neoxr.md) — coming from `@neoxr/wb`
- [`docs/migration-from-baileys.md`](./docs/migration-from-baileys.md) — coming from plain Baileys
- [`docs/compatibility.md`](./docs/compatibility.md) — device compatibility matrix
- [`docs/socket-config.md`](./docs/socket-config.md) — production socket settings

## License

MIT
