[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [messaging](../README.md) / copyNForward

# Function: copyNForward()

> **copyNForward**(`sock`, `chat`, `m`, `forceForward?`): `Promise`\<`WAMessage` \| `undefined`\>

Defined in: [src/messaging/forward.ts:9](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/forward.ts#L9)

Forward a message to another chat.
`force` re-uploads media instead of reusing the original file.

## Parameters

### sock

`object` & `object`

### chat

`string`

### m

[`QuotedLike`](../type-aliases/QuotedLike.md)

### forceForward?

`boolean` = `false`

## Returns

`Promise`\<`WAMessage` \| `undefined`\>
