[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [messaging](../README.md) / sendAlbumMessage

# Function: sendAlbumMessage()

> **sendAlbumMessage**(`sock`, `chat`, `items`, `m?`): `Promise`\<`WAMessage` \| `undefined`\>

Defined in: [src/messaging/media/upload.ts:269](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/media/upload.ts#L269)

Send an album of images and/or videos. Each item's kind defaults to its detected
mime type (video for `video/*`, image otherwise) and can be overridden with `type`.

## Parameters

### sock

`object` & `object`

### chat

`string`

### items

[`AlbumItem`](../interfaces/AlbumItem.md)[]

### m?

[`QuotedLike`](../type-aliases/QuotedLike.md)

## Returns

`Promise`\<`WAMessage` \| `undefined`\>
