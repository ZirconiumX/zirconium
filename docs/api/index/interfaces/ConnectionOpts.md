[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [index](../README.md) / ConnectionOpts

# Interface: ConnectionOpts

Defined in: [src/types/options.ts:17](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/options.ts#L17)

Options accepted by the Client constructor.

## Properties

### bot?

> `optional` **bot?**: (`id`) => `boolean`

Defined in: [src/types/options.ts:23](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/options.ts#L23)

Returns true when a JID belongs to a bot account.

#### Parameters

##### id

`string`

#### Returns

`boolean`

***

### bypass\_disappearing?

> `optional` **bypass\_disappearing?**: `boolean`

Defined in: [src/types/options.ts:20](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/options.ts#L20)

***

### create\_session?

> `optional` **create\_session?**: [`SessionOptions`](SessionOptions.md)

Defined in: [src/types/options.ts:28](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/options.ts#L28)

***

### custom\_id

> **custom\_id**: `string`

Defined in: [src/types/options.ts:25](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/options.ts#L25)

***

### debug

> **debug**: `boolean`

Defined in: [src/types/options.ts:36](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/options.ts#L36)

***

### engines

> **engines**: `unknown`[]

Defined in: [src/types/options.ts:31](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/options.ts#L31)

Baileys compatible engines; the first valid one is used.

***

### multiple?

> `optional` **multiple?**: `boolean`

Defined in: [src/types/options.ts:27](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/options.ts#L27)

***

### online?

> `optional` **online?**: `boolean`

Defined in: [src/types/options.ts:18](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/options.ts#L18)

***

### pairing?

> `optional` **pairing?**: [`PairingOptions`](PairingOptions.md)

Defined in: [src/types/options.ts:26](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/options.ts#L26)

***

### plugsdir?

> `optional` **plugsdir?**: `string`

Defined in: [src/types/options.ts:33](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/options.ts#L33)

Plugin directory. Defaults to "plugins".

***

### prefixes?

> `optional` **prefixes?**: `string`[]

Defined in: [src/types/options.ts:35](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/options.ts#L35)

Command prefixes. Defaults to Config.prefixes.

***

### presence?

> `optional` **presence?**: `boolean`

Defined in: [src/types/options.ts:19](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/options.ts#L19)

***

### server?

> `optional` **server?**: `boolean`

Defined in: [src/types/options.ts:21](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/options.ts#L21)

***

### setting?

> `optional` **setting?**: `Record`\<`string`, `unknown`\>

Defined in: [src/types/options.ts:29](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/options.ts#L29)

***

### stealth?

> `optional` **stealth?**: [`StealthDevice`](../type-aliases/StealthDevice.md)

Defined in: [src/types/options.ts:24](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/options.ts#L24)
