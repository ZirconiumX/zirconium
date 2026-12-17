[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [plugins](../README.md) / pluginUrl

# Function: pluginUrl()

> **pluginUrl**(`file`, `debug?`): `string`

Defined in: [src/plugins/loader.ts:15](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/plugins/loader.ts#L15)

ESM module URL for a plugin file. In debug mode a timestamp is appended so
an edited plugin is imported again instead of served from the module cache.

## Parameters

### file

`string`

### debug?

`boolean` = `false`

## Returns

`string`
