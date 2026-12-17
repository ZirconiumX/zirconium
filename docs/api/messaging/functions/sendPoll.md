[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [messaging](../README.md) / sendPoll

# Function: sendPoll()

> **sendPoll**(`sock`, `chat`, `name`, `__namedParameters`, `m?`): `Promise`\<`WAMessage` \| `undefined`\>

Defined in: [src/messaging/poll.ts:22](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/poll.ts#L22)

Send a poll. When options carry images, an image poll is sent and each
option image is attached to the poll.

## Parameters

### sock

`object` & `object`

### chat

`string`

### name

`string`

### \_\_namedParameters

[`PollOptions`](../interfaces/PollOptions.md)

### m?

[`QuotedLike`](../type-aliases/QuotedLike.md)

## Returns

`Promise`\<`WAMessage` \| `undefined`\>
