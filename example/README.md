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

Edit `example/config.json` first: set `owner`, `pairing.number` (your WhatsApp number,
country code without `+`) and optionally `pairing.code` (8 alphanumeric characters).
Set `pairing.state` to `false` to scan a QR code instead.

Then link the device from WhatsApp: **Linked devices → Link a device**.

## What is inside

| Path | Purpose |
| --- | --- |
| `index.js` | Boots the client, config, JSON database and limit store |
| `config.json` | Owner, pairing, prefixes, header/footer |
| `lib/database.js` | Tiny JSON database (the library does not ship one) |
| `plugins/` | Example plugins: commands, owner/limit guards, a non-command plugin |

Try `.menu`, `.ping`, `.hello`, `.limit`, `.poll Yes | No`, `.buttons`, `.meta`,
or quote an image and send `.sticker`.
A plain `thanks` message is answered by the non-command plugin.
