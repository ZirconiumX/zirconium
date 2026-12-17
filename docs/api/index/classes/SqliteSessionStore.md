[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [index](../README.md) / SqliteSessionStore

# Class: SqliteSessionStore

Defined in: [src/session/sqlite.ts:21](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/sqlite.ts#L21)

SQLite session store backed by the built-in node:sqlite module (Node >= 22.5).

## Implements

- [`SessionStore`](../interfaces/SessionStore.md)

## Methods

### clear()

> **clear**(): `Promise`\<`void`\>

Defined in: [src/session/sqlite.ts:79](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/sqlite.ts#L79)

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`SessionStore`](../interfaces/SessionStore.md).[`clear`](../interfaces/SessionStore.md#clear)

***

### close()

> **close**(): `void`

Defined in: [src/session/sqlite.ts:85](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/sqlite.ts#L85)

#### Returns

`void`

***

### delete()

> **delete**(`key`): `Promise`\<`void`\>

Defined in: [src/session/sqlite.ts:63](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/sqlite.ts#L63)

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

Defined in: [src/session/sqlite.ts:69](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/sqlite.ts#L69)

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

Defined in: [src/session/sqlite.ts:48](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/sqlite.ts#L48)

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

Defined in: [src/session/sqlite.ts:55](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/sqlite.ts#L55)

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

> `static` **create**(`config`, `session`): `Promise`\<`SqliteSessionStore`\>

Defined in: [src/session/sqlite.ts:27](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/sqlite.ts#L27)

#### Parameters

##### config

`string`

##### session

`string`

#### Returns

`Promise`\<`SqliteSessionStore`\>
