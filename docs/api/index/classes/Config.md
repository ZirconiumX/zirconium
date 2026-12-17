[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [index](../README.md) / Config

# Class: Config

Defined in: [src/core/config.ts:13](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/config.ts#L13)

Global static configuration shared by the library and plugins.

## Constructors

### Constructor

> **new Config**(): `Config`

#### Returns

`Config`

## Properties

### error

> `static` **error**: `string` = `'An error occurred while processing the command.'`

Defined in: [src/core/config.ts:19](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/config.ts#L19)

***

### footer

> `static` **footer**: `string` = `'© Zirconium'`

Defined in: [src/core/config.ts:17](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/config.ts#L17)

***

### header

> `static` **header**: `string` = `'Zirconium'`

Defined in: [src/core/config.ts:16](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/config.ts#L16)

***

### owner

> `static` **owner**: `string` = `''`

Defined in: [src/core/config.ts:14](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/config.ts#L14)

***

### ownerName

> `static` **ownerName**: `string` = `''`

Defined in: [src/core/config.ts:15](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/config.ts#L15)

***

### prefixes

> `static` **prefixes**: `string`[]

Defined in: [src/core/config.ts:18](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/config.ts#L18)

## Methods

### setup()

> `static` **setup**(`options`): `void`

Defined in: [src/core/config.ts:24](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/config.ts#L24)

Override one or more configuration values.

#### Parameters

##### options

`Partial`\<`ConfigShape`\>

#### Returns

`void`
