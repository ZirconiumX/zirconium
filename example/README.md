# Zirconium example bot

A minimal bot built with the library in this repository.

## Run

From the repository root:

```bash
npm install
npm run build
cp example/.env.example example/.env   # optional
node --env-file=example/.env example/index.js
```

Edit `example/config.json` first: set `owner`, `pairing.number` (your WhatsApp
number, country code without `+`) and optionally `pairing.code` (8 alphanumeric
characters). Set `pairing.state` to `false` to scan a QR code instead.

Then link the device from WhatsApp: **Linked devices → Link a device**.

## What is inside

| Path              | Purpose                                                             |
| ----------------- | ------------------------------------------------------------------- |
| `index.js`        | Boots the client, config, JSON database and limit store             |
| `config.json`     | Owner, pairing, prefixes, header/footer                             |
| `lib/database.js` | Tiny JSON database (the library does not ship one)                  |
| `plugins/`        | Example plugins: commands, owner/limit guards, a non-command plugin |

## Commands

| Command           | Plugin               | What it does                                          |
| ----------------- | -------------------- | ----------------------------------------------------- |
| `.menu`, `.help`  | `main/menu.js`       | Lists every loaded command by category                |
| `.ping`           | `example/ping.js`    | Replies with an animated progress bar                 |
| `.hello`          | `example/hello.js`   | Greets the sender                                     |
| `.buttons`        | `example/buttons.js` | Sends native-flow buttons                             |
| `.meta`           | `example/meta.js`    | Sends a rich response message                         |
| `.poll Yes \| No` | `example/poll.js`    | Sends a poll; options are split on `\|`               |
| `.limit`          | `user/limit.js`      | Shows the remaining limit (costs 1)                   |
| `.sticker`, `.s`  | `tools/sticker.js`   | Turns a quoted image or video into a sticker          |
| `.groupinfo`      | `group/groupinfo.js` | Shows the group subject, description and member count |
| `.setlimit`       | `owner/setlimit.js`  | Sets a limit: `.setlimit 10` or `.setlimit @user 10`  |
| `thanks`          | `example/thanks.js`  | Non-command plugin: answers a plain "thanks"          |

`.groupinfo` only works in groups; `.setlimit` is owner-only and does not cost a limit.
