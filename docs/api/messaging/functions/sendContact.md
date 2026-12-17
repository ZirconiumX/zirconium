[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [messaging](../README.md) / sendContact

# Function: sendContact()

> **sendContact**(`sock`, `chat`, `contacts`, `m?`, `org?`): `Promise`\<`WAMessage` \| `undefined`\>

Defined in: [src/messaging/contact.ts:34](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/contact.ts#L34)

Send one or more contact cards.

## Parameters

### sock

`object` & `object`

### chat

`string`

### contacts

[`ContactInfo`](../interfaces/ContactInfo.md)[]

### m?

[`QuotedLike`](../type-aliases/QuotedLike.md)

### org?

[`OrgInfo`](../interfaces/OrgInfo.md)

## Returns

`Promise`\<`WAMessage` \| `undefined`\>
