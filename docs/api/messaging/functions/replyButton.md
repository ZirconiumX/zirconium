[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [messaging](../README.md) / replyButton

# Function: replyButton()

> **replyButton**(`sock`, `chat`, `buttons`, `m?`, `options?`): `Promise`\<`WAMessage` \| `undefined`\>

Defined in: [src/messaging/interactive/legacy.ts:41](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/interactive/legacy.ts#L41)

Send legacy reply buttons (buttonsMessage), optionally with a media,
document or location header.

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

[`ReplyButtonOptions`](../../index/interfaces/ReplyButtonOptions.md) = `...`

## Returns

`Promise`\<`WAMessage` \| `undefined`\>
