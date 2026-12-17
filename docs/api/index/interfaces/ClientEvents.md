[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [index](../README.md) / ClientEvents

# Interface: ClientEvents

Defined in: [src/core/client.ts:76](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/client.ts#L76)

## Properties

### caller

> **caller**: \[`ctx`: `WACallEvent`\]

Defined in: [src/core/client.ts:91](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/client.ts#L91)

***

### connect

> **connect**: \[\]

Defined in: [src/core/client.ts:77](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/client.ts#L77)

***

### error

> **error**: \[`error`: `Error`\]

Defined in: [src/core/client.ts:81](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/client.ts#L81)

***

### group.add

> **group.add**: \[`ctx`: [`GroupContext`](GroupContext.md)\]

Defined in: [src/core/client.ts:86](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/client.ts#L86)

***

### group.demote

> **group.demote**: \[`ctx`: [`GroupContext`](GroupContext.md)\]

Defined in: [src/core/client.ts:89](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/client.ts#L89)

***

### group.promote

> **group.promote**: \[`ctx`: [`GroupContext`](GroupContext.md)\]

Defined in: [src/core/client.ts:88](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/client.ts#L88)

***

### group.remove

> **group.remove**: \[`ctx`: [`GroupContext`](GroupContext.md)\]

Defined in: [src/core/client.ts:87](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/client.ts#L87)

***

### group.request

> **group.request**: \[`ctx`: [`GroupRequestContext`](GroupRequestContext.md)\]

Defined in: [src/core/client.ts:90](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/client.ts#L90)

***

### lid-mapping

> **lid-mapping**: \[`ctx`: `LIDMapping`\]

Defined in: [src/core/client.ts:94](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/client.ts#L94)

***

### message

> **message**: \[`ctx`: [`MessageContext`](MessageContext.md)\]

Defined in: [src/core/client.ts:83](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/client.ts#L83)

***

### message.delete

> **message.delete**: \[`ctx`: [`MessageDeleteContext`](MessageDeleteContext.md)\]

Defined in: [src/core/client.ts:84](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/client.ts#L84)

***

### message.receipt

> **message.receipt**: \[`ctx`: [`MessageReceiptContext`](MessageReceiptContext.md)\]

Defined in: [src/core/client.ts:85](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/client.ts#L85)

***

### pairing

> **pairing**: \[`code`: `string`\]

Defined in: [src/core/client.ts:78](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/client.ts#L78)

***

### poll

> **poll**: \[`ctx`: [`PollUpdateContext`](PollUpdateContext.md)\]

Defined in: [src/core/client.ts:92](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/client.ts#L92)

***

### presence.update

> **presence.update**: \[`ctx`: [`PresenceUpdateContext`](PresenceUpdateContext.md)\]

Defined in: [src/core/client.ts:93](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/client.ts#L93)

***

### qr

> **qr**: \[`qr`: `string`\]

Defined in: [src/core/client.ts:79](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/client.ts#L79)

***

### ready

> **ready**: \[\]

Defined in: [src/core/client.ts:80](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/client.ts#L80)

***

### stories

> **stories**: \[`ctx`: [`MessageContext`](MessageContext.md)\]

Defined in: [src/core/client.ts:82](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/client.ts#L82)
