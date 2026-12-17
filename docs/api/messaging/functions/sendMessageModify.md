[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [messaging](../README.md) / sendMessageModify

# Function: sendMessageModify()

> **sendMessageModify**(`sock`, `chat`, `text`, `m?`, `options?`): `Promise`\<`WAMessage` \| `undefined`\>

Defined in: [src/messaging/text.ts:134](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/text.ts#L134)

Send a text message with a custom link preview (title + thumbnail).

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

[`ModifyOptions`](../../index/interfaces/ModifyOptions.md) = `{}`

## Returns

`Promise`\<`WAMessage` \| `undefined`\>
