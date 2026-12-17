[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [index](../README.md) / MongoSessionStore

# Class: MongoSessionStore

Defined in: [src/session/mongo.ts:32](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/mongo.ts#L32)

MongoDB session store (one document per key).

## Implements

- [`SessionStore`](../interfaces/SessionStore.md)

## Methods

### clear()

> **clear**(): `Promise`\<`void`\>

Defined in: [src/session/mongo.ts:73](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/mongo.ts#L73)

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`SessionStore`](../interfaces/SessionStore.md).[`clear`](../interfaces/SessionStore.md#clear)

***

### delete()

> **delete**(`key`): `Promise`\<`void`\>

Defined in: [src/session/mongo.ts:59](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/mongo.ts#L59)

#### Parameters

##### key

`string`

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`SessionStore`](../interfaces/SessionStore.md).[`delete`](../interfaces/SessionStore.md#delete)

***

### listIds()

> **listIds**(`type`): `AsyncIterable`\<`string`\>

Defined in: [src/session/mongo.ts:63](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/mongo.ts#L63)

Yield the ids stored for a Signal key type.

Keys are stored as `${session}:${type}-${id}`, so each yielded id is the
part after that prefix. Optional because not every backend can enumerate
keys efficiently.

#### Parameters

##### type

`string`

#### Returns

`AsyncIterable`\<`string`\>

#### Implementation of

[`SessionStore`](../interfaces/SessionStore.md).[`listIds`](../interfaces/SessionStore.md#listids)

***

### read()

> **read**(`key`): `Promise`\<`unknown`\>

Defined in: [src/session/mongo.ts:46](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/mongo.ts#L46)

#### Parameters

##### key

`string`

#### Returns

`Promise`\<`unknown`\>

#### Implementation of

[`SessionStore`](../interfaces/SessionStore.md).[`read`](../interfaces/SessionStore.md#read)

***

### write()

> **write**(`key`, `value`): `Promise`\<`void`\>

Defined in: [src/session/mongo.ts:51](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/mongo.ts#L51)

#### Parameters

##### key

`string`

##### value

`unknown`

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`SessionStore`](../interfaces/SessionStore.md).[`write`](../interfaces/SessionStore.md#write)

***

### create()

> `static` **create**(`config`, `session`): `Promise`\<`MongoSessionStore`\>

Defined in: [src/session/mongo.ts:38](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/mongo.ts#L38)

#### Parameters

##### config

`string`

##### session

`string`

#### Returns

`Promise`\<`MongoSessionStore`\>
