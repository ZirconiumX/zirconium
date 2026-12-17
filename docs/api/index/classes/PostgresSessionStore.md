[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [index](../README.md) / PostgresSessionStore

# Class: PostgresSessionStore

Defined in: [src/session/postgres.ts:18](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/postgres.ts#L18)

PostgreSQL session store.

## Implements

- [`SessionStore`](../interfaces/SessionStore.md)

## Methods

### clear()

> **clear**(): `Promise`\<`void`\>

Defined in: [src/session/postgres.ts:69](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/postgres.ts#L69)

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`SessionStore`](../interfaces/SessionStore.md).[`clear`](../interfaces/SessionStore.md#clear)

***

### close()

> **close**(): `Promise`\<`void`\>

Defined in: [src/session/postgres.ts:76](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/postgres.ts#L76)

#### Returns

`Promise`\<`void`\>

***

### delete()

> **delete**(`key`): `Promise`\<`void`\>

Defined in: [src/session/postgres.ts:52](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/postgres.ts#L52)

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

Defined in: [src/session/postgres.ts:58](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/postgres.ts#L58)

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

Defined in: [src/session/postgres.ts:36](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/postgres.ts#L36)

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

Defined in: [src/session/postgres.ts:45](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/postgres.ts#L45)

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

> `static` **create**(`config`, `session`): `Promise`\<`PostgresSessionStore`\>

Defined in: [src/session/postgres.ts:24](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/postgres.ts#L24)

#### Parameters

##### config

`string`

##### session

`string`

#### Returns

`Promise`\<`PostgresSessionStore`\>
