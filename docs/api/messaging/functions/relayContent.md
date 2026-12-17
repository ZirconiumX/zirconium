[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [messaging](../README.md) / relayContent

# Function: relayContent()

> **relayContent**(`sock`, `chat`, `content`, `m?`, `options?`): `Promise`\<`WAMessage`\>

Defined in: [src/messaging/relay.ts:16](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/relay.ts#L16)

Build a message from raw proto content and relay it through the socket.
Useful for message types that sendMessage does not support directly.

## Parameters

### sock

`object` & `object`

### chat

`string`

### content

`IMessage`

### m?

[`QuotedLike`](../type-aliases/QuotedLike.md)

### options?

[`RelayContentOptions`](../interfaces/RelayContentOptions.md) = `{}`

## Returns

`Promise`\<`WAMessage`\>
