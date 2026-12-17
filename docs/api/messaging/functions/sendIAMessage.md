[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [messaging](../README.md) / sendIAMessage

# Function: sendIAMessage()

> **sendIAMessage**(`sock`, `chat`, `buttons`, `m?`, `options?`): `Promise`\<`WAMessage` \| `undefined`\>

Defined in: [src/messaging/interactive/buttons.ts:62](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/interactive/buttons.ts#L62)

Send an interactive message with native flow buttons.

## Parameters

### sock

`object` & `object`

### chat

`string`

### buttons

[`RawButton`](../../index/interfaces/RawButton.md)[]

### m?

[`QuotedLike`](../type-aliases/QuotedLike.md)

### options?

[`IAMessageOptions`](../../index/interfaces/IAMessageOptions.md) = `{}`

## Returns

`Promise`\<`WAMessage` \| `undefined`\>
