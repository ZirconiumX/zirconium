# Plugins

Plugins are plain objects exported from ESM files. Zirconium imports every
`.js` and `.mjs` file under `plugsdir` (default `plugins/`) recursively, so a
plugin can live in any subfolder.

## Plugin anatomy

A plugin file exports `run`, either as one plugin object or as an array of
them:

```js
export const run = {
   usage: ['hello', 'hi'],
   category: 'example',
   description: 'Say hello',
   async: async (m, ctx) => {
      await ctx.client.reply(m.chat, `Hello, ${m.pushName}!`, m)
   }
}
```

A plugin must define at least one of `before`, `async` or `after`; entries
without a handler are ignored by the loader. Files without a `run` export are
skipped with a warning, and a file that fails to import is logged and skipped
without stopping the rest of the directory.

Omitting `usage` makes a non-command plugin:

```js
export const run = {
   async: async (m, { client, body }) => {
      if (!/^thanks?$/i.test(body)) return
      await client.reply(m.chat, 'You are welcome!', m)
      return false
   }
}
```

## Plugin fields

| Field         | Type                 | Default   | Description                                                    |
| ------------- | -------------------- | --------- | -------------------------------------------------------------- |
| `usage`       | `string \| string[]` | none      | Command aliases. Omit to run whenever no command matches       |
| `category`    | `string`             | `'other'` | Grouping used by menus and `registry.categories`                |
| `before`      | `function`           | none      | Runs before `async`                                            |
| `async`       | `function`           | none      | Main handler                                                   |
| `after`       | `function`           | none      | Runs after `async`                                             |
| `error`       | `boolean`            | enabled   | `false` keeps handler errors out of the chat (they are logged) |
| `group`       | `boolean`            | `false`   | Group chats only                                               |
| `private`     | `boolean`            | `false`   | Private chats only                                             |
| `owner`       | `boolean`            | `false`   | Owner only                                                     |
| `bot`         | `boolean`            | `false`   | Only messages sent by the bot itself                            |
| `limit`       | `boolean \| number`  | `false`   | Costs 1 (or N) from the sender's limit balance                  |
| `cooldown`    | `number`             | none      | Seconds between runs per sender                                |
| `hidden`      | `boolean`            | `false`   | Hide from generated menus                                      |
| `description` | `string`             | none      | Free-form description                                          |

Aliases are trimmed and lowercased when registered, and command lookup is
case-insensitive.

## Handlers

`before`, `async` and `after` all receive `(m, ctx)` and are awaited in that
order. If one throws, the remaining handlers are skipped and the error is
handled as described in [Error handling](#error-handling).

The value returned by `async` is passed back to the executor. For non-command
plugins, returning `false` stops the chain. For command plugins the return
value is ignored.

## Plugin context

Every handler receives the same context object:

| Field      | Type                     | Description                                                  |
| ---------- | ------------------------ | ------------------------------------------------------------ |
| `client`   | `Client`                 | The client instance                                          |
| `m`        | `MessageContext`         | The normalized message                                       |
| `body`     | `string`                 | Full message text (`m.body`)                                  |
| `prefix`   | `string`                 | Matched prefix, or `''` for non-command plugins               |
| `command`  | `string \| null`         | Lowercased command name, or `null`                            |
| `args`     | `string[]`               | Words after the command                                       |
| `text`     | `string`                 | `args` joined by a space; the full body for non-command plugins |
| `plugins`  | `Plugin[]`               | The plugin being run (a single-element array)                 |
| `commands` | `string[]`               | Every registered command alias                               |
| `setting`  | `Record<string, unknown>` | `client.setting`                                             |
| ...        | `unknown`                | Extra values from `client.context`                           |

`client.context` is spread into the context first, so its keys are available
as top-level properties but cannot override the fields above.

## Command parsing

The first character of `m.body` is treated as a prefix when it appears in
`prefixes` (the client option, or `Config.prefixes`, which defaults to `.`,
`#`, `!` and `/`).

- With a prefix, the rest of the body is split on whitespace. The first word,
  lowercased, is the command; the remaining words are `args`.
- Without a prefix, no command lookup happens.

A command plugin runs only when its alias matches. If the command is unknown,
or the message has no prefix, the non-command plugins run instead. They run in
registration order with `prefix: ''`, `command: null`, `args: []` and
`text: m.body`.

## Guards

Guards are checked for command plugins only, in this order:

1. `group`: requires `m.isGroup`.
2. `private`: requires a non-group chat.
3. `bot`: requires `m.fromMe`.
4. `owner`: requires the sender to be an owner.
5. `cooldown`: requires the per-sender cooldown to have elapsed.
6. `limit`: requires enough balance in the limit store.

A plugin that fails a guard is skipped silently: no error is sent and no
handler runs.

Owner detection compares the digits of `Config.owner` (or the `owner` option
passed to the executor) against the sender JID and its `participantAlt` and
`remoteJidAlt` alternatives. The device suffix is ignored, so
`628111:3@s.whatsapp.net` matches owner `628111`, and a LID sender matches when
an alternative JID carries the phone number. A custom `isOwner(m)` callback
replaces this check.

## Cooldown and limits

`cooldown` is a number of seconds per sender, tracked per plugin instance in
memory. Once a run passes the check, the timestamp is recorded before the
handler runs; a failing handler does not reset it. Cooldowns are lost when the
process restarts or plugins are reloaded.

`limit` charges the sender's balance: `true` costs 1, a number costs that
amount. The balance comes from `client.limits` (a `LimitStore`). Without a
store, `limit` is ignored.

```js
client.limits = {
   get: (id) => db.get(`limits.${id}`, 15),
   set: (id, value) => db.set(`limits.${id}`, value)
}
```

`get` and `set` may return promises. The balance is read before the handler
runs and deducted immediately; an error in the handler does not refund it. The
key is `m.sender`.

## Error handling

Errors thrown by `before`, `async` or `after` are caught by the executor. They
are logged through `client.logger`, and unless the plugin sets `error: false`,
`Config.error` is sent to the chat as a reply to the message. If sending that
reply fails, the failure is ignored.

`error: false` is useful for plugins that expect failures (invalid input, a
missing external resource) and already report them in their own words. Errors
raised outside the handler chain, such as a rejecting `LimitStore`, are not
caught here; they surface through the client's error reporting.

## Multiple plugins per file

`run` may be an array. Each entry is validated and registered on its own:

```js
export const run = [
   {
      usage: ['ping'],
      category: 'example',
      async: async (m, { client }) => client.reply(m.chat, 'Pong!', m)
   },
   {
      async: async (m, { client, body }) => {
         if (/^thanks?$/i.test(body)) await client.reply(m.chat, 'You are welcome!', m)
      }
   }
]
```

Aliases share one namespace: if two plugins register the same alias, the one
loaded later wins. A plugin with several aliases appears once in the registry's
`list` and category index but is reachable through every alias.

## Hot reload

With `debug: true`, the client watches `plugsdir` after loading it and reloads
all plugins 300 ms after the last change. Imports are cache-busted with a
timestamp, so an edited file is evaluated again. `client.reload()` does the
same on demand: it clears the registry and loads every plugin again.

Watching stops when the client is closed or logged out. Without `debug`, call
`reload()` yourself if plugins can change at runtime.

## PluginRegistry

`client.plugins` is a `PluginRegistry`:

| Member          | Type                     | Description                                |
| --------------- | ------------------------ | ------------------------------------------ |
| `commands`      | `Map<string, Plugin>`    | Alias to plugin                            |
| `categories`    | `Map<string, Plugin[]>`  | Command plugins grouped by category        |
| `list`          | `Plugin[]`               | Every command plugin, once per plugin      |
| `nonCommand`    | `Plugin[]`               | Plugins without `usage`                    |
| `add(plugin)`   | `void`                   | Register one plugin                        |
| `get(name)`     | `Plugin \| undefined`    | Lookup by alias (case-insensitive)          |
| `has(name)`     | `boolean`                | Alias check                                |
| `commandNames`  | `string[]`               | Every registered alias                     |
| `size`          | `number`                 | Number of aliases, not plugins             |
| `clear()`       | `void`                   | Empty the registry                         |

Non-command plugins are added only to `nonCommand`; they are not listed in
`categories` or `list`.

## Best practices

- Keep one plugin focused. Split unrelated commands into separate entries or
  files.
- Prefer the built-in guards over manual `m.isGroup` or owner checks.
- Use `limit` and `cooldown` for commands that cost money, hit an API or can
  be spammed, and provide a `LimitStore`.
- Await every I/O call. A plugin that blocks delays every later message
  handled by the process.
- Handle expected failures in the plugin and reserve thrown errors for bugs.
  Use `error: false` when the chat should not see the default error text.
- Put shared helpers in a normal module and import them. Every `.js` and
  `.mjs` file under `plugsdir` is loaded as a plugin, so a helper placed there
  needs a valid `run` export or it is skipped with a warning.
- Use `client.context` for shared services (database, HTTP client) and
  `client.setting` for configuration.
- Non-command plugins see every message that does not match a command. Keep
  them cheap and return `false` once one has handled the message.

## Testing

A plugin is a plain object, so handlers can be tested directly. Pass a partial
message and context with only the fields the handler uses:

```js
import { expect, it, vi } from 'vitest'
import { run } from './ping.js'

it('replies with pong', async () => {
   const reply = vi.fn()
   const m = { chat: '628123@s.whatsapp.net' }
   await run.async(m, { client: { reply } })
   expect(reply).toHaveBeenCalledWith(m.chat, 'Pong!', m)
})
```

For guards, limits and command parsing, drive the executor with a registry and
a minimal `MessageContext`:

```js
import { executePlugins, PluginRegistry } from '@zirconiumx/zirconium'
import { expect, vi } from 'vitest'

const registry = new PluginRegistry()
const handler = vi.fn()
registry.add({ usage: ['ping'], group: true, async: handler })

const client = { logger: { error: vi.fn() }, setting: {}, context: {} }
const m = {
   body: '.ping',
   sender: '628123@s.whatsapp.net',
   isGroup: false,
   key: { remoteJid: '628123@s.whatsapp.net', id: 'MSG' },
   reply: vi.fn()
}

await executePlugins(m, { client, registry })
expect(handler).not.toHaveBeenCalled()
```

In TypeScript, cast the partial objects to `Client` and `MessageContext`.
`executePlugins`, `loadPlugins` and `PluginRegistry` are exported from the
package root; the `@zirconiumx/zirconium/plugins` entry also exports `isOwner`
and the plugin types.
