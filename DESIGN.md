# Zirconium — Design Document

> Lightweight, plugin-first WhatsApp bot library built on top of [Baileys](https://github.com/WhiskeySockets/Baileys).
> ESM-only · TypeScript · Node >= 20.

Status: **v0.1.0** — design finalized and implemented (see `CHANGELOG.md`).

---

## 1. Fixed decisions

| Topic           | Decision                                               |
| --------------- | ------------------------------------------------------ |
| Language        | TypeScript, ESM output plus `.d.ts` declarations       |
| Package name    | `@zirconiumx/zirconium`                                |
| API target      | Full parity with the `@neoxr/wb` v6 feature set        |
| Session storage | Pluggable backends behind one `SessionStore` interface |
| Runtime         | Node.js >= 20                                          |
| Module system   | ESM only                                               |

## 2. Goals and non-goals

### Goals

- Wrap Baileys with a convenient API without hiding it: the raw socket is always reachable as `client.sock`.
- Provide a simple ESM plugin system where one file may declare one or many plugins.
- Offer a complete messaging toolkit: text, media, stickers, polls, contacts, interactive buttons, carousels, group status and rich ("meta") messages.
- Keep session storage pluggable: local files, SQLite, MongoDB, Redis, PostgreSQL and MySQL.
- Ship complete TypeScript types for consumers.
- Keep the core lightweight: database drivers are optional peer dependencies.

### Non-goals

- Zirconium is not a full bot framework. User databases, limits, rentals or dashboards belong to the bot project (see `example/`).
- It does not patch Baileys bugs; it forwards behavior and documents it.
- It does not alter the WhatsApp protocol beyond what Baileys exposes.

## 3. Architecture

```
┌──────────────────────────────────────────────────────────┐
│                        Consumer                          │
│   const client = new Client(opts, baileysOpts)           │
└───────────────────────────┬──────────────────────────────┘
                            │
┌───────────────────────────▼──────────────────────────────┐
│                        Client                            │
│  EventEmitter · lifecycle · helpers · plugin executor    │
├───────────────┬───────────────┬──────────────────────────┤
│   Session     │  Serializer   │         Events           │
│  (auth state) │  (m context)  │  (Baileys → semantic)    │
├───────────────┴───────┬───────┴──────────────────────────┤
│      Plugin loader / registry / executor                 │
├───────────────────────────────┬──────────────────────────┤
│       Message helpers         │      Media pipeline      │
│  text · media · sticker ·     │  file-type · ffmpeg      │
│  interactive · meta · group   │  (child process)         │
└───────────────────────────────┴──────────────────────────┘
                            │
┌───────────────────────────▼──────────────────────────────┐
│                  Engine: Baileys (WASocket)              │
└──────────────────────────────────────────────────────────┘
```

Design principles:

1. **Thin wrapper** — every Baileys capability remains accessible.
2. **Plugin-first** — the core contains no bot logic.
3. **Pluggable** — sessions, the engine and media tooling are replaceable.
4. **Type-safe** — every public API is typed.

## 4. Package structure

```
zirconium/
├─ src/
│  ├─ index.ts               # public exports
│  ├─ core/
│  │  ├─ client.ts           # class Client (façade)
│  │  ├─ connection.ts       # socket lifecycle, pairing, reconnect
│  │  ├─ config.ts           # static Config
│  │  ├─ engine.ts           # engine resolution + Engine type
│  │  ├─ errors.ts           # ZirconiumError
│  │  └─ utils.ts            # shared utilities
│  ├─ message/
│  │  ├─ events.ts           # Baileys → semantic event mapping
│  │  ├─ serialize.ts        # message normalization
│  │  └─ text.ts             # pure text extraction helpers
│  ├─ plugins/
│  │  ├─ index.ts            # subpath barrel (./plugins)
│  │  ├─ loader.ts           # recursive scan + dynamic ESM import
│  │  ├─ registry.ts         # command map, aliases, categories
│  │  ├─ executor.ts         # parsing, guards, middleware chain
│  │  └─ types.ts            # Plugin, PluginContext
│  ├─ session/
│  │  ├─ index.ts            # createSession() + subpath barrel (./session)
│  │  ├─ registry.ts         # session factory registry
│  │  ├─ types.ts            # SessionType, SessionStore, SessionOptions
│  │  ├─ auth.ts             # AuthenticationState over SessionStore
│  │  ├─ codec.ts            # BufferJSON-compatible codec
│  │  ├─ adapter.ts          # lazy loading + shared helpers
│  │  ├─ local.ts            # default multi-file store
│  │  ├─ sqlite.ts           # node:sqlite
│  │  ├─ mongo.ts            # mongodb
│  │  ├─ redis.ts            # ioredis
│  │  ├─ postgres.ts         # pg
│  │  └─ mysql.ts            # mysql2
│  ├─ messaging/
│  │  ├─ index.ts            # subpath barrel (./messaging)
│  │  ├─ text.ts             # reply, react, progress, modify, V2, verify, fromAI
│  │  ├─ media/
│  │  │  ├─ index.ts
│  │  │  ├─ ffmpeg.ts        # conversion pipeline
│  │  │  └─ upload.ts        # sendFile, sendPtv
│  │  ├─ interactive/
│  │  │  ├─ index.ts
│  │  │  ├─ shared.ts        # button conversion, media header
│  │  │  ├─ buttons.ts       # sendIAMessage
│  │  │  ├─ carousel.ts      # sendCarousel
│  │  │  └─ legacy.ts        # replyButton
│  │  ├─ sticker.ts          # sendSticker
│  │  ├─ poll.ts             # sendPoll, pollResult
│  │  ├─ contact.ts          # sendContact
│  │  ├─ forward.ts          # copyNForward
│  │  ├─ group.ts            # groupStatus
│  │  ├─ meta.ts             # sendMetaMsg (rich responses)
│  │  ├─ quote.ts            # QuotedLike resolution
│  │  └─ relay.ts            # raw proto content relay
│  └─ types/
│     ├─ events.ts
│     ├─ message.ts
│     └─ options.ts
├─ example/                  # runnable example bot
├─ docs/                     # topic documentation
├─ test/                     # mirrors src/ (core, message, plugins, session, messaging)
├─ .github/workflows/        # CI, coverage, npm publishing
├─ DESIGN.md
├─ README.md
├─ CHANGELOG.md
├─ LICENSE
├─ package.json
└─ tsconfig.json
```

Subpath entries: `@zirconiumx/zirconium`, `@zirconiumx/zirconium/plugins`, `@zirconiumx/zirconium/session`, `@zirconiumx/zirconium/messaging`.

## 5. Public API

### 5.1 `Client`

```ts
import { Client } from '@zirconiumx/zirconium'

const client = new Client(connectionOpts, baileysOpts)
```

| Member                 | Type                      | Description                                     |
| ---------------------- | ------------------------- | ----------------------------------------------- |
| `client.sock`          | `WASocket`                | Raw Baileys socket                              |
| `client.ev`            | `WASocket['ev']`          | Raw Baileys event emitter                       |
| `client.socket`        | `WASocket` (getter)       | Throws `NOT_CONNECTED` when there is no socket  |
| `client.options`       | `ConnectionOpts`          | Effective connection options                    |
| `client.setting`       | `Record<string, unknown>` | Bot settings from `opts.setting`                |
| `client.plugins`       | `PluginRegistry`          | Loaded plugins                                  |
| `client.context`       | `Record<string, unknown>` | Extra values injected into every plugin context |
| `client.limits`        | `LimitStore \| undefined` | Optional limit backend used by plugins          |
| `client.logger`        | `Logger`                  | Pino logger                                     |
| `client.ready`         | `boolean`                 | Connection state                                |
| `client.user`          | `Contact \| undefined`    | Bot account once connected                      |
| `client.connect()`     | `Promise<void>`           | Called automatically; may be called again       |
| `client.close()`       | `void`                    | Closes the socket, keeps the session            |
| `client.logout()`      | `Promise<void>`           | Logs out and clears the session                 |
| `client.loadPlugins()` | `Promise<string[]>`       | Loads plugins from `plugsdir`                   |
| `client.reload()`      | `Promise<string[]>`       | Clears and reloads every plugin                 |
| `client.on(event, cb)` | `this`                    | Typed semantic events                           |

Messaging helpers are also `Client` methods (see 5.5), for example `client.reply(...)` and `client.sendFile(...)`.

> **Design note.** In `@neoxr/wb` the helpers are attached to `waSocket.sock`. In Zirconium they live on the `Client` instance and the raw socket stays clean. This is a deliberate choice for clean typing; helper names are unchanged.

### 5.2 Connection options

```ts
type SessionType = 'local' | 'mongo' | 'redis' | 'postgres' | 'mysql' | 'sqlite'

interface ConnectionOpts {
   online?: boolean
   presence?: boolean
   bypass_disappearing?: boolean
   server?: boolean
   bot?: (id: string) => boolean
   stealth?: 'ios' | 'android' | 'web' | 'desktop'
   custom_id: string
   pairing?: {
      state: boolean
      number: string | number
      code?: string // 8 alphanumeric characters
   }
   multiple?: boolean
   create_session?: {
      type: SessionType
      session: string // folder name or key prefix
      config?: unknown // connection string for database adapters
      number?: string | number
      owner?: string | number
   }
   setting?: Record<string, unknown>
   engines: unknown[] // [baileys] or another compatible fork
   plugsdir?: string // defaults to 'plugins'
   prefixes?: string[] // defaults to Config.prefixes
   debug: boolean
}
```

Behavior:

- `pairing.state === true` requests a pairing code (number required) and emits `pairing`. `false` emits `qr`.
- `create_session` defaults to `{ type: 'local', session: 'session' }`.
- An engine must expose `makeWASocket`, `initAuthCreds`, `proto` and `DisconnectReason`; `fetchLatestBaileysVersion`, `makeCacheableSignalKeyStore` and `Browsers` are used when present. The first valid engine wins.
- `stealth` maps to a best-effort browser/device profile and is documented as fragile.
- `bypass_disappearing` makes helper replies non-disappearing (`ephemeralExpiration: 0`).

Naming convention: `ConnectionOpts` mirrors `@neoxr/wb` (snake_case), while messaging helper options are camelCase.

### 5.3 Events

Semantic events emitted by `attachEvents`:

```ts
client.on('connect', () => {})
client.on('pairing', (code) => {}) // pairing code for login
client.on('qr', (qrString) => {}) // when pairing.state = false
client.on('error', (err) => {})
client.on('ready', () => {})
client.on('stories', (ctx) => {})
client.on('message', (ctx) => {}) // MessageContext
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

Internal mapping:

| Semantic event                    | Baileys source                                                |
| --------------------------------- | ------------------------------------------------------------- |
| `message`                         | `messages.upsert` (`type === 'notify'`), after serialization  |
| `stories`                         | `messages.upsert` for `status@broadcast`                      |
| `message.delete`                  | `messages.update` with a revoke protocol message or stub type |
| `message.receipt`                 | `message-receipt.update`                                      |
| `group.add/remove/promote/demote` | `group-participants.update`                                   |
| `group.request`                   | `group.join-request`                                          |
| `caller`                          | `call`                                                        |
| `poll`                            | `messages.update` carrying `pollUpdates`                      |
| `presence.update`                 | `presence.update`                                             |
| `lid-mapping`                     | `lid-mapping.update`                                          |

Every raw Baileys event remains available through `client.ev`.

### 5.4 Message context (`m`)

Serialized message passed to events and plugins:

```ts
interface MessageContext {
   // identity
   key: WAMessageKey
   id: string
   chat: string // remoteJid
   sender: string // participant ?? remoteJid
   fromMe: boolean
   isGroup: boolean
   isBot: boolean
   broadcast: boolean
   pushName: string
   messageTimestamp: number

   // content
   message: WAMessage
   msg: unknown // unwrapped content
   mtype: string // 'conversation' | 'imageMessage' | ...
   text: string // caption or conversation
   body: string // full text used for command parsing
   mentionedJid: string[]
   quoted: MessageContext | null

   // media metadata, when relevant
   isMedia?: boolean
   media?: 'image' | 'video' | 'audio' | 'document' | 'sticker'
   mimetype?: string
   fileLength?: number
   isAudio?: boolean
   ptt?: boolean
   isSticker?: boolean
   isAnimatedSticker?: boolean
   poll?: { name: string; options: string[]; multiselect: boolean }

   // actions
   reply(text: string, options?: ReplyOptions): Promise<WAMessage | undefined>
   react(emoji: string): Promise<void>
   download(): Promise<Buffer> // media → Buffer, throws for non-media
}
```

Serialization rules:

1. Empty and purely system messages (`protocolMessage`, `senderKeyDistributionMessage`, `messageContextInfo`) are ignored.
2. Containers are unwrapped with Baileys utilities: ephemeral, view-once (v1/v2), document-with-caption, edited and device-sent messages.
3. `mtype` is the content key after unwrapping.
4. `text` comes from `conversation`, `extendedTextMessage.text`, captions, buttons, lists, templates, interactive bodies and poll names.
5. `body` falls back to button/list/interactive response IDs when there is no text.
6. `quoted` is built from `contextInfo.quotedMessage`, `stanzaId`, `participant` and `remoteJid`, one level deep.
7. `mentionedJid` comes from `contextInfo.mentionedJid`.
8. Messages sent by the account itself (`fromMe`) are still serialized (useful for self-bots) and flagged.

### 5.5 Messaging helpers

Every helper takes a `chat` JID and an optional `m` for quoting. Media sources accept a path, an HTTP(S) URL or a `Buffer`.

#### Text

```ts
client.reply(chat, text, m?, opts?)
client.sendReact(chat, emoji, key)
client.sendProgress(chat, text, m?, { steps?, interval? }?)
client.sendMessageModify(chat, text, m?, opts?)     // title, description, thumbnail, url
client.sendMessageModifyV2(chat, text, quoted, opts?) // fake quote
client.sendMessageVerify(chat, text, fakeQuoteText)
client.sendFromAI(chat, text, m?)                   // AI label, best effort
```

#### Media

```ts
client.sendFile(chat, source, filename, caption, m?, opts?)
// opts: { document, ptt, mimetype, seconds, gifPlayback, viewOnce }
client.sendAlbumMessage(chat, items, m?)            // album: parent message + media items
// items: { url, caption?, type? }[]
client.sendPtv(chat, source, m?)                    // video note, max 10 seconds
```

#### Sticker

```ts
client.sendSticker(chat, source, m?, opts?)
// opts: { packname, author, sound }
// sound: Ogg Opus or MP4/M4A, max 1 MB and 30 seconds
```

#### Polls and contacts

```ts
client.sendPoll(chat, name, { options, multiselect }, m?)
// options: (string | { name, image? })[]
client.pollResult(chat, { name, votes }, m?)
client.sendContact(chat, contacts, m?, org?)
// contacts: { name, number, about? }[]
// org: { org, website, email }
```

#### Forwarding

```ts
client.copyNForward(chat, m, forceForward?)
```

#### Interactive

```ts
client.sendIAMessage(chat, buttons, m?, opts?)
// opts: { header, content, footer, media, multiple }
client.sendCarousel(chat, cards, m?, { content }?)
client.replyButton(chat, buttons, m?, opts?)
// opts: { text, footer, media, document, location }
```

Raw buttons in the classic bot shape (`{ name, buttonParamsJson }`) are converted to Baileys native-flow buttons; `{ text, command }` pairs become quick replies.

#### Group status

```ts
client.groupStatus(chat, content, opts?)
// content: { media?, caption?, text?, background?, color?, font? } | WAMessage
// opts: { private: { name, emoji } }
```

#### Rich ("meta") messages

```ts
client.sendMetaMsg(chat, sections, m?, opts?)
// sections: { text } | { code } | { table } | { muted } | { suggestions }
//         | { sources } | { reels } | { posts } | { products }
// opts: { title, mentions }
```

The sections are mapped onto WhatsApp's `richResponseMessage` sub-message types: text, code, table, inline image and content-item carousels. Sections without a native proto equivalent (`muted`, `suggestions`, `sources`, `posts`, `products`) are rendered with the closest structures (text and inline images).

### 5.6 Plugin contract

```ts
interface Plugin {
   usage?: string | string[] // no usage = non-command plugin
   category?: string
   async?: (m: MessageContext, ctx: PluginContext) => unknown
   before?: (m: MessageContext, ctx: PluginContext) => unknown
   after?: (m: MessageContext, ctx: PluginContext) => unknown
   error?: boolean // false = errors are only logged
   group?: boolean // group chats only
   private?: boolean // private chats only
   owner?: boolean
   bot?: boolean // messages sent by the bot itself
   limit?: boolean | number
   cooldown?: number // seconds
   hidden?: boolean // hidden from menus
   description?: string
}

interface PluginContext {
   client: Client
   m: MessageContext
   body: string
   prefix: string
   command: string | null
   args: string[]
   text: string
   plugins: Plugin[]
   commands: string[]
   setting: Record<string, unknown>
   [key: string]: unknown // values from client.context
}
```

ESM plugin file:

```js
export const run = {
   usage: ['hello'],
   category: 'example',
   async: async (m, { client }) => {
      await client.reply(m.chat, `Hello, ${m.pushName}!`, m)
   }
}
```

A file may export an array: `export const run = [pluginA, pluginB]`. The loader only reads the `run` export.

### 5.7 Session storage

```ts
interface SessionStore {
   read(key: string): Promise<unknown | null>
   write(key: string, value: unknown): Promise<void>
   delete(key: string): Promise<void>
   clear(): Promise<void>
   listIds?(type: string): AsyncIterable<string>
}
```

- `createSession(engine, { type, session, config })` returns a `SessionHandle` with `{ state, saveCreds, store }`.
- `listIds` is optional and lets Baileys enumerate Signal keys by type (for example to clean up `message-secret` records). All bundled adapters implement it.
- `local` writes one JSON file per key, compatible with Baileys' multi-file auth state.
- Other adapters store the same JSON-encoded values under `${session}:${key}`.
- Database adapters are loaded lazily; a missing driver raises `NO_SESSION` with the exact `npm install` command.
- SQLite uses the built-in `node:sqlite` module (Node >= 22.5).

### 5.8 Config and Utils

```ts
class Config {
   static setup(opts: Partial<ConfigShape>): void
   static owner: string
   static ownerName: string
   static header: string
   static footer: string
   static prefixes: string[] // default ['.', '#', '!', '/']
   static error: string // default error reply
}
```

```ts
namespace Utils {
   sleep(ms: number): Promise<void>
   sizeFormat(bytes: number): string
   random<T>(items: readonly T[]): T
   isUrl(value: string): boolean
   getBuffer(source: string | Buffer): Promise<Buffer>
   mimeOf(buffer: Buffer): Promise<string | undefined>
}
```

## 6. Internal design

### 6.1 Lifecycle

```
constructor
  ├─ resolve engine from opts.engines
  ├─ createSession(...)                     // auth state
  ├─ makeWASocket({ autoConnect: false, reconnect: policy, auth, ... })
  ├─ attach Baileys events + plugins
  ├─ sock.connect()
  ├─ pairing.state ? requestPairingCode() on the first QR : emit QR
  └─ connection.update → 'ready'

Baileys owns reconnection: the same socket (and its caches) is reused across
attempts. The reconnect policy maps WhatsApp status codes: 515
(`restartRequired`) reconnects immediately, 401 (`loggedOut`) invalidates the
session, 440/403/411 are terminal, and everything else backs off exponentially
(capped at 30 seconds, with jitter). Zirconium only performs the side effects
(clearing the session, reporting errors).
```

### 6.2 Serializer pipeline

`serializeMessage(sock, msg, options?, depth?) → MessageContext | null`

1. Drop empty and system messages.
2. Unwrap containers.
3. Determine `mtype`, `text`, `body` and media flags.
4. Build the quoted context (one level).
5. Attach `reply`, `react` and `download`.

`download()` uses `sock.downloadMediaMessage` with `reuploadRequest: sock.updateMediaMessage` and returns a `Buffer`.

### 6.3 Event mapping

`events.ts` exposes `attachEvents(client)`, which registers Baileys listeners and emits semantic events. Handlers are wrapped so a single failing event cannot tear down the socket.

### 6.4 Plugin system

- **Loader**: recursively scans `plugsdir` for `*.js` and `*.mjs`, imports them with `pathToFileURL`, and registers each plugin from `run`. In debug mode a timestamp query is appended so edited files are re-imported.
- **Registry**: `Map<command, Plugin>`, `Map<category, Plugin[]>`, a list of command plugins and a list of non-command plugins. Aliases come from `usage`.
- **Executor**:
   1. `prefix = body[0]` when it is configured.
   2. `command = first word`, `args = remaining words`, `text = args.join(' ')`.
   3. Look up the plugin; when nothing matches, run non-command plugins instead.
   4. Apply guards: group, private, bot, owner, cooldown, limit.
   5. Run `before` → `async` → `after`.
   6. On error: log it and reply with `Config.error`, unless `error === false`.
- Non-command plugins run sequentially; returning `false` stops the chain.
- Owner matching compares phone numbers against `sender`, `participantAlt` and `remoteJidAlt`, so it also works with LIDs.

### 6.5 Media pipeline

- `sendFile` detects the MIME type from the content (`file-type` for buffers, fetched bytes for URLs) and chooses image, video, audio or document.
- Stickers, voice notes and thumbnail conversion require `ffmpeg`; a missing binary raises `NO_FFMPEG`.
- Conversions run in an ffmpeg child process with the media streamed over stdin/stdout, keeping the event loop free.
- Sticker metadata (pack name, author, emojis, pack id) is written as a TIFF/EXIF blob inside the WebP `EXIF` RIFF chunk.

### 6.6 Error model

```ts
class ZirconiumError extends Error {
   code:
      | 'NO_ENGINE'
      | 'NO_SESSION'
      | 'NO_FFMPEG'
      | 'UNSUPPORTED_MEDIA'
      | 'PLUGIN_ERROR'
      | 'LOGGED_OUT'
      | 'PAIRING_FAILED'
      | 'NOT_CONNECTED'
}
```

Database adapter errors include the missing package and the `npm install <package>` command.

### 6.7 Concurrency and durability

- Local session writes are serialized per key through an in-process queue and written atomically (`*.tmp` with a unique name, then `rename`), preventing concurrent `creds` writes from clobbering each other.
- Buffer values are encoded with a codec compatible with Baileys' `BufferJSON`, so session files round-trip between both libraries.

## 7. TypeScript conventions

- `strict: true`, `module: NodeNext`, `moduleResolution: NodeNext`, target ES2022.
- Every public type is exported from `src/index.ts`.
- No `any` in public APIs; `unknown` plus type guards instead.
- `verbatimModuleSyntax` and `isolatedModules` are enabled.
- Build with `tsup` (ESM + `.d.ts`).

## 8. Dependencies

| Package                                               | Status                | Purpose                               |
| ----------------------------------------------------- | --------------------- | ------------------------------------- |
| `baileys`                                             | peer                  | Primary engine                        |
| `file-type`                                           | dependency            | MIME detection                        |
| `pino`                                                | dependency            | Logging                               |
| `ffmpeg`                                              | system binary         | Sticker, voice note, image conversion |
| `mongodb`, `ioredis`, `pg`, `mysql2`                  | optional peer         | Session adapters                      |
| `node:sqlite`                                         | Node >= 22.5 built-in | SQLite session adapter                |
| `tsup`, `typescript`, `vitest`, `@vitest/coverage-v8` | dev                   | Build, test, coverage                 |

## 9. Delivery roadmap

| Phase | Scope                                                               | Status |
| ----- | ------------------------------------------------------------------- | ------ |
| 0     | Repository scaffold, tooling, design document                       | Done   |
| 1     | `Client`, connection, pairing/QR, local session                     | Done   |
| 2     | Serializer and event mapping                                        | Done   |
| 3     | Plugin loader, registry and executor                                | Done   |
| 4     | Core helpers: text, media, sticker, reactions                       | Done   |
| 5     | Interactive, carousel, polls, contacts, group status, rich messages | Done   |
| 6     | Remaining session adapters                                          | Done   |
| 7     | Example bot, documentation, npm release prep                        | Done   |

Quality gates:

- Unit and integration tests with Vitest (79 tests at v0.1.0).
- GitHub Actions CI on Node 20, 22 and 24.
- Coverage workflow uploading a report artifact.
- Publish workflow using npm provenance (`id-token: write`) and the `NPM_TOKEN` secret.
- Dependabot for npm and GitHub Actions.

## 10. Known limitations

- Advanced message rendering (image polls, rich messages, AI label, group status colors) is implemented against the WhatsApp proto but still needs validation on real devices.
- `lock` (sticker), `ratio`/`icon` (modify): the options are typed but have no documented wire representation, so they have no effect.
- Advanced renderings implemented against the proto but still needing real-device validation: `photo_live`, sticker `meta`/`premium`, `v2` interactive messages, close friends (`private`) group status audiences and `ads` link previews.
- Media conversion paths require FFmpeg, which is not available in every environment.
- Database session adapters are covered by the shared store contract and error paths; they have not been exercised against live database servers in CI.
