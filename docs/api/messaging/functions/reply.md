[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [messaging](../README.md) / reply

# Function: reply()

> **reply**(`sock`, `chat`, `text`, `m?`, `options?`): `Promise`\<`WAMessage` \| `undefined`\>

Defined in: [src/messaging/text.ts:26](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/text.ts#L26)

Send a text message, optionally quoting another message.

## Parameters

### sock

`object` & `object`

### chat

`string`

### text

`string`

### m?

[`QuotedLike`](../type-aliases/QuotedLike.md)

### options?

[`TextOptions`](../../index/interfaces/TextOptions.md) = `{}`

## Returns

`Promise`\<`WAMessage` \| `undefined`\>
