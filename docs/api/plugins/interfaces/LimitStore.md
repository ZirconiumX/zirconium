[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [plugins](../README.md) / LimitStore

# Interface: LimitStore

Defined in: [src/plugins/executor.ts:11](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/executor.ts#L11)

Simple limit backend the bot can provide (database, cache, ...).

## Methods

### get()

> **get**(`id`): `number` \| `Promise`\<`number`\>

Defined in: [src/plugins/executor.ts:12](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/executor.ts#L12)

#### Parameters

##### id

`string`

#### Returns

`number` \| `Promise`\<`number`\>

***

### set()

> **set**(`id`, `value`): `void` \| `Promise`\<`void`\>

Defined in: [src/plugins/executor.ts:13](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/executor.ts#L13)

#### Parameters

##### id

`string`

##### value

`number`

#### Returns

`void` \| `Promise`\<`void`\>
