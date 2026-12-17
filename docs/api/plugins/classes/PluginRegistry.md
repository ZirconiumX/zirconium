[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [plugins](../README.md) / PluginRegistry

# Class: PluginRegistry

Defined in: [src/plugins/registry.ts:12](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/registry.ts#L12)

In-memory index of loaded plugins.

## Constructors

### Constructor

> **new PluginRegistry**(): `PluginRegistry`

#### Returns

`PluginRegistry`

## Properties

### categories

> `readonly` **categories**: `Map`\<`string`, [`Plugin`](../interfaces/Plugin.md)[]\>

Defined in: [src/plugins/registry.ts:14](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/registry.ts#L14)

***

### commands

> `readonly` **commands**: `Map`\<`string`, [`Plugin`](../interfaces/Plugin.md)\>

Defined in: [src/plugins/registry.ts:13](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/registry.ts#L13)

***

### list

> `readonly` **list**: [`Plugin`](../interfaces/Plugin.md)[] = `[]`

Defined in: [src/plugins/registry.ts:15](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/registry.ts#L15)

***

### nonCommand

> `readonly` **nonCommand**: [`Plugin`](../interfaces/Plugin.md)[] = `[]`

Defined in: [src/plugins/registry.ts:16](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/registry.ts#L16)

## Accessors

### commandNames

#### Get Signature

> **get** **commandNames**(): `string`[]

Defined in: [src/plugins/registry.ts:40](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/registry.ts#L40)

##### Returns

`string`[]

***

### size

#### Get Signature

> **get** **size**(): `number`

Defined in: [src/plugins/registry.ts:44](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/registry.ts#L44)

##### Returns

`number`

## Methods

### add()

> **add**(`plugin`): `void`

Defined in: [src/plugins/registry.ts:18](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/registry.ts#L18)

#### Parameters

##### plugin

[`Plugin`](../interfaces/Plugin.md)

#### Returns

`void`

***

### clear()

> **clear**(): `void`

Defined in: [src/plugins/registry.ts:48](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/registry.ts#L48)

#### Returns

`void`

***

### get()

> **get**(`command`): [`Plugin`](../interfaces/Plugin.md) \| `undefined`

Defined in: [src/plugins/registry.ts:32](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/registry.ts#L32)

#### Parameters

##### command

`string`

#### Returns

[`Plugin`](../interfaces/Plugin.md) \| `undefined`

***

### has()

> **has**(`command`): `boolean`

Defined in: [src/plugins/registry.ts:36](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/registry.ts#L36)

#### Parameters

##### command

`string`

#### Returns

`boolean`
