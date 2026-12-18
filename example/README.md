# Zirconium example bot

A small, complete bot built with the library in this repository. It shows how an
entry point is wired in practice: configuration, session storage, socket options,
plugin loading and a limit store. Each plugin stays short and demonstrates one
feature, so the folder doubles as a reference for the API.

## Run

From the repository root:

```bash
npm install
npm run build
cp example/.env.example example/.env   # optional
node --env-file=example/.env example/index.js
```

The build step is required: the example imports the package through its `dist`
exports. `example/.env` only sets optional values: `TZ` for timestamps and
`DEBUG=true` for debug logs and plugin hot reload. Without the file, run
`node example/index.js`; the same debug flag can be set with `debug` in
`example/config.json`.

FFmpeg is needed for `.sticker` when the quoted media is not already a webp.
Every other command works without it.

Then link the device from WhatsApp: **Linked devices → Link a device**. With
`pairing.state: true` the bot logs an 8-character pairing code; enter it in
WhatsApp instead of scanning. With `pairing.state: false` it logs a QR string to
scan.

## Configuration

`config.json` is read once at startup by `index.js`:

| Key          | Effect                                                                                       |
| ------------ | -------------------------------------------------------------------------------------------- |
| `owner`      | Owner phone number (country code, no `+`). Owner-only plugins compare against it.             |
| `owner_name` | Display name for the owner.                                                                   |
| `prefixes`   | Command prefixes, for example `.`, `#`, `!` and `/`.                                          |
| `header`     | Branding string, exposed as `Config.header` and `client.setting.header`.                       |
| `footer`     | Branding string, exposed as `Config.footer` and `client.setting.footer`.                       |
| `limit`      | Default limit for a user who has no stored value yet.                                          |
| `pairing`    | `{ state, number, code }`. `state: true` requests a pairing code, `false` shows a QR code.     |
| `debug`      | Debug logs and plugin hot reload. The `DEBUG` environment variable also enables it.            |
| `database`   | Not read by `index.js`; the JSON database is fixed at `data/database.json`.                    |

`pairing.number` is your WhatsApp number with the country code and no `+`.
`pairing.code` is optional and must be 8 alphanumeric characters.

## What is inside

| Path              | Purpose                                                                  |
| ----------------- | ------------------------------------------------------------------------ |
| `index.js`        | Boots the client, config, JSON database, limit store and socket options   |
| `config.json`     | Owner, pairing, prefixes, header/footer, limit and debug                  |
| `lib/database.js` | Tiny JSON database (the library does not ship one)                        |
| `plugins/`        | Example plugins grouped by category                                      |
| `session/`        | Local session files, created on first run                                 |
| `data/`           | `database.json`, created on first write                                   |

`index.js` also demonstrates the production socket options described in
[Socket configuration](../docs/socket-config.md): a pinned WhatsApp Web version,
`markOnlineOnConnect: false`, an ignore list, a message store, a group cache and
a retry counter cache that survives reconnects. The message store and group cache
are in memory here; a production bot persists them.

## What each plugin demonstrates

| Trigger           | Plugin               | Demonstrates                                                            |
| ----------------- | -------------------- | ----------------------------------------------------------------------- |
| `.menu`, `.help`  | `main/menu.js`       | Reading `client.plugins.categories` to build a menu                      |
| `.ping`           | `example/ping.js`    | `sendProgress`, an animated message edit that ends on the final text    |
| `.hello`          | `example/hello.js`   | A simple reply using `m.pushName`, with `error: false` and local handling |
| `.buttons`        | `example/buttons.js` | `sendIAMessage` with native-flow quick reply buttons                     |
| `.meta`           | `example/meta.js`    | `sendMetaMsg` with text, code and table sections                         |
| `.poll Yes \| No` | `example/poll.js`    | `sendPoll`; options come from `text` and are split on `\|`               |
| `.limit`          | `user/limit.js`      | The `limit: true` guard, plus `db` and `setting` from the plugin context |
| `.sticker`, `.s`  | `tools/sticker.js`   | Downloading quoted media and sending it with `sendSticker`               |
| `.groupinfo`      | `group/groupinfo.js` | The `group: true` guard and the raw socket via `client.sock.groupMetadata` |
| `.setlimit`       | `owner/setlimit.js`  | The `owner: true` guard, `args`, mentions and `db.set`                   |
| `thanks`          | `example/thanks.js`  | A non-command plugin that runs on every non-command message             |

Notes:

- `.groupinfo` only runs in groups.
- `.setlimit` is owner-only and does not cost a limit. Use `.setlimit 10` for
  yourself or `.setlimit @user 10` for someone else.
- `.sticker` needs a quoted image, video, gif or sticker; `.limit` costs 1 and
  reduces the stored value.
- `thanks` is not a command: it matches a plain message that is exactly
  `thanks` or `thank`.

## What you should see

- Before linking: either `Pairing code: XXXXXXXX` followed by a hint, or
  `Scan this QR in WhatsApp > Linked devices: ...`.
- After linking: `Connected as <name>` (the account name, or its id).
- `.menu` replies with every command alias grouped by category, for example
  `EXAMPLE`, `GROUP`, `MAIN`, `OWNER`, `TOOLS` and `USER`.
- `.ping` shows a short progress animation, then `Pong! N ms`.
- `.hello` replies `Hello, <your push name>!`.
- `.buttons` sends a message with Ping and Menu quick replies.
- `.meta` sends a message with a code block and a table.
- `.poll Yes | No` sends a poll with two options.
- `.limit` shows the remaining limit and the configured header, then the stored
  value is one lower.
- `.groupinfo` in a group shows the subject, member count and description.
- `thanks` replies `You are welcome!`.
- Restarting the bot keeps limits, because they are written to
  `data/database.json`; the session in `session/` keeps the login.
