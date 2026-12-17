[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [messaging](../README.md) / SendFileOptions

# Interface: SendFileOptions

Defined in: [src/messaging/media/upload.ts:9](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/media/upload.ts#L9)

## Properties

### APIC?

> `optional` **APIC?**: `string` \| `Buffer`\<`ArrayBufferLike`\>

Defined in: [src/messaging/media/upload.ts:19](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/media/upload.ts#L19)

Cover art for audio files (mp3/m4a). Ignored for OGG/Opus voice notes.

***

### document?

> `optional` **document?**: `boolean`

Defined in: [src/messaging/media/upload.ts:11](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/media/upload.ts#L11)

Force the file to be sent as a document.

***

### gifPlayback?

> `optional` **gifPlayback?**: `boolean`

Defined in: [src/messaging/media/upload.ts:16](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/media/upload.ts#L16)

***

### mimetype?

> `optional` **mimetype?**: `string`

Defined in: [src/messaging/media/upload.ts:15](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/media/upload.ts#L15)

***

### photo\_live?

> `optional` **photo\_live?**: `boolean`

Defined in: [src/messaging/media/upload.ts:23](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/media/upload.ts#L23)

Best effort: send a video as a live photo (a still frame plus the motion video). Requires a video source.

***

### ptt?

> `optional` **ptt?**: `boolean`

Defined in: [src/messaging/media/upload.ts:13](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/media/upload.ts#L13)

Send audio as a voice note (converted to OGG/Opus).

***

### seconds?

> `optional` **seconds?**: `number`

Defined in: [src/messaging/media/upload.ts:14](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/media/upload.ts#L14)

***

### stream?

> `optional` **stream?**: `boolean`

Defined in: [src/messaging/media/upload.ts:28](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/media/upload.ts#L28)

Stream path and URL sources through Baileys instead of buffering them.
Buffer sources and conversions (ptt, APIC, photo_live, thumbnail) still buffer.

***

### thumbnail?

> `optional` **thumbnail?**: `string` \| `Buffer`\<`ArrayBufferLike`\>

Defined in: [src/messaging/media/upload.ts:21](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/media/upload.ts#L21)

Thumbnail for image, video and document sends (path, URL or Buffer). Converted to JPEG when needed.

***

### viewOnce?

> `optional` **viewOnce?**: `boolean`

Defined in: [src/messaging/media/upload.ts:17](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/media/upload.ts#L17)
