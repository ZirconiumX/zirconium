[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [index](../README.md) / RedisSessionStore

# Class: RedisSessionStore

Defined in: [src/session/redis.ts:17](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/redis.ts#L17)

Redis session store (JSON values, one key per entry).

## Implements

- [`SessionStore`](../interfaces/SessionStore.md)

## Methods

### clear()

> **clear**(): `Promise`\<`void`\>

Defined in: [src/session/redis.ts:58](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/redis.ts#L58)

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`SessionStore`](../interfaces/SessionStore.md).[`clear`](../interfaces/SessionStore.md#clear)

***

### delete()

> **delete**(`key`): `Promise`\<`void`\>

Defined in: [src/session/redis.ts:38](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/redis.ts#L38)

#### Parameters

##### key

`string`

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`SessionStore`](../interfaces/SessionStore.md).[`delete`](../interfaces/SessionStore.md#delete)

***

### disconnect()

> **disconnect**(): `Promise`\<`void`\>

Defined in: [src/session/redis.ts:73](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/redis.ts#L73)

#### Returns

`Promise`\<`void`\>

***

### listIds()

> **listIds**(`type`): `AsyncIterable`\<`string`\>

Defined in: [src/session/redis.ts:42](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/redis.ts#L42)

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

Defined in: [src/session/redis.ts:29](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/redis.ts#L29)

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

Defined in: [src/session/redis.ts:34](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/redis.ts#L34)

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

> `static` **create**(`config`, `session`): `Promise`\<`RedisSessionStore`\>

Defined in: [src/session/redis.ts:23](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/redis.ts#L23)

#### Parameters

##### config

`string`

##### session

`string`

#### Returns

`Promise`\<`RedisSessionStore`\>
