# Plugins

Plugins are ESM files (`.js` or `.mjs`) anywhere inside `plugsdir` (default `plugins/`; subfolders are scanned recursively). Each file is imported dynamically and may export `run` as a single plugin object or an array of them.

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

## Plugin fields

| Field         | Type                 | Description                                        |
| ------------- | -------------------- | -------------------------------------------------- |
| `usage`       | `string \| string[]` | Command aliases. Omit to run on every message      |
| `category`    | `string`             | Grouping used by menus (`other` by default)        |
| `before`      | `function`           | Runs before `async`                                |
| `async`       | `function`           | Main handler                                       |
| `after`       | `function`           | Runs after `async`                                 |
| `error`       | `boolean`            | `false` keeps errors out of the chat (only logged) |
| `group`       | `boolean`            | Group chats only                                   |
| `private`     | `boolean`            | Private chats only                                 |
| `owner`       | `boolean`            | Owner only (compared against `Config.owner`)       |
| `bot`         | `boolean`            | Only messages sent by the bot itself               |
| `limit`       | `boolean \| number`  | Costs 1 (or N) from `client.limits`                |
| `cooldown`    | `number`             | Seconds between runs per sender                    |
| `hidden`      | `boolean`            | Hide from menus                                    |
| `description` | `string`             | Free-form description                              |

When a handler throws, the error is logged. Unless `error` is `false`, the configured error message (`Config.error`) is sent to the chat.

## Multiple plugins per file

```js
export const run = [
   {
      usage: ['ping'],
      category: 'example',
      async: async (m, { client }) => client.reply(m.chat, 'Pong!', m),
      group: true
   },
   {
      async: async (m, { client, body }) => {
         if (/^thanks?$/i.test(body)) client.reply(m.chat, 'You are welcome!', m)
      }
   }
]
```

Entries without `usage` are non-command plugins. They run on every message that does not match a command, in registration order; returning `false` stops the chain.

## Plugin context

```js
{
   client,      // the Client instance
   m,           // message context
   body,        // full message text
   prefix,      // matched prefix ('' for non-command plugins)
   command,     // lowercased command or null
   args,        // words after the command
   text,        // args joined by a space
   plugins,     // matched plugin(s)
   commands,    // all registered command names
   setting,     // client.setting
   ...client.context  // extra values injected by the bot (db, ...)
}
```

## Guards

For command plugins, the executor checks `group`, `private`, `bot`, `owner`, `cooldown` and `limit`, in that order. A plugin that fails a guard is skipped silently.

Owner detection compares phone numbers from `Config.owner` with the sender JID, including the `participantAlt` and `remoteJidAlt` alternatives used with LIDs.

## Limits

The library has no database. Provide a limit store on the client:

```js
client.limits = {
   get: (id) => db.get(`limits.${id}`, 15),
   set: (id, value) => db.set(`limits.${id}`, value)
}
```

## Hot reload

With `debug: true`, Zirconium watches `plugsdir` and reloads all plugins 300 ms after a change. You can also call `client.reload()` manually.

## Registry

`client.plugins` is a `PluginRegistry`:

| Member                   | Description               |
| ------------------------ | ------------------------- |
| `commands`               | `Map<command, Plugin>`    |
| `categories`             | `Map<category, Plugin[]>` |
| `list`                   | All command plugins       |
| `nonCommand`             | Plugins without `usage`   |
| `get(name)`, `has(name)` | Lookup                    |
| `commandNames`           | Array of every alias      |
| `size`                   | Number of commands        |
| `clear()`                | Empty the registry        |
