# FAQ

## Does Zirconium support multi-device?

Yes. It connects through Baileys as a linked device, the same way WhatsApp Web
does. Pair it from **Linked devices** in WhatsApp, by QR code or pairing code.
The bot is its own device; the phone does not hold the socket. Only one socket
per number may be active, so run one instance per session.

## Can I use it with a WhatsApp Business account?

Zirconium is built on Baileys, not the official WhatsApp Business Platform
(Cloud API), so it does not use Business API tokens, templates or webhooks. The
bot links as a device to the account the number belongs to, including a number
used with the WhatsApp Business app.

The library provides interactive helpers (buttons, lists, carousels) and rich
messages, but WhatsApp decides what an account and recipient actually render.
One documented example: the AI label from `sendFromAI` only appears for Business
accounts. If you need official Business Platform features, use the Cloud API
instead.

## What is the limit store?

`client.limits` is an optional per-user counter used by plugins with a `limit`
field. It is any object with two methods:

```js
client.limits = {
   get: (id) => db.get(`limits.${id}`, 15),
   set: (id, value) => db.set(`limits.${id}`, value)
}
```

A plugin with `limit: true` costs 1, and `limit: 5` costs 5. The id is the
sender JID. If no store is set, the limit guard is skipped. Zirconium ships no
database, so the store is yours. See [Plugins](./plugins.md#limits).

## Is Zirconium ESM or CommonJS?

ESM only. The package is `"type": "module"` and must be loaded with `import`.
You cannot `require()` it. From a CommonJS file, use dynamic import:

```js
// inside an async function
const { Client } = await import('@zirconiumx/zirconium')
```

Plugins are ESM files too.

## Which Node.js version do I need?

Node.js 20 or newer. SQLite session storage requires Node.js 22.5 or newer
because it uses the built-in `node:sqlite` module. The Baileys peer dependency is
`>=7.2.3 <8`.

```bash
node --version
```

## Can I run multiple bots?

Yes, one bot per number. Each instance needs its own session folder or session
key prefix. Several bots can share one database because keys are namespaced as
`${session}:${key}`, but two bots must never use the same session name.

Run one process per session: separate PM2 apps, systemd units or containers, and
no cluster mode. Two sockets on the same credentials disconnect each other with
`440` (`connectionReplaced`).

## Why did I lose my session?

Common causes:

- A `401` (`loggedOut`) disconnect. Zirconium clears the session automatically.
- `client.logout()` was called. Use `client.close()` on shutdown to keep it.
- The container had no persistent volume, so the session vanished with it.
- The working directory changed and the relative session path now points
  elsewhere.
- The session directory was deleted, restored from an old backup, or is not
  writable by the process user.
- The device was paired again, replacing the old credentials.

To keep a session: mount it on persistent storage, back it up while the bot is
stopped, run exactly one process per number, and call `close()` rather than
`logout()` for restarts. See [Sessions](./sessions.md) and
[Deployment](./deployment.md#sessions-and-backups).
