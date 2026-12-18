# Compatibility matrix

What has actually been checked for each feature, per WhatsApp client. This is a record of evidence,
not a promise: a feature that is not listed as `verified` may still work.

Applies to Zirconium 0.8.x / 0.9.x. Rendering is controlled by WhatsApp's clients and servers, not
by Zirconium, so this table can go stale without a Zirconium release.

## Legend

| Status         | Meaning                                                                                                                   |
| -------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `verified`     | The send path was exercised against a real WhatsApp account. This does **not** mean rendering was checked on that device. |
| `unverified`   | Implemented and covered by unit tests, but there is no recorded real-account or device result.                            |
| `experimental` | Best effort, implemented against the WhatsApp proto. It may not render, or may render differently, on some clients.       |
| `unsupported`  | Not supported: there is no documented wire representation, or the client does not render it.                              |

The Web / Android / iOS columns describe rendering knowledge. We did not verify rendering on
individual devices: live tests sent messages to a real account but did not check each client. All
three columns are therefore identical, and none of them is marked `verified`.

## Matrix

| Feature                         | Send           | WhatsApp Web   | Android        | iOS            | Notes                                                                                                                    |
| ------------------------------- | -------------- | -------------- | -------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Text                            | `verified`     | `unverified`   | `unverified`   | `unverified`   | `reply` with mentions; custom link previews via `sendMessageModify`.                                                     |
| Media (image / video)           | `unverified`   | `unverified`   | `unverified`   | `unverified`   | Auto-detected; captions, view once and custom thumbnails.                                                                |
| Document                        | `unverified`   | `unverified`   | `unverified`   | `unverified`   | Forced with `{ document: true }`; captions supported.                                                                    |
| Voice note                      | `unverified`   | `unverified`   | `unverified`   | `unverified`   | Converted to OGG/Opus with FFmpeg (`ptt`).                                                                               |
| Sticker                         | `verified`     | `unverified`   | `unverified`   | `unverified`   | Static and animated; non-WebP inputs need FFmpeg. Sent and rendered on 2026-12-18 after the VP8X metadata fix.           |
| Sticker sound                   | `unverified`   | `unverified`   | `unverified`   | `unverified`   | OGG track, max 1 MB / 30 s.                                                                                              |
| Sticker meta / premium          | `experimental` | `experimental` | `experimental` | `experimental` | Proto flags only; still needs real-device validation.                                                                    |
| Album                           | `unverified`   | `unverified`   | `unverified`   | `unverified`   | Parent message plus `MEDIA_ALBUM` associations.                                                                          |
| PTV (video note)                | `unverified`   | `unverified`   | `unverified`   | `unverified`   | Max 10 seconds.                                                                                                          |
| APIC (audio cover)              | `unverified`   | `unverified`   | `unverified`   | `unverified`   | ID3 APIC for mp3; attached picture for m4a/mp4.                                                                          |
| Poll (text)                     | `unverified`   | `unverified`   | `unverified`   | `unverified`   | Single or multiple choice.                                                                                               |
| Poll (image options)            | `experimental` | `experimental` | `experimental` | `experimental` | Option images; still needs real-device validation.                                                                       |
| Contacts                        | `unverified`   | `unverified`   | `unverified`   | `unverified`   | vCard(s), optional organization info.                                                                                    |
| Forward                         | `unverified`   | `unverified`   | `unverified`   | `unverified`   | `copyNForward`, with optional media re-upload.                                                                           |
| Buttons                         | `unverified`   | `unverified`   | `unverified`   | `unverified`   | Native flow; at most 10 quick replies or 3 CTAs.                                                                         |
| List                            | `unverified`   | `unverified`   | `unverified`   | `unverified`   | Selectable list via `multiple`.                                                                                          |
| Carousel                        | `unverified`   | `unverified`   | `unverified`   | `unverified`   | Cards require a media header.                                                                                            |
| Quick reply / CTA               | `unverified`   | `unverified`   | `unverified`   | `unverified`   | Cannot be mixed in one message.                                                                                          |
| Interactive message v2          | `experimental` | `experimental` | `experimental` | `experimental` | `messageVersion: 2`; clients currently render v1.                                                                        |
| Group status (text)             | `experimental` | `experimental` | `experimental` | `experimental` | Colors and font; group status colors still need device validation.                                                       |
| Group status (media)            | `unverified`   | `unverified`   | `unverified`   | `unverified`   | Image or video status post.                                                                                              |
| Group status (private audience) | `experimental` | `experimental` | `experimental` | `experimental` | Close friends audience; forwarded messages cannot carry it.                                                              |
| Rich ("meta") messages          | `verified`     | `unverified`   | `unverified`   | `unverified`   | Sections without a native proto slot fall back to text and inline images. Rendered on the tester's client on 2026-12-18. |
| Ads (external ad reply)         | `experimental` | `experimental` | `experimental` | `experimental` | `sendMessageModify` with `ads`.                                                                                          |
| AI label                        | `experimental` | `experimental` | `experimental` | `experimental` | `sendFromAI`; WhatsApp may only show the label for Business accounts.                                                    |
| Pairing / QR                    | `verified`     | `unverified`   | `unverified`   | `unverified`   | Pairing was validated against a real account (see `ROADMAP.md`).                                                         |

## Not supported

These options are typed but have no documented wire representation, so they throw `NOT_SUPPORTED`
instead of being silently ignored.

| Feature                       | Status        | Notes                                                     |
| ----------------------------- | ------------- | --------------------------------------------------------- |
| Sticker `lock`                | `unsupported` | No documented wire representation.                        |
| Link preview `ratio` / `icon` | `unsupported` | Reserved options; use `thumbnail` / `largeThumb` instead. |

## Notes

- **Rendering is not ours.** The same payload may look different on Web, Android, iOS and desktop,
  and WhatsApp can change what it renders at any time. Treat rows as a snapshot, not a guarantee.
- **No device verification is claimed.** Live tests sent messages to a real account (pairing,
  connection lifecycle and 18 message types, recorded in `ROADMAP.md`) but did not verify rendering
  on each device. The roadmap's M4 milestone is the real-device validation pass that will upgrade
  rows from `unverified` to `verified`.
- **Why the platform columns match.** Sending is client-independent: the bot sends one payload and
  every client receives it. Differences come from client rendering, which has not been measured.
- **Unsupported options.** Sticker `lock` and link-preview `ratio` / `icon` throw `NOT_SUPPORTED`
  because they have no documented wire representation. `photo_live` is documented as best effort.
- **Requirements.** Media conversions need FFmpeg in `PATH`; some features may need a Business
  account or a recent WhatsApp client.
- **Helping.** If you test a feature on a device, open an issue with the result, the client version
  and what you saw. The matrix will be updated from those reports.

## Recorded live tests

| Date       | Environment                          | Result                                                                                                                                                                       |
| ---------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-17 | Node 24, Baileys 7.2.3, real account | Pairing and connection lifecycle; 14 text/interactive message types; image and document files; carousel. Every send call was acknowledged by the server.                     |
| 2026-12-18 | same                                 | Rich ("meta") message rendered after switching to the `botForwardedMessage` wrapper; sticker rendered after fixing the WebP `VP8X` metadata chunk (verified with `webpmux`). |
