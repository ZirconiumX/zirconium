[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [index](../README.md) / SessionStore

# Interface: SessionStore

Defined in: [src/session/types.ts:6](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/types.ts#L6)

Key-value storage contract used by session adapters.

## Methods

### clear()

> **clear**(): `Promise`\<`void`\>

Defined in: [src/session/types.ts:10](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/types.ts#L10)

#### Returns

`Promise`\<`void`\>

***

### delete()

> **delete**(`key`): `Promise`\<`void`\>

Defined in: [src/session/types.ts:9](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/types.ts#L9)

#### Parameters

##### key

`string`

#### Returns

`Promise`\<`void`\>

***

### listIds()?

> `optional` **listIds**(`type`): `AsyncIterable`\<`string`\>

Defined in: [src/session/types.ts:18](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/types.ts#L18)

Yield the ids stored for a Signal key type.

Keys are stored as `${session}:${type}-${id}`, so each yielded id is the
part after that prefix. Optional because not every backend can enumerate
keys efficiently.

#### Parameters

##### type

`string`

#### Returns

`AsyncIterable`\<`string`\>

***

### read()

> **read**(`key`): `Promise`\<`unknown`\>

Defined in: [src/session/types.ts:7](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/types.ts#L7)

#### Parameters

##### key

`string`

#### Returns

`Promise`\<`unknown`\>

***

### write()

> **write**(`key`, `value`): `Promise`\<`void`\>

Defined in: [src/session/types.ts:8](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/types.ts#L8)

#### Parameters

##### key

`string`

##### value

`unknown`

#### Returns

`Promise`\<`void`\>
