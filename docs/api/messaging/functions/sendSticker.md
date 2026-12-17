[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [messaging](../README.md) / sendSticker

# Function: sendSticker()

> **sendSticker**(`sock`, `chat`, `source`, `m?`, `options?`): `Promise`\<`WAMessage` \| `undefined`\>

Defined in: [src/messaging/sticker.ts:28](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/sticker.ts#L28)

Send an image, gif or video as a WhatsApp sticker.

## Parameters

### sock

`object` & `object`

### chat

`string`

### source

`string` \| `Buffer`\<`ArrayBufferLike`\>

### m?

[`QuotedLike`](../type-aliases/QuotedLike.md)

### options?

[`SendStickerOptions`](../interfaces/SendStickerOptions.md) = `{}`

## Returns

`Promise`\<`WAMessage` \| `undefined`\>
