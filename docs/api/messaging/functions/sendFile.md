[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [messaging](../README.md) / sendFile

# Function: sendFile()

> **sendFile**(`sock`, `chat`, `source`, `filename`, `caption`, `m?`, `options?`): `Promise`\<`WAMessage` \| `undefined`\>

Defined in: [src/messaging/media/upload.ts:98](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/media/upload.ts#L98)

Send a file: detects image, video, audio or falls back to a document.
Source can be a path, URL or Buffer.

## Parameters

### sock

`object` & `object`

### chat

`string`

### source

`string` \| `Buffer`\<`ArrayBufferLike`\>

### filename

`string`

### caption

`string`

### m?

[`QuotedLike`](../type-aliases/QuotedLike.md)

### options?

[`SendFileOptions`](../interfaces/SendFileOptions.md) = `{}`

## Returns

`Promise`\<`WAMessage` \| `undefined`\>
