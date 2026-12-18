# Configuration

Zirconium has two configuration layers:

- `Config`, a set of process-wide static values shared by the library and plugins.
- Per-client values: the `setting` connection option and the `context` object, both of which reach every plugin context.

## Config

`Config` is exported by the package.

```js
import { Config } from '@zirconiumx/zirconium'

Config.setup({ owner: '628123456789', prefixes: ['.', '!'] })
```

```ts
interface ConfigShape {
   owner: string
   ownerName: string
   header: string
   footer: string
   prefixes: string[]
   error: string
}

class Config {
   static owner: string
   static ownerName: string
   static header: string
   static footer: string
   static prefixes: string[]
   static error: string
   static setup(options: Partial<ConfigShape>): void
}
```

| Field       | Type       | Default                                              | Description                                                                                 |
| ----------- | ---------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `owner`     | `string`   | `''`                                                 | Owner phone number used by the plugin owner guard.                                           |
| `ownerName` | `string`   | `''`                                                 | Display name for the owner. Not read by the library; available to plugins.                  |
| `header`    | `string`   | `'Zirconium'`                                        | Display header. Not read by the library; available to plugins.                              |
| `footer`    | `string`   | `'© Zirconium'`                                      | Display footer. Not read by the library; available to plugins.                              |
| `prefixes`  | `string[]` | `['.', '#', '!', '/']`                                | Command prefixes, used when a client has no non-empty `prefixes` option.                     |
| `error`     | `string`   | `'An error occurred while processing the command.'`  | Sent to the chat when a plugin throws, unless the plugin sets `error: false`.                |

`Config.setup(options)` is exactly `Object.assign(Config, options)`. It assigns only the keys you pass, replaces values wholesale (including the `prefixes` array), does not merge nested values and does not validate types. Calling it again overwrites the previous values.

Because the fields are class statics, the configuration is shared by every `Client` in the process. Call `Config.setup` once at startup, before creating clients and before messages are handled.

## Owner handling

`Config.owner` is a `string`, but the plugin executor's `owner` option accepts `string | string[]`. `Client` passes `Config.owner` into the executor for every message. The exported `executePlugins` function can be called directly with an array or with a custom `isOwner` callback.

Owner matching is tolerant of JID formats:

1. Candidate JIDs are `m.sender`, `m.key.participantAlt` and `m.key.remoteJidAlt`, skipping missing ones.
2. Each candidate is decoded to its user part (`jidDecode(jid)?.user`), falling back to the local part before `@` and `:`. This handles device suffixes and LID addressing.
3. Each configured owner is reduced to digits with `String(owner).replace(/\D/g, '')`.
4. The sender is the owner when a non-empty owner number equals one of the candidate numbers.

A plugin with `owner: true` is skipped silently when the check fails. `ownerName` is never used for the check; it is display data.

## client.setting and client.context

Both are `Record<string, unknown>` properties on `Client`, and both end up in the plugin context, but they serve different purposes.

| Property         | Source                                          | Shape in the plugin context          | Use for                                             |
| ---------------- | ----------------------------------------------- | ------------------------------------ | --------------------------------------------------- |
| `client.setting` | The `setting` connection option, default `{}`    | `ctx.setting`                        | Configuration values: locale, feature flags, titles |
| `client.context` | Created as `{}` and filled by the bot after construction | Spread as top-level keys (`ctx.db`, `ctx.cache`, ...) | Runtime dependencies and services                   |

`client.setting` is `options.setting ?? {}`. The property is readonly, so replace entries rather than the object:

```js
client.setting.locale = 'id'
```

`client.context` is also a readonly property reference; assign keys on the object instead of replacing it. It is spread first when the executor builds the plugin context:

```js
{
   ...client.context,
   client,
   m,
   body,
   prefix,
   command,
   args,
   text,
   plugins,
   commands,
   setting: client.setting
}
```

A context key that collides with one of the standard keys is therefore ignored: you cannot override `client`, `m`, `body`, `prefix`, `command`, `args`, `text`, `plugins`, `commands` or `setting` from `client.context`.

A plugin can read either form:

```js
export const run = {
   usage: ['ticket'],
   async: async (m, { client, db, setting }) => {
      const ticket = await db.createTicket({ channel: setting.ticketChannel })
      await client.reply(m.chat, `Ticket ${ticket.id} created`, m)
   }
}
```

## Prefixes

Command parsing uses this precedence:

1. `client.options.prefixes`, when it is a non-empty array.
2. `Config.prefixes` otherwise (including when the option is `[]`).

Only the first character of `m.body` is checked. If it is one of the prefixes:

- `prefix` is that character.
- The command is the first word after it, lowercased.
- `args` are the following words, and `text` is `args.join(' ')`.

If the first character is not a prefix, no command lookup happens. If a prefixed command is not registered, the non-command plugins run instead, with `prefix: ''` and `command: null`.

```js
// prefixes: ['.', '!']
// body: "!ping hello world"
// prefix: "!", command: "ping", args: ["hello", "world"], text: "hello world"
```

Prefixes are matched as single characters. A multi-character prefix such as `'!!'` never matches as a whole; only its first character participates.

## Per-bot patterns

### One bot per process

Use `Config` for global defaults and `setting` for values the plugins read:

```js
import * as baileys from 'baileys'
import { Client, Config } from '@zirconiumx/zirconium'

Config.setup({
   owner: '628123456789',
   ownerName: 'Alice',
   prefixes: ['.', '!'],
   header: 'Support Bot',
   footer: '© Support'
})

const client = new Client({
   custom_id: 'support-bot',
   engines: [baileys],
   create_session: { type: 'local', session: 'session' },
   setting: { locale: 'en', ticketChannel: 'support' },
   debug: false
})

client.context.db = database
```

### Several bots in one process

`Config` is shared, so keep process-wide values there and put bot-specific values in each client's `prefixes` and `setting`. The owner used by the plugin guard is still `Config.owner` for every client; run separate processes when bots need different owners.

```js
import * as baileys from 'baileys'
import { Client } from '@zirconiumx/zirconium'

const makeBot = (name, prefixes) =>
   new Client({
      custom_id: name,
      engines: [baileys],
      create_session: { type: 'local', session: `session-${name}` },
      prefixes,
      setting: { name },
      debug: false
   })

const sales = makeBot('sales', ['.'])
const support = makeBot('support', ['!', '/'])
```

Each client keeps its own session, plugins, settings and context. Only `Config` is shared.

### Runtime values

Put plain data in `setting` and objects with behavior in `context`:

```js
client.setting.timezone = 'Asia/Jakarta'
client.context.cache = redis
client.context.fetchUser = (id) => api.users.get(id)
```

Values are read at message time, so a change made while the bot runs applies to the next plugin execution.
