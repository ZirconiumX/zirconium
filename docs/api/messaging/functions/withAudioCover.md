[**@zirconiumx/zirconium**](../../README.md)

***

[@zirconiumx/zirconium](../../README.md) / [messaging](../README.md) / withAudioCover

# Function: withAudioCover()

> **withAudioCover**(`audio`, `cover`, `mimetype?`): `Promise`\<`Buffer`\<`ArrayBufferLike`\>\>

Defined in: [src/messaging/media/ffmpeg.ts:174](https://github.com/ZirconiumX/zirconium/blob/c362ab863f44219e41cf6cae692867a14d995874/src/messaging/media/ffmpeg.ts#L174)

Attach cover art to an audio file (ID3 APIC for mp3, attached picture for
m4a/mp4). FFmpeg needs two inputs, so the buffers go through temp files.
Not supported for OGG/Opus voice notes.

## Parameters

### audio

`Buffer`

### cover

`Buffer`

### mimetype?

`string` = `'audio/mpeg'`

## Returns

`Promise`\<`Buffer`\<`ArrayBufferLike`\>\>
