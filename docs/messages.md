# Messaging helpers

Every helper in this document is a method of `Client`. Where a helper takes a
source, it accepts a local path, an HTTP(S) URL or a `Buffer`. The message context
`m` is always optional; pass it when the outgoing message should quote an earlier
one.

## Text

```js
await client.reply(chat, 'Hello!', m)
await client.reply(chat, 'Hi @628123', m, { mentions: ['628123@s.whatsapp.net'] })

await client.sendReact(chat, '🔥', m.key)

// animated progress bar, then the final text
await client.sendProgress(chat, 'Done!', m, { steps: 5, interval: 300 })
```

### Custom link previews

`sendMessageModify` attaches a preview you control instead of the one WhatsApp
generates:

```js
await client.sendMessageModify(chat, 'Check this', m, {
   title: 'Example',
   description: 'A link preview',
   url: 'https://example.com',
   thumbnail: 'https://example.com/cover.jpg' // or Buffer / path
})
```

Set `largeThumb: true` to upload the thumbnail as high quality media instead of a
small inline preview. `ads` switches to an external ad reply card, with
`showAdAttribution` following its value; add `type: 'preview-link'` to force the
link preview instead. `ratio` and `icon` are reserved.

### Fake quotes

```js
// quote text that was never sent
await client.sendMessageModifyV2(chat, 'Look', '© My Bot', { title: 'T', url: 'https://x' })
await client.sendMessageVerify(chat, 'Look', '© My Bot')
```

`sendMessageModifyV2` accepts either a real message or a string to use as the fake
quoted text. `sendMessageVerify` is the plain-text shorthand.

### AI label

```js
await client.sendFromAI(chat, 'Hi! I am an AI.', m)
```

This is best effort: it sets bot metadata in `messageContextInfo`, and WhatsApp
only renders the label for Business accounts.

## Media

`sendFile` detects the media type and falls back to a document when the source is
not an image, video or audio file.

```js
// auto-detected (image, video, audio, otherwise document)
await client.sendFile(chat, './photo.jpg', 'photo.jpg', 'Caption', m)
await client.sendFile(chat, buffer, '', '', m, { mimetype: 'audio/mpeg' })

// forced types
await client.sendFile(chat, './file.pdf', 'file.pdf', 'Caption', m, { document: true })
await client.sendFile(chat, './voice.mp3', '', '', m, { ptt: true }) // converted to OGG/Opus
await client.sendFile(chat, './photo.jpg', '', '', m, { viewOnce: true })

// video note (max 10 s)
await client.sendPtv(chat, './video.mp4', m)

// custom thumbnail for image/video/document
await client.sendFile(chat, './photo.jpg', 'photo.jpg', 'Caption', m, { thumbnail: './thumb.jpg' })

// live photo: first frame as image plus the video as its motion part (best effort)
await client.sendFile(chat, './clip.mp4', 'clip.mp4', 'Caption', m, { photo_live: true })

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

### Stickers

Stickers need FFmpeg for non-webp inputs:

```js
await client.sendSticker(chat, './image.png', m, { packname: 'Pack', author: 'Me' })
await client.sendSticker(chat, './animation.gif', m) // animated
await client.sendSticker(chat, './image.webp', m, { sound: './sound.ogg' }) // sticker with sound (1 MB / 30 s max)
await client.sendSticker(chat, './image.webp', m, { meta: true }) // AI sticker flag
await client.sendSticker(chat, './image.webp', m, { premium: true }) // premium sticker flag
```

`lock` (sticker) has no documented wire representation and is not supported.

### Audio cover art

```js
// cover art for an mp3/m4a (ID3 APIC / attached picture)
await client.sendFile(chat, './song.mp3', 'song.mp3', '', m, { APIC: './cover.jpg' })
```

## Polls

```js
await client.sendPoll(chat, 'Do you like it?', { options: ['Yes', 'No'] })
await client.sendPoll(chat, 'Pick many', { options: ['A', 'B'], multiselect: true })

// image poll (option images are attached to the poll)
await client.sendPoll(chat, 'Choose one', {
   options: [
      { name: 'menu', image: 'https://example.com/menu.jpg' },
      { name: 'runtime', image: 'https://example.com/runtime.jpg' }
   ]
})

await client.pollResult(chat, { name: 'Demo', votes: [{ name: 'Yes', count: 10 }] })
```

## Contacts and forwarding

```js
await client.sendContact(chat, [{ name: 'Alice', number: '628123', about: 'Owner' }], m, {
   org: 'My Company',
   website: 'https://example.com',
   email: 'hi@example.com'
})

await client.copyNForward(chat, m) // forward
await client.copyNForward(chat, m, true) // re-upload media
```

## Interactive buttons

Zirconium converts raw buttons in the classic bot style to Baileys native flow
buttons:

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
```

Quick replies and call-to-action buttons cannot be mixed in one message because
WhatsApp does not render it. A message holds at most 10 quick replies or 3 CTAs;
Zirconium throws `INVALID_BUTTONS` before sending. Send CTAs separately:

```js
const ctas = [
   {
      name: 'cta_url',
      buttonParamsJson: JSON.stringify({ display_text: 'Website', url: 'https://example.com' })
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

`v2` requests `messageVersion: 2`. This is best effort, since WhatsApp currently
renders v1. With `multiple`, the buttons are also collected in a selectable list:

```js
await client.sendIAMessage(chat, buttons, m, {
   content: 'Hi!',
   multiple: { name: 'Menu', code: 'my-bot', list_title: 'Select', button_title: 'Tap here!' }
})
```

### Carousel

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

### Legacy reply buttons

Legacy reply buttons use `buttonsMessage`:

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

The `private` audience is attached to text and media posts. Forwarded messages
cannot carry it.

## Rich ("meta") messages

```js
await client.sendMetaMsg(
   chat,
   [
      {
         text: 'Hello *world*, with mentions @628123'
      },
      {
         code: { language: 'javascript', code: 'const answer = 42' }
      },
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
      {
         muted: 'Small muted note'
      },
      {
         suggestions: ['N', 'E', 'O', 'X']
      },
      {
         sources: [{ title: 'GitHub', url: 'https://github.com/neoxr/neoxr-bot' }]
      },
      {
         reels: [{ creator: 'Alice', thumbnail: 'https://img/1.jpg', url: 'https://video/1' }]
      },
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

WhatsApp's proto has native slots for text, code, table, inline image and content
carousels (reels). `muted`, `suggestions`, `sources`, `posts` and `products` are
rendered with the closest structures (text and inline images) and may look
different from other libraries.

## Notes

- Media conversions require FFmpeg in `PATH`; a missing binary raises `NO_FFMPEG`.
- Most helpers return the sent `WAMessage`, or `undefined` when WhatsApp returns
  none; `sendProgress` resolves to `void`.
