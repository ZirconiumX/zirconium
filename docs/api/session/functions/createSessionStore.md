[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [session](../README.md) / createSessionStore

# Function: createSessionStore()

> **createSessionStore**(`type`, `options`): `Promise`\<[`SessionStore`](../../index/interfaces/SessionStore.md)\>

Defined in: [src/session/registry.ts:23](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/session/registry.ts#L23)

Build a session backend, rejecting types without a registered factory.

## Parameters

### type

[`SessionType`](../../index/type-aliases/SessionType.md)

### options

[`SessionFactoryOptions`](../interfaces/SessionFactoryOptions.md)

## Returns

`Promise`\<[`SessionStore`](../../index/interfaces/SessionStore.md)\>
