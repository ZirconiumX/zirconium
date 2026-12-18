<p align="center">
  <img src="https://raw.githubusercontent.com/ZirconiumX/zirconium/main/docs/assets/banner.png" alt="Zirconium banner" />
</p>

# Zirconium

A lightweight, plugin-first WhatsApp bot library built on top of [Baileys](https://github.com/WhiskeySockets/Baileys).

[![npm](https://img.shields.io/npm/v/@zirconiumx/zirconium)](https://www.npmjs.com/package/@zirconiumx/zirconium)
[![CI](https://github.com/ZirconiumX/zirconium/actions/workflows/ci.yml/badge.svg)](https://github.com/ZirconiumX/zirconium/actions/workflows/ci.yml)
[![Coverage](https://github.com/ZirconiumX/zirconium/actions/workflows/coverage.yml/badge.svg)](https://github.com/ZirconiumX/zirconium/actions/workflows/coverage.yml)
[![License](https://img.shields.io/npm/l/@zirconiumx/zirconium)](./LICENSE)
[![Node](https://img.shields.io/node/v/@zirconiumx/zirconium)](https://nodejs.org)

## Features

- ESM-only TypeScript for Node.js 20 and newer
- Plugin system where one file can export one or many plugins, with guards for groups, private chats, owners, usage limits and cooldowns
- Messaging helpers for text and link previews, media and albums, stickers (including animated stickers with sound), polls, contacts, forwarding, buttons, carousels, group status updates and rich ("meta") messages
- Pluggable session storage: local files, SQLite, MongoDB, Redis, PostgreSQL and MySQL, each with key enumeration (`listIds`) for Baileys cleanup
- Thin wrapper: the raw Baileys socket is always available as `client.sock`

## Requirements

- Node.js 20 or newer (SQLite session storage requires 22.5 or newer)
- FFmpeg for stickers, voice notes and image conversion (optional otherwise)

## Installation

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

Create `plugins/hello.js`:

```js
export const run = {
   usage: ['hello'],
   category: 'example',
   async: async (m, { client }) => {
      await client.reply(m.chat, `Hello, ${m.pushName}!`, m)
   }
}
```

Send `.hello` to the bot. A complete runnable bot is available in [`example/`](./example).

## Documentation

| Guide                                                      | What it covers                                   |
| ---------------------------------------------------------- | ------------------------------------------------ |
| [Documentation index](./docs/index.md)                     | Entry point for the full documentation set       |
| [Getting started](./docs/getting-started.md)               | Install the package and run your first bot       |
| [Client](./docs/client.md)                                 | Connection options, client members and lifecycle |
| [Configuration](./docs/configuration.md)                   | Global config, client settings and utilities     |
| [Plugins](./docs/plugins.md)                               | Plugin fields, context, guards and the registry  |
| [Messages](./docs/messages.md)                             | Message context and every messaging helper       |
| [Events](./docs/events.md)                                 | Semantic events and raw Baileys events           |
| [Sessions](./docs/sessions.md)                             | Session backends and lifecycle                   |
| [Socket configuration](./docs/socket-config.md)            | Baileys socket options that matter in production |
| [Deployment](./docs/deployment.md)                         | Running and operating a bot                      |
| [Troubleshooting](./docs/troubleshooting.md)               | Common failures and how to resolve them          |
| [FAQ](./docs/faq.md)                                       | Frequently asked questions                       |
| [Migration from Baileys](./docs/migration-from-baileys.md) | Move an existing Baileys bot to Zirconium        |

## Client

```js
const client = new Client(connectionOptions, baileysSocketOptions)
```

### Connection options

| Option                | Default                                 | Description                                                          |
| --------------------- | --------------------------------------- | -------------------------------------------------------------------- |
| `custom_id`           | -                                       | Identifier used for bot detection (required)                         |
| `engines`             | -                                       | Array of Baileys-compatible engines; the first valid one is used (required) |
| `pairing`             | QR code                                 | `{ state: true, number, code? }` to pair with a code                  |
| `create_session`      | `{ type: 'local', session: 'session' }` | Session backend                                                      |
| `plugsdir`            | `plugins`                               | Plugin directory                                                     |
| `prefixes`            | `Config.prefixes`                       | Command prefixes                                                     |
| `online`              | Baileys default                         | Marks the bot as online after connecting                             |
| `presence`            | -                                       | Presence behaviour (reserved)                                        |
| `bypass_disappearing` | `false`                                 | Replies are not sent as disappearing messages                        |
| `stealth`             | -                                       | Best-effort device spoofing: `ios`, `android`, `web` or `desktop`     |
| `bot`                 | -                                       | `(id) => boolean` used to mark bot senders in `m.isBot`               |
| `setting`             | `{}`                                    | Free-form bot settings exposed as `client.setting`                   |
| `debug`               | `false`                                 | Debug logs, plugin cache busting and hot reload                       |
| `server`, `multiple`  | -                                       | Reserved                                                             |

The second argument is passed to `makeWASocket` (`browser`, `version`, `logger`, and so on). Zirconium provides `auth`, `logger` and the resolved version.

### Client members

| Member                                      | Description                                            |
| ------------------------------------------- | ------------------------------------------------------ |
| `client.sock`                               | Raw Baileys `WASocket`                                 |
| `client.ev`                                 | Raw Baileys event emitter (`client.sock.ev`)           |
| `client.socket`                             | Getter that throws `NOT_CONNECTED` when no socket exists |
| `client.user`                               | Bot contact once connected                             |
| `client.ready`                              | Connection state                                       |
| `client.plugins`                            | `PluginRegistry`                                       |
| `client.setting`                            | Settings passed in the options                         |
| `client.context`                            | Extra values injected into every plugin context        |
| `client.limits`                             | Optional `LimitStore` for plugins with `limit`         |
| `client.connect()` / `close()` / `logout()` | Lifecycle methods                                      |
| `client.loadPlugins()` / `reload()`         | Plugin management                                      |

## Messaging helpers

All helpers are methods of `Client` and take the chat JID as their first argument:

```js
// Text
await client.reply(chat, 'Hello!', m)
await client.sendReact(chat, '🔥', m.key)
await client.sendProgress(chat, 'Done!', m)
await client.sendMessageModify(chat, 'Look', m, { title: 'Title', url, thumbnail })
await client.sendMessageModifyV2(chat, 'Look', 'fake quoted text', { title: 'Title', url })
await client.sendMessageVerify(chat, 'Look', 'fake quoted text')
await client.sendFromAI(chat, 'Hi!', m)

// Media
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

// Polls, contacts, forwarding
await client.sendPoll(chat, 'Do you like it?', { options: ['Yes', 'No'] })
await client.pollResult(chat, { name: 'Demo', votes: [{ name: 'Yes', count: 10 }] })
await client.sendContact(chat, [{ name: 'Alice', number: '628123' }], m)
await client.copyNForward(chat, m)

// Interactive messages
await client.sendIAMessage(chat, buttons, m, { header: '', content: 'Hi!', footer: '' })
await client.sendCarousel(chat, cards, m, { content: 'Hi!' })
await client.replyButton(chat, buttons, m, { text: 'Hi', footer: '© Bot' })

// Group status and rich messages
await client.groupStatus(groupJid, { text: 'Hi!', background: '#FF0000', color: '#222222' })
await client.sendMetaMsg(chat, [{ text: 'Hello' }, { table: { headers: ['A'], rows: [['1']] } }], m)
```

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

A file can export an array of plugins. Entries without `usage` run as non-command plugins on every message.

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

Every raw Baileys event remains available through `client.sock.ev`.

## Message context

Message handlers and plugins receive a normalized context:

```ts
interface MessageContext {
   // Identity
   key: WAMessageKey
   id: string
   chat: string
   sender: string
   fromMe: boolean
   isGroup: boolean
   isBot: boolean
   broadcast: boolean
   pushName: string
   messageTimestamp: number

   // Content
   message: WAMessage
   msg: unknown // unwrapped message content
   mtype: string
   text: string // caption or conversation text
   body: string // full text used for command parsing
   mentionedJid: string[]
   quoted: MessageContext | null

   // Media metadata (when relevant)
   isMedia?: boolean
   media?: 'image' | 'video' | 'audio' | 'document' | 'sticker'
   mimetype?: string
   fileLength?: number
   isAudio?: boolean
   ptt?: boolean
   isSticker?: boolean
   isAnimatedSticker?: boolean
   poll?: { name: string; options: string[]; multiselect: boolean }

   // Actions
   reply(text: string, options?: ReplyOptions): Promise<WAMessage | undefined>
   react(emoji: string): Promise<void>
   download(): Promise<Buffer>
}
```

`quoted` is a nested context one level deep, and `download()` returns a `Buffer` for media messages.

## Sessions

```js
create_session: { type: 'local', session: 'session' }
create_session: { type: 'sqlite', session: 'bot', config: 'data/session.sqlite' }
create_session: { type: 'mongo', session: 'bot', config: 'mongodb://localhost:27017' }
create_session: { type: 'redis', session: 'bot', config: 'redis://localhost:6379' }
create_session: { type: 'postgres', session: 'bot', config: 'postgres://user:pass@localhost/db' }
create_session: { type: 'mysql', session: 'bot', config: 'mysql://user:pass@localhost/db' }
```

Database drivers are optional peer dependencies; install only the ones you use. The local backend is file-compatible with Baileys' multi-file auth state. Every bundled store implements `listIds(type)`, which Baileys uses to clean up `message-secret` records.

## Configuration and utilities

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

The API reference is generated with TypeDoc using `npm run docs:api`.

## Contributing

Issues and pull requests are welcome.

## License

MIT
