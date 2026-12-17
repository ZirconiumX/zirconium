[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [plugins](../README.md) / executePlugins

# Function: executePlugins()

> **executePlugins**(`m`, `options`): `Promise`\<`void`\>

Defined in: [src/plugins/executor.ts:121](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/executor.ts#L121)

Parse an incoming message and run the matching command plugin,
or the non-command plugins when nothing matches.

## Parameters

### m

[`MessageContext`](../../index/interfaces/MessageContext.md)

### options

[`ExecutorOptions`](../interfaces/ExecutorOptions.md)

## Returns

`Promise`\<`void`\>
