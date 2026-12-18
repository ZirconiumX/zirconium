# Changelog

## 0.9.1

- Fixed sticker metadata: the EXIF chunk is now written into a spec-valid extended WebP (`VP8X` with the EXIF flag), verified with `webpmux`/`webpinfo`
- Fixed rich ("meta") messages to use the forwarded AI bot wrapper (`botForwardedMessage`, `unifiedResponse` layouts and `messageContextInfo`), which WhatsApp clients render
- Recorded the M4 live results in the compatibility matrix

## 0.9.0

- Generated API reference with TypeDoc under `docs/api/`
- Added migration guides from `@neoxr/wb` and from plain Baileys
- Added community files: SECURITY, CONTRIBUTING, CODE_OF_CONDUCT, issue and PR templates, release checklist
- Added a device compatibility matrix (`docs/compatibility.md`)
- Example bot: group-only and owner-only plugins
- Excluded the generated API docs from Biome

## 0.8.0

- `sendFile` gained a `stream` option that hands path/URL media to Baileys without buffering the whole file
- Added integration tests for the MongoDB, Redis, PostgreSQL and MySQL session stores, run in CI with service containers
- Added behavioral `Connection` tests (pairing, ready, 401/440/403/515 side effects)
- Fixed the MySQL `LIKE ... ESCAPE` literal
- Coverage raised from ~63% to ~69% statements; thresholds raised to 68/65/58/70
- Added the database drivers as dev dependencies

## 0.7.0

- Added Biome lint and format checks to CI and `prepublishOnly`
- Added a compile-time lock of every public type export (`npm run typecheck:api`)
- Pinned the Baileys peer range to `>=7.2.3 <8`
- Unsupported helper options (`lock` sticker, `ratio`/`icon` link preview) now throw `NOT_SUPPORTED` instead of being silently ignored
- Added `ROADMAP.md` describing the path to 1.0.0
- Reformatted the codebase with Biome (no behavior change)

## 0.6.0

- `sendFile` supports a custom `thumbnail` and best-effort live photos (`photo_live`: still frame plus a `MOTION_PHOTO` association)
- Stickers support the `meta` (AI sticker) and `premium` flags through the `StickerMessage` proto
- `sendIAMessage` supports `v2` (`messageVersion: 2`)
- `groupStatus` supports a close friends audience (`private: { name, emoji }`) through `statusAudienceMetadata`
- `sendMessageModify` supports `ads`, rendering an external ad reply card, and `type: 'preview-link'`
- `lock` (sticker) and `ratio`/`icon` (modify) remain unsupported because they have no documented wire representation

## 0.5.0

- `sendFile` attaches cover art to audio files with the `APIC` option (ID3 APIC for mp3, attached picture for m4a/mp4)
- The FFmpeg conversion tests now cover the audio cover path

## 0.4.0

- Adopted Baileys' modern connection lifecycle (`autoConnect: false`, `sock.connect()`, socket-owned reconnect policy) instead of recreating the socket manually: caches survive reconnects, `515` reconnects immediately and terminal codes stop the loop
- Zirconium now only performs connection side effects (clearing the session on `401`, reporting `440/403/411` errors)
- Documented the lifecycle in `DESIGN.md`

## 0.3.1

- Added optional `listIds` to `SessionStore` and every adapter, forwarded to Baileys so stored `message-secret` records can be cleaned up
- Added a production socket configuration guide (`docs/socket-config.md`) and wired message store, group cache and retry cache into the example bots

## 0.3.0

- Added `sendAlbumMessage` (album parent message plus `MEDIA_ALBUM` associations)
- Stickers can carry a sound track through the `sound` option
- Group status text supports `font` in addition to background and text colors
- Interactive messages are validated before sending: at most 10 quick replies or 3 call-to-action buttons, no mixing, and carousel cards require a media header (`INVALID_BUTTONS`)
- `sendMessageModify` supports `largeThumb` by uploading a high quality thumbnail
- The message `body` falls back to Baileys' `getInteractiveResponse()`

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
