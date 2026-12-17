[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [messaging](../README.md) / sendMessageModifyV2

# Function: sendMessageModifyV2()

> **sendMessageModifyV2**(`sock`, `chat`, `text`, `quoted`, `options?`): `Promise`\<`WAMessage` \| `undefined`\>

Defined in: [src/messaging/text.ts:205](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/text.ts#L205)

Same as sendMessageModify, but quoting a fake message.
`quoted` can be a real message or a string used as the fake quote text.

## Parameters

### sock

`object` & `object`

### chat

`string`

### text

`string`

### quoted

`string` \| [`QuotedLike`](../type-aliases/QuotedLike.md)

### options?

[`ModifyOptions`](../../index/interfaces/ModifyOptions.md) = `{}`

## Returns

`Promise`\<`WAMessage` \| `undefined`\>
