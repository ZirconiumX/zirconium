[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [index](../README.md) / serializeMessage

# Function: serializeMessage()

> **serializeMessage**(`sock`, `message`, `options?`, `depth?`): [`MessageContext`](../interfaces/MessageContext.md) \| `null`

Defined in: [src/message/serialize.ts:44](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/message/serialize.ts#L44)

Normalize a raw Baileys message into a MessageContext.
Returns null for empty or purely system messages.

## Parameters

### sock

`object` & `object`

### message

`WAMessage`

### options?

[`SerializeOptions`](../interfaces/SerializeOptions.md) = `{}`

### depth?

`number` = `0`

## Returns

[`MessageContext`](../interfaces/MessageContext.md) \| `null`
