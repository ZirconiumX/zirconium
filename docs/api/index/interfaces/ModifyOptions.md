[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [index](../README.md) / ModifyOptions

# Interface: ModifyOptions

Defined in: [src/messaging/text.ts:104](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/text.ts#L104)

## Extends

- [`TextOptions`](TextOptions.md)

## Properties

### ads?

> `optional` **ads?**: `boolean`

Defined in: [src/messaging/text.ts:116](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/text.ts#L116)

Render an external ad reply card instead of a link preview.
`true` shows the ad attribution, `false` hides it.

***

### description?

> `optional` **description?**: `string`

Defined in: [src/messaging/text.ts:106](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/text.ts#L106)

***

### ephemeralExpiration?

> `optional` **ephemeralExpiration?**: `number`

Defined in: [src/messaging/text.ts:20](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/text.ts#L20)

#### Inherited from

[`TextOptions`](TextOptions.md).[`ephemeralExpiration`](TextOptions.md#ephemeralexpiration)

***

### icon?

> `optional` **icon?**: `string`

Defined in: [src/messaging/text.ts:122](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/text.ts#L122)

Not supported: WhatsApp has no documented field for it.

***

### largeThumb?

> `optional` **largeThumb?**: `boolean`

Defined in: [src/messaging/text.ts:111](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/text.ts#L111)

Upload the thumbnail as high quality media instead of a small inline preview.

***

### mentions?

> `optional` **mentions?**: `string`[]

Defined in: [src/messaging/text.ts:19](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/text.ts#L19)

#### Inherited from

[`TextOptions`](TextOptions.md).[`mentions`](TextOptions.md#mentions)

***

### ratio?

> `optional` **ratio?**: `"landscape"` \| `"portrait"` \| `"square"`

Defined in: [src/messaging/text.ts:120](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/text.ts#L120)

Not supported: WhatsApp has no documented field for it.

***

### thumbnail?

> `optional` **thumbnail?**: `string` \| `Buffer`\<`ArrayBufferLike`\>

Defined in: [src/messaging/text.ts:108](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/text.ts#L108)

Thumbnail as a path, URL or Buffer. Converted to JPEG when needed.

***

### title?

> `optional` **title?**: `string`

Defined in: [src/messaging/text.ts:105](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/text.ts#L105)

***

### type?

> `optional` **type?**: `"preview-link"`

Defined in: [src/messaging/text.ts:118](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/text.ts#L118)

Force the link preview rendering even when `ads` is set.

***

### url?

> `optional` **url?**: `string`

Defined in: [src/messaging/text.ts:109](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/text.ts#L109)
