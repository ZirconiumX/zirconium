[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [plugins](../README.md) / Plugin

# Interface: Plugin

Defined in: [src/plugins/types.ts:4](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/types.ts#L4)

## Properties

### after?

> `optional` **after?**: (`m`, `ctx`) => `unknown`

Defined in: [src/plugins/types.ts:10](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/types.ts#L10)

#### Parameters

##### m

[`MessageContext`](../../index/interfaces/MessageContext.md)

##### ctx

[`PluginContext`](PluginContext.md)

#### Returns

`unknown`

***

### async?

> `optional` **async?**: (`m`, `ctx`) => `unknown`

Defined in: [src/plugins/types.ts:8](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/types.ts#L8)

#### Parameters

##### m

[`MessageContext`](../../index/interfaces/MessageContext.md)

##### ctx

[`PluginContext`](PluginContext.md)

#### Returns

`unknown`

***

### before?

> `optional` **before?**: (`m`, `ctx`) => `unknown`

Defined in: [src/plugins/types.ts:9](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/types.ts#L9)

#### Parameters

##### m

[`MessageContext`](../../index/interfaces/MessageContext.md)

##### ctx

[`PluginContext`](PluginContext.md)

#### Returns

`unknown`

***

### bot?

> `optional` **bot?**: `boolean`

Defined in: [src/plugins/types.ts:19](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/types.ts#L19)

Only messages sent by the bot itself.

***

### category?

> `optional` **category?**: `string`

Defined in: [src/plugins/types.ts:7](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/types.ts#L7)

***

### cooldown?

> `optional` **cooldown?**: `number`

Defined in: [src/plugins/types.ts:23](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/types.ts#L23)

Cooldown in seconds per sender.

***

### description?

> `optional` **description?**: `string`

Defined in: [src/plugins/types.ts:26](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/types.ts#L26)

***

### error?

> `optional` **error?**: `boolean`

Defined in: [src/plugins/types.ts:12](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/types.ts#L12)

false keeps errors out of the chat (they are only logged).

***

### group?

> `optional` **group?**: `boolean`

Defined in: [src/plugins/types.ts:14](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/types.ts#L14)

Group chats only.

***

### hidden?

> `optional` **hidden?**: `boolean`

Defined in: [src/plugins/types.ts:25](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/types.ts#L25)

Hide from generated menus.

***

### limit?

> `optional` **limit?**: `number` \| `boolean`

Defined in: [src/plugins/types.ts:21](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/types.ts#L21)

true costs 1 limit, a number costs that amount.

***

### owner?

> `optional` **owner?**: `boolean`

Defined in: [src/plugins/types.ts:17](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/types.ts#L17)

***

### private?

> `optional` **private?**: `boolean`

Defined in: [src/plugins/types.ts:16](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/types.ts#L16)

Private chats only.

***

### usage?

> `optional` **usage?**: `string` \| `string`[]

Defined in: [src/plugins/types.ts:6](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/types.ts#L6)

Command aliases. A plugin without usage runs on every message.
