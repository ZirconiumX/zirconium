[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [index](../README.md) / LocalSessionStore

# Class: LocalSessionStore

Defined in: [src/session/local.ts:35](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/local.ts#L35)

File-per-key session store, compatible with Baileys' multi-file layout.

## Implements

- [`SessionStore`](../interfaces/SessionStore.md)

## Constructors

### Constructor

> **new LocalSessionStore**(`directory`): `LocalSessionStore`

Defined in: [src/session/local.ts:38](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/local.ts#L38)

#### Parameters

##### directory

`string`

#### Returns

`LocalSessionStore`

## Properties

### directory

> `readonly` **directory**: `string`

Defined in: [src/session/local.ts:36](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/local.ts#L36)

## Methods

### clear()

> **clear**(): `Promise`\<`void`\>

Defined in: [src/session/local.ts:99](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/local.ts#L99)

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`SessionStore`](../interfaces/SessionStore.md).[`clear`](../interfaces/SessionStore.md#clear)

***

### delete()

> **delete**(`key`): `Promise`\<`void`\>

Defined in: [src/session/local.ts:67](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/local.ts#L67)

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

Defined in: [src/session/local.ts:84](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/local.ts#L84)

Yield the ids stored for a Signal key type by listing the session folder.

Ids containing characters rewritten by fixFileName (for example
`/`) are returned in their file-safe form.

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

Defined in: [src/session/local.ts:46](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/local.ts#L46)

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

Defined in: [src/session/local.ts:56](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/local.ts#L56)

#### Parameters

##### key

`string`

##### value

`unknown`

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`SessionStore`](../interfaces/SessionStore.md).[`write`](../interfaces/SessionStore.md#write)
