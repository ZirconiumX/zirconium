# Messaging helpers

Every helper in this document is a method of `Client`, except the low-level
exports at the end. `chat` is the target chat JID. `m` is an optional quote
source: a `WAMessage` or a `MessageContext` (the value a plugin receives).
Helpers that accept media take a local path, an HTTP(S) URL or a `Buffer`.

Most helpers resolve to the sent `WAMessage`, or to `undefined` when the socket
returns no message. `sendProgress` resolves to `void`. The relay-based helpers
(`sendFromAI`, `pollResult`, `sendMetaMsg`) always resolve to a `WAMessage` or
throw.

## Errors

Failures throw a `ZirconiumError` with a machine-readable `code`:

| Code               | Meaning                                                                         |
| ------------------ | ------------------------------------------------------------------------------- |
| `NOT_SUPPORTED`    | An option has no documented WhatsApp wire representation.                        |
| `INVALID_BUTTONS`  | The button combination or count cannot be rendered by WhatsApp.                  |
| `NO_FFMPEG`        | A media conversion needs FFmpeg, but no `ffmpeg` binary is in `PATH`.             |
| `UNSUPPORTED_MEDIA`| The source cannot be converted, or is not the media kind the helper requires.    |
| `NOT_CONNECTED`    | The client has no connected socket yet.                                          |

## Text

| Helper         | Signature                          | Returns                            |
| -------------- | ---------------------------------- | ---------------------------------- |
| `reply`        | `reply(chat, text, m?, options?)`   | `Promise<WAMessage \| undefined>`   |
| `sendReact`    | `sendReact(chat, emoji, key)`       | `Promise<WAMessage \| undefined>`   |
| `sendProgress` | `sendProgress(chat, text, m?, options?)` | `Promise<void>`               |

`reply` sends plain text. `sendReact` reacts to a message; pass `m.key` as
`key`. `sendProgress` sends an animated progress bar and then edits it into the
final text.

### `TextOptions`

Used by `reply` and as the base of `ProgressOptions` and `ModifyOptions`.

| Option                | Type       | Default | Description                                                    |
| --------------------- | ---------- | ------- | -------------------------------------------------------------- |
| `mentions`            | `string[]` | -       | JIDs to mention in the text.                                   |
| `ephemeralExpiration` | `number`   | -       | Disappearing-message expiration in seconds, forwarded to Baileys. |

`mentions` is applied by `reply` and `sendMessageModify`; `ephemeralExpiration`
is applied by `reply`.

### `ProgressOptions`

Extends `TextOptions`.

| Option     | Type     | Default | Description                                              |
| ---------- | -------- | ------- | -------------------------------------------------------- |
| `steps`    | `number` | `5`     | Animation steps. Values below `1` are clamped to `1`.     |
| `interval` | `number` | `400`   | Delay between edits, in milliseconds.                     |

Only `steps` and `interval` are used; the inherited `mentions` and
`ephemeralExpiration` are not applied.

`sendProgress` first sends a `0%` bar, edits it once per step, and finally edits
it to `text`. If sending or editing fails, it falls back to sending `text` as a
new message.

### Example

```js
await client.reply(chat, 'Hello!', m)
await client.reply(chat, 'Hi @628123', m, { mentions: ['628123@s.whatsapp.net'] })

await client.sendReact(chat, '🔥', m.key)

// animated progress bar, then the final text
await client.sendProgress(chat, 'Done!', m, { steps: 5, interval: 300 })
```

## Link previews and fake quotes

| Helper                | Signature                                | Returns                          |
| --------------------- | ---------------------------------------- | -------------------------------- |
| `sendMessageModify`   | `sendMessageModify(chat, text, m?, options?)` | `Promise<WAMessage \| undefined>` |
| `sendMessageModifyV2` | `sendMessageModifyV2(chat, text, quoted, options?)` | `Promise<WAMessage \| undefined>` |
| `sendMessageVerify`   | `sendMessageVerify(chat, text, fakeQuoteText)` | `Promise<WAMessage \| undefined>` |

`sendMessageModify` attaches a link preview you control instead of the one
WhatsApp generates. `sendMessageModifyV2` does the same while quoting a message;
`quoted` can be a real message or a string, which becomes a synthetic quoted
message containing that text. `sendMessageVerify` is the plain-text shorthand
for `sendMessageModifyV2` without options.

### `ModifyOptions`

Extends `TextOptions`.

| Option        | Type                                      | Default | Description                                                                                       |
| ------------- | ----------------------------------------- | ------- | ------------------------------------------------------------------------------------------------- |
| `title`       | `string`                                  | `''`    | Preview title, or ad card title.                                                                   |
| `description` | `string`                                  | `''`    | Link preview description. The ad card uses the message text as its body instead.                   |
| `thumbnail`   | `string \| Buffer`                        | -       | Thumbnail source. Converted to JPEG unless it already is JPEG.                                     |
| `url`         | `string`                                  | `''`    | Preview URL, also used as the ad card source URL when set.                                         |
| `largeThumb`  | `boolean`                                 | `false` | Link preview: upload the thumbnail as high-quality media. Ad card: render a larger thumbnail.      |
| `ads`         | `boolean`                                 | -       | Render an external ad reply card. `true` shows ad attribution, `false` hides it.                   |
| `type`        | `'preview-link'`                          | -       | Force the link preview rendering even when `ads` is set.                                           |
| `ratio`       | `'landscape' \| 'portrait' \| 'square'`    | -       | Not supported. Throws `NOT_SUPPORTED` when set.                                                    |
| `icon`        | `string`                                  | -       | Not supported. Throws `NOT_SUPPORTED` when set.                                                    |

Setting `ads` to either `true` or `false` renders the ad card, unless
`type: 'preview-link'` is also set.

### Errors

- `NOT_SUPPORTED` when `ratio` or `icon` is set.
- `NO_FFMPEG` when the thumbnail must be converted and FFmpeg is missing.
- `UNSUPPORTED_MEDIA` when FFmpeg fails to convert the thumbnail.

### Example

```js
await client.sendMessageModify(chat, 'Check this', m, {
   title: 'Example',
   description: 'A link preview',
   url: 'https://example.com',
   thumbnail: 'https://example.com/cover.jpg' // or Buffer / path
})

// quote text that was never sent
await client.sendMessageModifyV2(chat, 'Look', '© My Bot', {
   title: 'Example',
   url: 'https://example.com'
})
await client.sendMessageVerify(chat, 'Look', '© My Bot')
```

## AI label

### `sendFromAI(chat, text, m?)`

Sends text with AI bot metadata attached. Returns `Promise<WAMessage>`.

The metadata is set in `messageContextInfo` as `botMetadata.invokerJid`. This is
best effort: WhatsApp only renders the label for Business accounts.

### Errors

- `NOT_CONNECTED` when the client is not connected.
- `UNSUPPORTED_MEDIA` when the outgoing message cannot be generated.

### Example

```js
await client.sendFromAI(chat, 'Hi! I am an AI.', m)
```

## Media

| Helper             | Signature                                      | Returns                          |
| ------------------ | ---------------------------------------------- | -------------------------------- |
| `sendFile`         | `sendFile(chat, source, filename, caption, m?, options?)` | `Promise<WAMessage \| undefined>` |
| `sendPtv`          | `sendPtv(chat, source, m?)`                     | `Promise<WAMessage \| undefined>` |
| `sendAlbumMessage` | `sendAlbumMessage(chat, items, m?)`             | `Promise<WAMessage \| undefined>` |

`sendFile` detects whether the source is an image, video or audio and falls back
to a document. `sendPtv` sends a video note (PTV). `sendAlbumMessage` sends an
album of images and videos.

### `SendFileOptions`

| Option       | Type               | Default  | Description                                                                                                              |
| ------------ | ------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------ |
| `document`   | `boolean`          | `false`  | Force a document send, even for image, video or audio.                                                                   |
| `ptt`        | `boolean`          | `false`  | Convert audio to an OGG/Opus voice note.                                                                                  |
| `seconds`    | `number`           | -        | Duration metadata for audio and video.                                                                                    |
| `mimetype`   | `string`           | detected | Override the detected MIME type.                                                                                          |
| `gifPlayback`| `boolean`          | -        | Play a video as a GIF.                                                                                                    |
| `viewOnce`   | `boolean`          | `false`  | Send as a view-once message.                                                                                              |
| `APIC`       | `string \| Buffer` | -        | Cover art for audio (mp3/m4a). Ignored for OGG/Opus.                                                                      |
| `thumbnail`  | `string \| Buffer` | -        | Thumbnail for image, video and document sends. Converted to JPEG when needed.                                             |
| `photo_live` | `boolean`          | `false`  | Send a video as a live photo: a still frame plus the motion video. Requires a video source.                               |
| `stream`     | `boolean`          | `false`  | Stream path and URL sources through Baileys instead of buffering. Applies only to string sources without the other conversions. |

When `filename` is empty, the name becomes `file.<detected extension>` (or
`file.bin`; in `stream` mode the fallback is always `file.bin`). Streaming
applies only when the source is a path or URL and `ptt`, `APIC`, `photo_live`
and `thumbnail` are not set; those options fall back to buffering.

A `ptt` send converts the audio to OGG/Opus. `APIC` attaches cover art to
mp3/m4a audio; the cover is converted to JPEG when needed. `photo_live` sends
the first frame as an image, then the video associated with it as
`MOTION_PHOTO`, and returns the image message.

### `AlbumItem`

| Field     | Type               | Default      | Description                                                          |
| --------- | ------------------ | ------------ | -------------------------------------------------------------------- |
| `url`     | `string \| Buffer` | required     | Media source.                                                        |
| `caption` | `string`           | -            | Caption for the item.                                                |
| `type`    | `'image' \| 'video'` | detected   | Item kind. Defaults to video for `video/*`, image otherwise.          |

Every item is buffered before sending. The helper first sends the parent album
message with the expected image and video counts, then sends each item
associated with it, and returns the parent message.

`sendPtv` requires a video source and WhatsApp limits video notes to 10 seconds.

### Errors

- `UNSUPPORTED_MEDIA` when `photo_live` is used with a non-video source, or when
  `sendPtv` receives a non-video source.
- `NO_FFMPEG` when a conversion (`ptt`, `APIC`, `thumbnail`, `photo_live`) needs
  FFmpeg and it is missing.
- `UNSUPPORTED_MEDIA` when FFmpeg fails to convert the media.

### Example

```js
// auto-detected image, video, audio, otherwise document
await client.sendFile(chat, './photo.jpg', 'photo.jpg', 'Caption', m)
await client.sendFile(chat, './audio.mp3', '', '', m, { mimetype: 'audio/mpeg' })

// forced types
await client.sendFile(chat, './file.pdf', 'file.pdf', 'Caption', m, { document: true })
await client.sendFile(chat, './voice.mp3', '', '', m, { ptt: true }) // converted to OGG/Opus
await client.sendFile(chat, './photo.jpg', '', '', m, { viewOnce: true })

// video note (max 10 s)
await client.sendPtv(chat, './video.mp4', m)

// custom thumbnail
await client.sendFile(chat, './photo.jpg', 'photo.jpg', 'Caption', m, {
   thumbnail: './thumb.jpg'
})

// live photo: still frame plus motion video (best effort)
await client.sendFile(chat, './clip.mp4', 'clip.mp4', 'Caption', m, { photo_live: true })

// audio cover art (ID3 APIC for mp3, attached picture for m4a)
await client.sendFile(chat, './song.mp3', 'song.mp3', '', m, { APIC: './cover.jpg' })

// album: one parent message plus each media item
await client.sendAlbumMessage(
   chat,
   [
      { url: './first.jpg', caption: 'First' },
      { url: './second.jpg', caption: 'Second' },
      { url: './clip.mp4', caption: 'Video' }
   ],
   m
)
```

## Stickers

### `sendSticker(chat, source, m?, options?)`

Sends an image, GIF or video as a WhatsApp sticker. Returns
`Promise<WAMessage | undefined>`.

Non-webp inputs are converted with FFmpeg. GIF and video inputs produce an
animated sticker; everything else produces a static one.

### `SendStickerOptions`

| Option     | Type               | Default | Description                                                                                       |
| ---------- | ------------------ | ------- | ------------------------------------------------------------------------------------------------- |
| `packname` | `string`           | `''`    | Sticker pack name.                                                                                |
| `author`   | `string`           | `''`    | Sticker pack publisher.                                                                           |
| `meta`     | `boolean`          | `false` | Mark the sticker as AI-generated (`isAiSticker`).                                                  |
| `premium`  | `boolean`          | `false` | Send as a premium sticker.                                                                         |
| `sound`    | `string \| Buffer` | -       | Sound to play with the sticker (Ogg Opus or MP4/M4A).                                              |
| `lock`     | `boolean`          | -       | Not supported. Throws `NOT_SUPPORTED` when set.                                                    |

WhatsApp limits sticker sound to 1 MB and 30 seconds; channels, statuses and
bots reject it. When `meta` or `premium` is set, the sticker is uploaded and
relayed through `relayContent`, and `sound` is not attached.

### Errors

- `NOT_SUPPORTED` when `lock` is set.
- `NO_FFMPEG` when a non-webp input must be converted and FFmpeg is missing.
- `UNSUPPORTED_MEDIA` when FFmpeg fails to convert the media.

### Example

```js
await client.sendSticker(chat, './image.png', m, { packname: 'Pack', author: 'Me' })
await client.sendSticker(chat, './animation.gif', m) // animated
await client.sendSticker(chat, './image.webp', m, { sound: './sound.ogg' })
await client.sendSticker(chat, './image.webp', m, { meta: true })
await client.sendSticker(chat, './image.webp', m, { premium: true })
```

## Polls

| Helper       | Signature                          | Returns                          |
| ------------ | ---------------------------------- | -------------------------------- |
| `sendPoll`   | `sendPoll(chat, name, options, m?)` | `Promise<WAMessage \| undefined>` |
| `pollResult` | `pollResult(chat, result, m?)`      | `Promise<WAMessage>`             |

### `PollOptions`

| Option        | Type                       | Default | Description                                  |
| ------------- | -------------------------- | ------- | -------------------------------------------- |
| `options`     | `(string \| PollOption)[]`  | required | Poll options.                               |
| `multiselect` | `boolean`                  | `false` | Allow selecting more than one option.        |

`PollOption` is `{ name: string, image?: string | Buffer }`.

`sendPoll` sets the selectable count to the number of options when
`multiselect` is true, and to `1` otherwise. When any option has an image, it
sends an image poll: the poll carries `contentType: 'IMAGE'` and the SHA-256
hash of each option image, then each image is sent separately with the option
name as caption and associated with the poll. Options without an image
contribute the hash of an empty buffer.

`PollResult` is `{ name: string, votes: { name: string, count: number }[] }`.
`pollResult` sends a poll result snapshot through `relayContent`.

### Errors

- `NOT_CONNECTED` and `UNSUPPORTED_MEDIA` from `pollResult` when the message
  cannot be generated or relayed.
- Source fetch errors propagate from image options.

### Example

```js
await client.sendPoll(chat, 'Do you like it?', { options: ['Yes', 'No'] })
await client.sendPoll(chat, 'Pick many', { options: ['A', 'B'], multiselect: true })

// image poll: option images are sent alongside the poll
await client.sendPoll(chat, 'Choose one', {
   options: [
      { name: 'menu', image: 'https://example.com/menu.jpg' },
      { name: 'runtime', image: 'https://example.com/runtime.jpg' }
   ]
})

await client.pollResult(chat, {
   name: 'Demo',
   votes: [{ name: 'Yes', count: 10 }]
})
```

## Contacts and forwarding

| Helper         | Signature                          | Returns                          |
| -------------- | ---------------------------------- | -------------------------------- |
| `sendContact`  | `sendContact(chat, contacts, m?, org?)` | `Promise<WAMessage \| undefined>` |
| `copyNForward` | `copyNForward(chat, m, forceForward?)`  | `Promise<WAMessage \| undefined>` |

### `ContactInfo` and `OrgInfo`

| Field     | Type     | Description                                      |
| --------- | -------- | ------------------------------------------------ |
| `name`    | `string` | Display name.                                    |
| `number`  | `string` | Phone number with country code, digits only.      |
| `about`   | `string` | Optional note, written to the vCard `NOTE` field. |

| Field     | Type     | Description                          |
| --------- | -------- | ------------------------------------ |
| `org`     | `string` | Organization name.                   |
| `website` | `string` | Website URL.                         |
| `email`   | `string` | Email address.                       |

`sendContact` builds vCard 3.0 entries with `FN`, `TEL` (including `waid` and a
`+` prefixed number), and the optional `NOTE`, `ORG`, `URL` and `EMAIL` fields.
A single contact uses its name as the message display name; multiple contacts
use the joined names.

`copyNForward` forwards `m` to `chat`. With `forceForward` set to `true`, media
is uploaded again instead of reusing the original file.

### Errors

- `UNSUPPORTED_MEDIA` when `copyNForward` receives nothing to forward.

### Example

```js
await client.sendContact(
   chat,
   [{ name: 'Alice', number: '628123', about: 'Owner' }],
   m,
   { org: 'My Company', website: 'https://example.com', email: 'hi@example.com' }
)

await client.copyNForward(chat, m) // forward
await client.copyNForward(chat, m, true) // re-upload media
```

## Interactive buttons

### `sendIAMessage(chat, buttons, m?, options?)`

Sends an interactive message with native flow buttons. Returns
`Promise<WAMessage | undefined>`.

Zirconium accepts raw buttons in the classic bot style
(`{ name, buttonParamsJson }`) as well as simple `{ text, command }` pairs, and
converts them to Baileys native flow buttons with `toNativeFlowButton`.

### `RawButton`

| Field              | Type                     | Description                                                                |
| ------------------ | ------------------------ | -------------------------------------------------------------------------- |
| `name`             | `string`                 | Button kind: `quick_reply`, `cta_url`, `cta_copy`, `cta_call`, `single_select`, or a custom name. |
| `buttonParamsJson` | `string`                 | JSON parameters, parsed into `params`.                                      |
| `params`           | `Record<string, unknown>` | Parameters used directly instead of `buttonParamsJson`.                     |
| `text`             | `string`                 | Display text fallback.                                                      |
| `command`          | `string`                 | Button id fallback for quick replies.                                        |

### Conversion

| Input `name`   | Output                                                                        |
| -------------- | ----------------------------------------------------------------------------- |
| `quick_reply`  | `{ type: 'quick_reply', id, text }` with `id` from `params.id` or `command`.    |
| `cta_url`      | `{ type: 'cta_url', text, url, merchantUrl? }`.                                |
| `cta_copy`     | `{ type: 'cta_copy', text, code }` with `code` from `params.copy_code`.         |
| `cta_call`     | `{ type: 'cta_call', text, phoneNumber }` from `params.phone_number`.           |
| `single_select`| `{ type: 'single_select', title, sections }`.                                   |
| any other name | `{ name, buttonParamsJson }`, keeping the custom native flow name.              |
| no `name`      | A quick reply when both `text` and `command` are set; otherwise the button is dropped. |

`display_text` from the parameters takes precedence over `text`.

### `IAMessageOptions`

| Option     | Type                        | Default | Description                                                                                       |
| ---------- | --------------------------- | ------- | ------------------------------------------------------------------------------------------------- |
| `header`   | `string`                    | -       | Header title. With `media`, used as the media header title.                                        |
| `content`  | `string`                    | -       | Body text.                                                                                        |
| `footer`   | `string`                    | -       | Footer text.                                                                                      |
| `media`    | `string \| Buffer`          | -       | Image or video header. Other media throws `UNSUPPORTED_MEDIA`.                                     |
| `v2`       | `boolean`                   | `false` | Request `messageVersion: 2` (product-style rendering). Best effort; WhatsApp currently renders v1.  |
| `multiple` | `object`                    | -       | Collect the buttons in a selectable list under one `single_select` button.                         |

`multiple` accepts:

| Field          | Type     | Default    | Description                                              |
| -------------- | -------- | ---------- | -------------------------------------------------------- |
| `name`         | `string` | -          | Fallback section title.                                  |
| `code`         | `string` | -          | Accepted by the type; the current implementation does not use it. |
| `list_title`   | `string` | `name` or `'Select'` | Section title.                                  |
| `button_title` | `string` | `'Tap Here!'`        | Label of the list button.                        |

Each list row uses `id` from the button parameters (`id`, then `command`, then
`url`, then a generated `row_<index>`), and a title from `display_text`, then
`text`, then `Option <n>`.

Quick replies and call-to-action buttons cannot be mixed in one message because
WhatsApp does not render it. A message holds at most 10 quick replies or 3 CTAs.
The `multiple` list button counts as a quick reply, so it cannot be combined
with CTAs.

### Errors

- `INVALID_BUTTONS` when quick replies and CTAs are mixed, when there are more
  than 10 quick replies, or more than 3 CTAs.
- `UNSUPPORTED_MEDIA` when header media is not an image or video.

### Example

```js
const buttons = [
   {
      name: 'quick_reply',
      buttonParamsJson: JSON.stringify({ display_text: 'OWNER', id: '.owner' })
   },
   {
      name: 'quick_reply',
      buttonParamsJson: JSON.stringify({ display_text: 'PING', id: '.ping' })
   }
]

await client.sendIAMessage(chat, buttons, m, {
   header: 'Header',
   content: 'Pick an option',
   footer: 'Footer',
   media: 'https://example.com/cover.jpg' // optional image/video header
})

await client.sendIAMessage(chat, buttons, m, {
   content: 'Hi!',
   multiple: {
      name: 'Menu',
      list_title: 'Select',
      button_title: 'Tap here!'
   }
})

const ctas = [
   {
      name: 'cta_url',
      buttonParamsJson: JSON.stringify({
         display_text: 'Website',
         url: 'https://example.com'
      })
   },
   {
      name: 'cta_copy',
      buttonParamsJson: JSON.stringify({ display_text: 'Copy', copy_code: '123456' })
   },
   {
      name: 'cta_call',
      buttonParamsJson: JSON.stringify({ display_text: 'Call', phone_number: '628123' })
   }
]

await client.sendIAMessage(chat, ctas, m, { content: 'Call to action' })
```

## Carousel

### `sendCarousel(chat, cards, m?, options?)`

Sends an interactive carousel. Returns `Promise<WAMessage | undefined>`.
The only option is `content`, the body text above the cards.

### `CarouselCard`

| Field               | Type                                      | Description                                             |
| ------------------- | ----------------------------------------- | ------------------------------------------------------- |
| `header.imageMessage` | `string \| Buffer`                      | Image header.                                           |
| `header.videoMessage` | `string \| Buffer`                      | Video header.                                           |
| `image`             | `string \| Buffer`                        | Media fallback when no header media is set.              |
| `body.text`         | `string`                                  | Card body text.                                         |
| `footer`            | `string`                                  | Card footer text.                                       |
| `nativeFlowMessage.buttons` | `RawButton[]`                     | Card buttons.                                           |
| `buttons`           | `RawButton[]`                             | Shorthand used when `nativeFlowMessage.buttons` is absent. |

Every card must have an image or video. The media is resolved with the same
header builder as interactive messages.

### Errors

- `INVALID_BUTTONS` when a card has no image or video header.
- `UNSUPPORTED_MEDIA` when the header media is not an image or video.

### Example

```js
await client.sendCarousel(
   chat,
   [
      {
         header: { imageMessage: 'https://example.com/card.jpg' },
         body: { text: 'Card body' },
         nativeFlowMessage: {
            buttons: [
               {
                  name: 'cta_url',
                  buttonParamsJson: JSON.stringify({
                     display_text: 'Open',
                     url: 'https://example.com'
                  })
               }
            ]
         }
      }
   ],
   m,
   { content: 'Hi!' }
)
```

## Legacy reply buttons

### `replyButton(chat, buttons, m?, options?)`

Sends legacy reply buttons (`buttonsMessage`). Returns
`Promise<WAMessage | undefined>`.

### `ReplyButtonOptions`

| Option     | Type                                | Default | Description                          |
| ---------- | ----------------------------------- | ------- | ------------------------------------ |
| `text`     | `string`                            | `''`    | Body text. Required by the type.      |
| `footer`   | `string`                            | `''`    | Footer text. Required by the type.    |
| `media`    | `string \| Buffer`                  | -       | Image or video header.               |
| `document` | `{ filename: string }`              | -       | Document header; used with `media`.   |
| `location` | `{ name: string, description?: string }` | -  | Location header.                     |

Header precedence: `document` with `media` sends a document header;
`location` sends a location header (latitude and longitude `0`, `description`
as the address); otherwise `media` sends an image or video header. Without any
of these, the message has no header.

Buttons with a `name` other than `quick_reply` become native flow info entries,
keeping `buttonParamsJson` when given. Other buttons become plain reply
buttons using their id and display text.

### Errors

- `UNSUPPORTED_MEDIA` when `media` is not an image or video.

### Example

```js
await client.replyButton(
   chat,
   [
      { text: 'Runtime', command: '.runtime' },
      { text: 'Statistic', command: '.stat' },
      {
         name: 'single_select',
         params: { title: 'More', sections: [{ rows: [{ title: 'Menu', id: '.menu' }] }] }
      }
   ],
   m,
   {
      text: 'Hi!',
      footer: '© My Bot',
      media: 'https://example.com/cover.jpg' // or document/location
   }
)
```

## Group status

### `groupStatus(chat, content, options?)`

Posts a group status to a group JID. Returns
`Promise<WAMessage | undefined>`.

`content` is either a `GroupStatusContent` object or a `WAMessage`. A message is
forwarded as a status.

### `GroupStatusContent`

| Field        | Type               | Description                                                     |
| ------------ | ------------------ | --------------------------------------------------------------- |
| `text`       | `string`           | Text status.                                                    |
| `media`      | `string \| Buffer` | Image, video or audio post.                                      |
| `caption`    | `string`           | Caption for image and video posts.                               |
| `background` | `string`           | Text background color, `#RRGGBB` or `#AARRGGBB`.                 |
| `color`      | `string`           | Text color, `#RRGGBB` or `#AARRGGBB`.                            |
| `font`       | `number`           | Font type. WhatsApp Web uses `6` (bold sans) for text statuses.  |

Eight-digit colors are read as `#AARRGGBB`: the first two digits are alpha.

### `GroupStatusOptions`

| Option    | Type                          | Description                                            |
| --------- | ----------------------------- | ------------------------------------------------------ |
| `private` | `{ name: string, emoji?: string }` | Close friends audience; renders the status as a named list. |

The `private` audience is attached to text and media posts. Forwarded messages
cannot carry it. Audio is sent as a voice note and does not use `caption`.

### Errors

- `UNSUPPORTED_MEDIA` when `media` is not an image, video or audio file, or
  when the status message cannot be generated.
- `NOT_CONNECTED` when a text or forwarded status is sent while the client is
  not connected.

### Example

```js
await client.groupStatus(groupJid, {
   text: 'Hi!',
   background: '#FF0000',
   color: '#222222',
   font: 6
})
await client.groupStatus(groupJid, { media: './photo.jpg', caption: 'Photo' })
await client.groupStatus(groupJid, m.quoted.message) // forward a message as a status

// close friends audience (renders a named list)
await client.groupStatus(
   groupJid,
   { text: 'Hi!' },
   { private: { name: 'Inner circle', emoji: '🔥' } }
)
```

## Rich ("meta") messages

### `sendMetaMsg(chat, sections, m?, options?)`

Sends a rich AI response built from sections. Returns `Promise<WAMessage>`.
The message is sent as a forwarded AI bot response (`botForwardedMessage`).

### `MetaSection`

| Shape                                                        | Renders                                              |
| ------------------------------------------------------------ | ---------------------------------------------------- |
| `{ text: string }`                                           | Markdown text.                                       |
| `{ code: { language?: string, code: string } }`               | Code block.                                          |
| `{ table: { title?: string, headers: string[], rows: string[][] } }` | Table with a header row.                       |
| `{ muted: string }`                                          | Muted metadata text.                                 |
| `{ suggestions: string[] }`                                  | Follow-up suggestion pills.                          |
| `{ sources: { icon?: string, title: string, url: string }[] }` | Search sources.                                     |
| `{ reels: MetaReel[] }`                                       | Content carousel of reels.                           |
| `{ posts: MetaPost[] }`                                       | Carousel of social posts.                            |
| `{ products: MetaProduct \| MetaProduct[] }`                  | Product cards.                                       |

### `MetaReel`, `MetaPost` and `MetaProduct`

| `MetaReel` field | Type      | Description                |
| ---------------- | --------- | -------------------------- |
| `creator`        | `string`  | Creator name.              |
| `avatar`         | `string`  | Creator avatar URL.        |
| `verified`       | `boolean` | Verified badge.            |
| `thumbnail`      | `string`  | Thumbnail URL, required.   |
| `url`            | `string`  | Reel URL.                  |
| `source`         | `string`  | Source app, defaults to `'IG'`. |

| `MetaPost` field | Type      | Description                         |
| ---------------- | --------- | ----------------------------------- |
| `username`       | `string`  | Author name.                        |
| `avatar`         | `string`  | Author avatar URL.                  |
| `verified`       | `boolean` | Verified badge.                     |
| `caption`        | `string`  | Post caption.                       |
| `url`            | `string`  | Post URL.                           |
| `thumbnail`      | `string`  | Thumbnail URL, required.            |
| `source`         | `string`  | Source app, defaults to `'INSTAGRAM'`. |
| `post_type`      | `string`  | Post type, defaults to `'VIDEO'`.    |

| `MetaProduct` field | Type     | Description                    |
| ------------------- | -------- | ------------------------------ |
| `title`             | `string` | Product title, required.       |
| `image`             | `string` | Image URL.                     |
| `sale_price`        | `string` | Sale price.                    |
| `price`             | `string` | Regular price.                 |
| `brand`             | `string` | Brand name.                    |
| `url`               | `string` | Product URL.                   |

### `MetaOptions`

| Option     | Type       | Description                       |
| ---------- | ---------- | --------------------------------- |
| `title`    | `string`   | Title, rendered as a heading.      |
| `mentions` | `string[]` | JIDs added to `mentionedJid`.     |

WhatsApp's proto has native slots for text, code, table, inline image and content
carousels (reels). `muted`, `suggestions`, `sources`, `posts` and `products` are
rendered with the closest structures (text and inline images) and may look
different from other libraries.

### Errors

- `NOT_CONNECTED` when the client is not connected.
- `UNSUPPORTED_MEDIA` when the message cannot be generated.

### Example

```js
await client.sendMetaMsg(
   chat,
   [
      { text: 'Hello *world*, with mentions @628123' },
      { code: { language: 'javascript', code: 'const answer = 42' } },
      {
         table: {
            title: 'Data',
            headers: ['Code', 'User'],
            rows: [
               ['A-001', 'Alice'],
               ['B-002', 'Bob']
            ]
         }
      },
      { muted: 'Small muted note' },
      { suggestions: ['N', 'E', 'O', 'X'] },
      { sources: [{ title: 'GitHub', url: 'https://github.com/ZirconiumX/zirconium' }] },
      { reels: [{ creator: 'Alice', thumbnail: 'https://img/1.jpg', url: 'https://video/1' }] },
      {
         posts: [
            {
               username: 'Alice',
               caption: 'Post caption',
               thumbnail: 'https://img/2.jpg',
               url: 'https://post/2'
            }
         ]
      },
      {
         products: {
            title: 'Script',
            image: 'https://img/3.jpg',
            sale_price: 'Rp. 65.000',
            url: 'https://wa.me/6285'
         }
      }
   ],
   m,
   { title: 'My title', mentions: ['628123@s.whatsapp.net'] }
)
```

## Low-level exports

These functions are exported from `@zirconiumx/zirconium/messaging` for custom
helpers. The socket-based ones take the raw socket instead of a `Client`.

| Export                | Signature                                                        | Description                                                                                       |
| --------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `relayContent`        | `relayContent(sock, chat, content, m?, options?): Promise<WAMessage>` | Build a message from raw proto content and relay it. `options.groupStatus` marks a group status. Throws `NOT_CONNECTED` or `UNSUPPORTED_MEDIA`. |
| `quotedOf`            | `quotedOf(value?): WAMessage \| undefined`                        | Resolve a `WAMessage` or `MessageContext` into a quote.                                            |
| `toNativeFlowButton`  | `toNativeFlowButton(button): NativeFlowButton \| undefined`       | Convert one `RawButton`.                                                                          |
| `hasFfmpeg`           | `hasFfmpeg(): Promise<boolean>`                                   | Check once, then cache, whether `ffmpeg` is in `PATH`.                                             |
| `runFfmpeg`           | `runFfmpeg(args, input): Promise<Buffer>`                         | Run FFmpeg with `input` on stdin and return stdout. Throws `NO_FFMPEG` or `UNSUPPORTED_MEDIA`.       |
| `toJpeg`              | `toJpeg(input): Promise<Buffer>`                                  | Convert the first frame of an image to JPEG.                                                       |
| `toSticker`           | `toSticker(input, animated?): Promise<Buffer>`                    | Convert an image or video to a webp sticker scaled to fit 512×512. Animated output is capped at 10 seconds and 15 fps. |
| `toVoiceNote`         | `toVoiceNote(input): Promise<Buffer>`                             | Convert audio to an OGG/Opus voice note (48 kHz, mono, 64 kbps).                                   |
| `withAudioCover`      | `withAudioCover(audio, cover, mimetype?): Promise<Buffer>`        | Attach cover art: ID3 APIC for mp3, attached picture for m4a/mp4. Not supported for OGG/Opus.       |
| `addStickerMetadata`  | `addStickerMetadata(webp, metadata): Buffer`                      | Embed WhatsApp sticker metadata. Throws `UNSUPPORTED_MEDIA` for non-webp input.                    |

`StickerMetadata` accepts `sticker-pack-id` (defaults to a random UUID),
`sticker-pack-name`, `sticker-pack-publisher`, `emojis` (defaults to `['🤖']`)
and any additional JSON fields.

### Example

```js
import { readFile, writeFile } from 'node:fs/promises'
import { addStickerMetadata, relayContent, toSticker } from '@zirconiumx/zirconium/messaging'

const webp = await toSticker(await readFile('image.png'))
const sticker = addStickerMetadata(webp, { 'sticker-pack-name': 'Pack' })
await writeFile('sticker.webp', sticker)

await relayContent(client.socket, chat, {
   extendedTextMessage: { text: 'Sent as raw content' }
})
```
