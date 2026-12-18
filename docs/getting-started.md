# Getting started

This guide takes you from a fresh install to a running WhatsApp bot with a
first plugin.

## Requirements

- Node.js 20 or newer. SQLite session storage uses the built-in `node:sqlite`
  module, which requires Node 22.5 or newer.
- A WhatsApp account for the bot number.
- FFmpeg in `PATH` if you use stickers, voice notes or image conversion. The
  rest of the library works without it.

Zirconium is ESM-only. Use `import` (or a dynamic `import()` from CommonJS),
not `require`. In a `.js` project, set `"type": "module"` in `package.json`.

## Install

```bash
npm install @zirconiumx/zirconium baileys
```

`baileys` is a peer dependency (`>=7.2.3 <8`) and provides the WhatsApp engine
you pass to the client. Database drivers for session storage are optional peer
dependencies; install only the backend you use.

## Create the bot

Create `index.js`:

```js
import * as baileys from 'baileys'
import { Client, Config } from '@zirconiumx/zirconium'

Config.setup({
   owner: '6285xxxxxxxx',
   prefixes: ['.']
})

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
client.on('error', (error) => console.error(error))
```

The constructor loads plugins and starts the connection, so register listeners
right after creating the client. `custom_id` identifies the bot, and `engines`
must contain a Baileys-compatible engine. `create_session` defaults to
`{ type: 'local', session: 'session' }`, and `plugsdir` defaults to `plugins`.

## Configure owner and prefixes

`Config.setup()` sets values shared by the library and plugins:

```js
import { Config } from '@zirconiumx/zirconium'

Config.setup({
   owner: '6285xxxxxxxx',
   ownerName: 'Your Name',
   prefixes: ['.', '!'],
   header: 'My Bot',
   footer: '© My Bot'
})
```

- `owner` is the phone number used by owner-only plugins. Include the country
  code; non-digits are stripped when it is compared with the sender.
- `prefixes` is the list of command prefixes. The default is
  `['.', '#', '!', '/']`.
- `ownerName`, `header` and `footer` are free-form strings that plugins and
  menus can read.
- `error` is the message sent to the chat when a plugin throws, unless the
  plugin sets `error: false`.

You can also pass `prefixes` to the `Client` constructor. A non-empty
`prefixes` option takes precedence over `Config.prefixes`.

## Pairing code or QR code

By default the client emits a QR string through the `qr` event. Scan it from
WhatsApp under **Linked devices → Link a device**:

```js
client.on('qr', (qr) => console.log('QR string:', qr))
```

To log in with a pairing code instead, pass:

```js
pairing: { state: true, number: '6285xxxxxxxx' }
```

The `pairing` event receives the code. Enter it in WhatsApp under
**Linked devices → Link with phone number instead**. `number` is the bot's
WhatsApp number with country code; non-digits are stripped. You can request a
specific 8-character alphanumeric code with `code`:

```js
pairing: { state: true, number: '6285xxxxxxxx', code: 'ZIRCON01' }
```

Set `state: false` to scan a QR code even when the `pairing` object is present.
After the device is registered, the stored session is reused and no code or QR
is requested.

## Project layout

A minimal bot looks like this:

```
my-bot/
├── index.js
├── package.json
├── plugins/
│   └── hello.js
└── session/
```

- `index.js` creates the client.
- `plugins/` is the default `plugsdir`. ESM files (`.js`, `.mjs`) are loaded
  recursively from it.
- `session/` holds the authentication state for the default local backend and
  is created on first run. Keep it out of version control. With a database
  backend, `session` is used as a key prefix instead.
- `package.json` should set `"type": "module"` when you use `.js` files with
  `import`.

## Your first plugin

Create `plugins/hello.js`:

```js
export const run = {
   usage: ['hello'],
   category: 'example',
   async: async (m, { client }) => {
      await client.reply(m.chat, `Hello, ${m.pushName || 'there'}!`, m)
   }
}
```

Restart the bot, then send `.hello` (or use another configured prefix) to the
bot. `usage` lists the command aliases. Omit it to run the plugin on every
message that does not match a command. A file can also export an array of
plugins.

With `debug: true`, the plugin directory is watched and plugins reload 300 ms
after a change. You can also call `client.reload()`.

## Run the example bot

The repository includes a complete bot in `example/`. From the repository root:

```bash
npm install
npm run build
node example/index.js
```

`npm run build` compiles the library to `dist/`; the example imports the package
by name, so it needs the build output.

To set the timezone or enable debug logs, copy the example environment file and
load it:

```bash
cp example/.env.example example/.env
node --env-file=example/.env example/index.js
```

Before starting, edit `example/config.json`:

- `owner`: your WhatsApp number.
- `pairing.number`: the bot number, with country code and without `+`.
- `pairing.code`: optional 8-character pairing code.
- `pairing.state`: set to `false` to scan a QR code.

Then link the device from WhatsApp under **Linked devices**. Once connected,
try `.menu`, `.ping`, `.hello` or `.sticker` (reply to an image or video with
`.sticker`). The [example README](../example/README.md) lists every command.

## Where to go next

- [Documentation index](./index.md)
- [Client](./client.md)
- [Configuration](./configuration.md)
- [Plugins](./plugins.md)
- [Messages](./messages.md)
- [Events](./events.md)
- [Sessions](./sessions.md)
- [Socket configuration](./socket-config.md)
- [Migrating from Baileys](./migration-from-baileys.md)
- [Example bot](../example/README.md)
