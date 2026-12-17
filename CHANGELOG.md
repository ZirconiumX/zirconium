# Changelog

## 0.2.1

- Reconnect policy follows WhatsApp status codes: immediate reconnect after pairing (515), stop when the connection was replaced (440) or rejected (403/411), clear the session on logout (401)
- Owner checks decode JIDs with `jidDecode` instead of splitting strings
- App-state keys are read with the `create()` proto helper (Baileys v7 removed `fromObject`)
- Voice note conversion uses `-avoid_negative_ts make_zero`

## 0.2.0

- Refactored the source tree into `core/`, `message/`, `messaging/`, `plugins/` and `session/` modules
- Extracted `Connection` from `Client`
- Added subpath exports: `@zirconiumx/zirconium/plugins`, `/session`, `/messaging`
- Added example plugins for polls, interactive buttons and rich messages
- Added the event reference (`docs/events.md`)
- Added README badges

## 0.1.0

Initial release.

- `Client` on top of Baileys with pairing code / QR, reconnect with backoff and stealth profiles
- Message serialization (`MessageContext`) and semantic events (message, stories, deletes, receipts, groups, calls, polls, presence, LID mapping)
- Plugin loader, registry and executor with guards (group, private, owner, bot, limit, cooldown), error handling and hot reload in debug mode
- Messaging helpers: text, link previews, progress, fake quotes, AI label, media, stickers, polls, contacts, forwarding, interactive buttons, carousel, legacy buttons, group status and rich ("meta") messages
- Session backends: local files, SQLite (`node:sqlite`), MongoDB, Redis, PostgreSQL, MySQL
- Example bot in `example/`
