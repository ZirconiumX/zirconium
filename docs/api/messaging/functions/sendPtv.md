[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [messaging](../README.md) / sendPtv

# Function: sendPtv()

> **sendPtv**(`sock`, `chat`, `source`, `m?`): `Promise`\<`WAMessage` \| `undefined`\>

Defined in: [src/messaging/media/upload.ts:310](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/media/upload.ts#L310)

Send a video note (PTV). WhatsApp limits these to 10 seconds.

## Parameters

### sock

`object` & `object`

### chat

`string`

### source

`string` \| `Buffer`\<`ArrayBufferLike`\>

### m?

[`QuotedLike`](../type-aliases/QuotedLike.md)

## Returns

`Promise`\<`WAMessage` \| `undefined`\>
