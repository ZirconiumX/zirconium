[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [messaging](../README.md) / groupStatus

# Function: groupStatus()

> **groupStatus**(`sock`, `chat`, `content`, `options?`): `Promise`\<`WAMessage` \| `undefined`\>

Defined in: [src/messaging/group.ts:55](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/group.ts#L55)

Post a group status (text with optional colors, media, or a forwarded message).
The `private` option adds a close friends audience to text and media posts.

## Parameters

### sock

`object` & `object`

### chat

`string`

### content

`WAMessage` \| [`GroupStatusContent`](../interfaces/GroupStatusContent.md)

### options?

[`GroupStatusOptions`](../interfaces/GroupStatusOptions.md) = `{}`

## Returns

`Promise`\<`WAMessage` \| `undefined`\>
