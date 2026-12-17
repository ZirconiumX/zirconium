[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [index](../README.md) / IAMessageOptions

# Interface: IAMessageOptions

Defined in: [src/messaging/interactive/buttons.ts:38](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/interactive/buttons.ts#L38)

## Properties

### content?

> `optional` **content?**: `string`

Defined in: [src/messaging/interactive/buttons.ts:40](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/interactive/buttons.ts#L40)

***

### footer?

> `optional` **footer?**: `string`

Defined in: [src/messaging/interactive/buttons.ts:41](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/interactive/buttons.ts#L41)

***

### header?

> `optional` **header?**: `string`

Defined in: [src/messaging/interactive/buttons.ts:39](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/interactive/buttons.ts#L39)

***

### media?

> `optional` **media?**: `string` \| `Buffer`\<`ArrayBufferLike`\>

Defined in: [src/messaging/interactive/buttons.ts:43](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/interactive/buttons.ts#L43)

Header media (image or video).

***

### multiple?

> `optional` **multiple?**: `object`

Defined in: [src/messaging/interactive/buttons.ts:51](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/interactive/buttons.ts#L51)

Turn the buttons into a selectable list under one button.

#### button\_title?

> `optional` **button\_title?**: `string`

#### code?

> `optional` **code?**: `string`

#### list\_title?

> `optional` **list\_title?**: `string`

#### name?

> `optional` **name?**: `string`

***

### v2?

> `optional` **v2?**: `boolean`

Defined in: [src/messaging/interactive/buttons.ts:49](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/interactive/buttons.ts#L49)

Request the version 2 (product style) rendering, which shows the media header when media is
provided. Best effort: WhatsApp currently renders version 1 only, so this may have no visible
effect.
