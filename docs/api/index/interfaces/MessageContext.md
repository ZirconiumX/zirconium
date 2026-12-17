[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [index](../README.md) / MessageContext

# Interface: MessageContext

Defined in: [src/types/message.ts:14](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L14)

Normalized message context handed to plugins and events.

## Properties

### body

> **body**: `string`

Defined in: [src/types/message.ts:35](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L35)

Full text used for command parsing.

***

### broadcast

> **broadcast**: `boolean`

Defined in: [src/types/message.ts:23](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L23)

***

### chat

> **chat**: `string`

Defined in: [src/types/message.ts:18](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L18)

***

### fileLength?

> `optional` **fileLength?**: `number`

Defined in: [src/types/message.ts:43](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L43)

***

### fromMe

> **fromMe**: `boolean`

Defined in: [src/types/message.ts:20](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L20)

***

### id

> **id**: `string`

Defined in: [src/types/message.ts:17](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L17)

***

### isAnimatedSticker?

> `optional` **isAnimatedSticker?**: `boolean`

Defined in: [src/types/message.ts:47](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L47)

***

### isAudio?

> `optional` **isAudio?**: `boolean`

Defined in: [src/types/message.ts:44](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L44)

***

### isBot

> **isBot**: `boolean`

Defined in: [src/types/message.ts:22](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L22)

***

### isGroup

> **isGroup**: `boolean`

Defined in: [src/types/message.ts:21](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L21)

***

### isMedia?

> `optional` **isMedia?**: `boolean`

Defined in: [src/types/message.ts:40](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L40)

***

### isSticker?

> `optional` **isSticker?**: `boolean`

Defined in: [src/types/message.ts:46](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L46)

***

### key

> **key**: `WAMessageKey`

Defined in: [src/types/message.ts:16](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L16)

***

### media?

> `optional` **media?**: [`MediaKind`](../type-aliases/MediaKind.md)

Defined in: [src/types/message.ts:41](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L41)

***

### mentionedJid

> **mentionedJid**: `string`[]

Defined in: [src/types/message.ts:36](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L36)

***

### message

> **message**: `WAMessage`

Defined in: [src/types/message.ts:28](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L28)

***

### messageTimestamp

> **messageTimestamp**: `number`

Defined in: [src/types/message.ts:25](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L25)

***

### mimetype?

> `optional` **mimetype?**: `string`

Defined in: [src/types/message.ts:42](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L42)

***

### msg

> **msg**: `unknown`

Defined in: [src/types/message.ts:30](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L30)

Unwrapped message content.

***

### mtype

> **mtype**: `string`

Defined in: [src/types/message.ts:31](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L31)

***

### poll?

> `optional` **poll?**: `object`

Defined in: [src/types/message.ts:48](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L48)

#### multiselect

> **multiselect**: `boolean`

#### name

> **name**: `string`

#### options

> **options**: `string`[]

***

### ptt?

> `optional` **ptt?**: `boolean`

Defined in: [src/types/message.ts:45](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L45)

***

### pushName

> **pushName**: `string`

Defined in: [src/types/message.ts:24](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L24)

***

### quoted

> **quoted**: `MessageContext` \| `null`

Defined in: [src/types/message.ts:37](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L37)

***

### sender

> **sender**: `string`

Defined in: [src/types/message.ts:19](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L19)

***

### text

> **text**: `string`

Defined in: [src/types/message.ts:33](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L33)

Caption or conversation text.

## Methods

### download()

> **download**(): `Promise`\<`Buffer`\<`ArrayBufferLike`\>\>

Defined in: [src/types/message.ts:53](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L53)

#### Returns

`Promise`\<`Buffer`\<`ArrayBufferLike`\>\>

***

### react()

> **react**(`emoji`): `Promise`\<`void`\>

Defined in: [src/types/message.ts:52](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L52)

#### Parameters

##### emoji

`string`

#### Returns

`Promise`\<`void`\>

***

### reply()

> **reply**(`text`, `options?`): `Promise`\<`WAMessage` \| `undefined`\>

Defined in: [src/types/message.ts:51](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/types/message.ts#L51)

#### Parameters

##### text

`string`

##### options?

[`ReplyOptions`](ReplyOptions.md)

#### Returns

`Promise`\<`WAMessage` \| `undefined`\>
