[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [messaging](../README.md) / sendMetaMsg

# Function: sendMetaMsg()

> **sendMetaMsg**(`sock`, `chat`, `sections`, `m?`, `options?`): `Promise`\<`WAMessage`\>

Defined in: [src/messaging/meta.ts:163](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/meta.ts#L163)

Send a rich ("meta") message built from sections: text, code, table, muted
text, suggestions, sources, reels, posts and products.

## Parameters

### sock

`object` & `object`

### chat

`string`

### sections

[`MetaSection`](../type-aliases/MetaSection.md)[]

### m?

[`QuotedLike`](../type-aliases/QuotedLike.md)

### options?

[`MetaOptions`](../interfaces/MetaOptions.md) = `{}`

## Returns

`Promise`\<`WAMessage`\>
