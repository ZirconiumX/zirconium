[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [index](../README.md) / SerializeOptions

# Interface: SerializeOptions

Defined in: [src/message/serialize.ts:32](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/message/serialize.ts#L32)

## Properties

### bot?

> `optional` **bot?**: (`id`) => `boolean`

Defined in: [src/message/serialize.ts:34](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/message/serialize.ts#L34)

Returns true when a JID belongs to a bot account.

#### Parameters

##### id

`string`

#### Returns

`boolean`

***

### bypassDisappearing?

> `optional` **bypassDisappearing?**: `boolean`

Defined in: [src/message/serialize.ts:36](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/message/serialize.ts#L36)

Send non-disappearing messages even in disappearing chats.

***

### logger?

> `optional` **logger?**: `Logger`

Defined in: [src/message/serialize.ts:37](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/message/serialize.ts#L37)
