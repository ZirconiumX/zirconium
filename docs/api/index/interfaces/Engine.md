[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [index](../README.md) / Engine

# Interface: Engine

Defined in: [src/core/engine.ts:7](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/engine.ts#L7)

Minimal surface a Baileys compatible engine must provide.

## Properties

### Browsers?

> `optional` **Browsers?**: `BrowsersMap`

Defined in: [src/core/engine.ts:14](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/engine.ts#L14)

***

### DisconnectReason

> **DisconnectReason**: *typeof* `DisconnectReason`

Defined in: [src/core/engine.ts:11](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/engine.ts#L11)

***

### fetchLatestBaileysVersion?

> `optional` **fetchLatestBaileysVersion?**: (`options?`) => `Promise`\<\{ `error?`: `undefined`; `isLatest`: `boolean`; `version`: `WAVersion`; \} \| \{ `error`: `unknown`; `isLatest`: `boolean`; `version`: `WAVersion`; \}\>

Defined in: [src/core/engine.ts:12](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/engine.ts#L12)

utility that fetches latest baileys version from the master branch.
Use to ensure your WA connection is always on the latest version

#### Parameters

##### options?

`RequestInit`

#### Returns

`Promise`\<\{ `error?`: `undefined`; `isLatest`: `boolean`; `version`: `WAVersion`; \} \| \{ `error`: `unknown`; `isLatest`: `boolean`; `version`: `WAVersion`; \}\>

***

### initAuthCreds

> **initAuthCreds**: () => `AuthenticationCreds`

Defined in: [src/core/engine.ts:9](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/engine.ts#L9)

#### Returns

`AuthenticationCreds`

***

### makeCacheableSignalKeyStore?

> `optional` **makeCacheableSignalKeyStore?**: (`store`, `logger?`, `_cache?`) => `SignalKeyStore`

Defined in: [src/core/engine.ts:13](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/engine.ts#L13)

Add a write-through cache to a Signal key store.

Writes update the cache after the backing store succeeds. Per-record locks
let cache operations on different records proceed concurrently. Enumeration
with `list` and `listIds` uses the backing store directly when supported.

#### Parameters

##### store

`SignalKeyStore`

the store to add caching to

##### logger?

`ILogger`

to log trace events

##### \_cache?

`CacheStore`

cache store to use

#### Returns

`SignalKeyStore`

***

### makeWASocket

> **makeWASocket**: (`config`) => `object` & `object`

Defined in: [src/core/engine.ts:8](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/engine.ts#L8)

#### Parameters

##### config

`UserFacingSocketConfig`

#### Returns

`object` & `object`

***

### proto

> **proto**: *typeof* `proto`

Defined in: [src/core/engine.ts:10](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/core/engine.ts#L10)
