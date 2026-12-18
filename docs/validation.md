# M4 validation checklist (towards 1.0.0)

Manual validation of everything that depends on how WhatsApp clients render
messages. Use a **dedicated test account and test devices**, never a personal
account. Record results in [`compatibility.md`](./compatibility.md).

## Prerequisites

- [ ] Dedicated WhatsApp test number, linked to a throwaway phone
- [ ] At least one Web client, one Android device and one iOS device
- [ ] The example bot running (`example/index.js`) with FFmpeg installed
- [ ] A second number to act as a regular chat partner, plus one test group
- [ ] The latest published version under test (`npm view @zirconiumx/zirconium version`)

## How to record results

For every row in the matrix below, note on each platform:

| Status       | Meaning                                                              |
| ------------ | -------------------------------------------------------------------- |
| `verified`   | Received and rendered as expected                                    |
| `partial`    | Received but some element is missing (caption, button, thumbnail...) |
| `failed`     | Not received, rejected or crashes                                    |
| `unverified` | Not tested on that platform                                          |

Record the version, platform, device and a one-line note in `compatibility.md`.
Any `failed` result becomes a GitHub issue with logs and a minimal reproduction.

## 1. Connection

| Test                 | How                                  | Expected                                   |
| -------------------- | ------------------------------------ | ------------------------------------------ |
| Pairing code         | Fresh session, `pairing.state: true` | Code shows, device links, `ready` fires    |
| QR login             | `pairing.state: false`               | QR shows and links                         |
| Post-pairing restart | Stop and restart the bot             | Reconnects without a new code              |
| Reconnect            | Toggle airplane mode briefly         | Reconnects with backoff                    |
| Logout               | `client.logout()`                    | Session is cleared and can be paired again |

## 2. Text and previews

| Test            | Trigger                                               | Expected                         |
| --------------- | ----------------------------------------------------- | -------------------------------- |
| Plain text      | `.hello`                                              | Text reply, correct name         |
| Quote           | Reply to a message with `.ping`                       | Quoted bubble                    |
| Mentions        | `client.reply(chat, 'Hi @<number>', m, { mentions })` | Mention highlighted              |
| Fake quote      | `.verify` style helper                                | Fake quoted bubble               |
| Link preview    | `sendMessageModify`                                   | Title and thumbnail              |
| Large thumbnail | `largeThumb: true`                                    | Larger preview image             |
| Ad reply        | `ads: true/false`                                     | Ad card with/without attribution |

## 3. Media

| Test       | Trigger            | Expected                       |
| ---------- | ------------------ | ------------------------------ |
| Image      | `.sendfile` image  | Image with caption             |
| Video      | video file         | Playable video                 |
| Document   | PDF                | Document with filename         |
| Audio      | mp3                | Playable audio                 |
| Voice note | `ptt: true`        | Waveform, playable             |
| View once  | `viewOnce: true`   | Opens once                     |
| Thumbnail  | `thumbnail` option | Custom preview                 |
| Stream     | `stream: true`     | Same media, not buffered       |
| Album      | `sendAlbumMessage` | All items grouped as one album |
| PTV        | `sendPtv`          | Round video note               |
| APIC       | mp3 + cover        | Cover shown in the player      |

## 4. Stickers

| Test          | Trigger                | Expected                      |
| ------------- | ---------------------- | ----------------------------- |
| Static        | `.sticker` on an image | Sticker                       |
| Animated      | gif/video              | Animated sticker (max 10 s)   |
| Pack metadata | `packname`/`author`    | Correct pack name             |
| Sound         | `sound` option         | Sticker plays audio           |
| AI flag       | `meta: true`           | AI sticker badge, if any      |
| Premium flag  | `premium: true`        | Premium sticker badge, if any |
| Lock          | `lock: true`           | Throws `NOT_SUPPORTED`        |

## 5. Polls, contacts, forwarding

| Test        | Trigger             | Expected                      |
| ----------- | ------------------- | ----------------------------- |
| Poll        | `.poll Yes \| No`   | Options render, votes counted |
| Multiselect | `multiselect: true` | Several votes allowed         |
| Image poll  | options with images | Images attached to options    |
| Poll result | `pollResult`        | Result snapshot               |
| Contact     | `sendContact`       | vCard card                    |
| Forward     | `copyNForward`      | Forwarded label               |

## 6. Interactive messages

| Test           | Trigger                         | Expected                        |
| -------------- | ------------------------------- | ------------------------------- |
| Quick replies  | `.buttons`                      | Buttons render and reply        |
| CTA            | `cta_url`/`cta_copy`/`cta_call` | Actions work                    |
| Mixed buttons  | quick reply + CTA               | Throws `INVALID_BUTTONS`        |
| List           | `multiple` option               | Selectable list                 |
| Carousel       | `sendCarousel`                  | Cards with media and buttons    |
| Legacy buttons | `replyButton`                   | Android/Web rendering           |
| v2             | `v2: true`                      | Same or product-style rendering |

## 7. Group status and rich messages

| Test               | Trigger                        | Expected                    |
| ------------------ | ------------------------------ | --------------------------- |
| Group status text  | `groupStatus` with colors/font | Colored post                |
| Group status media | image/audio                    | Media post                  |
| Close friends      | `private: { name, emoji }`     | Audience label              |
| Rich message       | `.meta`                        | Text, code and table render |
| Reels              | `reels` section                | Carousel of reels           |
| Posts/products     | `posts`/`products`             | Inline image plus text      |

## 8. Events

| Test                                | Expected                        |
| ----------------------------------- | ------------------------------- |
| `message` on incoming text          | Context with chat, sender, body |
| `message.delete` after revoke       | Delete context                  |
| `message.receipt`                   | Receipt for a sent message      |
| `group.add`/`group.promote`         | Context with participants       |
| `group.request`                     | Join request context            |
| `caller` on an incoming call        | Call event                      |
| `poll` after a vote                 | Poll update                     |
| `presence.update` (after subscribe) | Presence data                   |
| `lid-mapping`                       | PN/LID mapping                  |

## Exit criteria

- [ ] No `failed` rows for core messaging (text, media, polls, buttons)
- [ ] Remaining `partial`/`unverified` rows are documented as experimental
- [ ] `compatibility.md` reflects the results of this run
- [ ] All issues found are fixed or explicitly accepted
- [ ] Two consecutive days without new critical findings before starting `1.0.0-rc.1`
