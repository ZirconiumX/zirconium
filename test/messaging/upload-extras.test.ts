import { describe, expect, it, vi } from 'vitest'
import type { WAMessage, WASocket } from 'baileys'
import { hasFfmpeg, runFfmpeg, sendFile } from '../../src/messaging/media/index.js'

const CHAT = '628123@s.whatsapp.net'

// A valid 1x1 transparent PNG.
const PNG = Buffer.from(
   'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
   'base64'
)

// A JPEG header, enough for mime detection without invoking ffmpeg.
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01])

function fakeSocket() {
   const calls: { jid: string, content: any, options: any }[] = []
   const sent: WAMessage[] = []
   const sock = {
      sendMessage: vi.fn(async (jid: string, content: any, options: any) => {
         calls.push({ jid, content, options })
         const message = {
            key: { remoteJid: jid, id: `SENT-${calls.length}`, fromMe: true }
         } as WAMessage
         sent.push(message)
         return message
      })
   }
   return { sock: sock as unknown as WASocket, calls, sent }
}

const ffmpegAvailable = await hasFfmpeg()

describe('sendFile extras', () => {
   it('attaches a thumbnail to image sends', async () => {
      const { sock, calls } = fakeSocket()
      await sendFile(sock, CHAT, PNG, 'image.png', 'caption', undefined, { thumbnail: JPEG })

      expect(calls[0]!.content.image).toBe(PNG)
      expect(calls[0]!.content.caption).toBe('caption')
      expect(calls[0]!.content.jpegThumbnail).toBe(JPEG)
   })

   it.skipIf(!ffmpegAvailable)(
      'sends a live photo as a still frame followed by an associated video',
      async () => {
         const video = await runFfmpeg(
            ['-frames:v', '1', '-c:v', 'libx264', '-f', 'matroska'],
            PNG
         )
         const { sock, calls } = fakeSocket()
         const photo = await sendFile(sock, CHAT, video, 'live.mkv', 'live', undefined, {
            photo_live: true
         })

         expect(photo).toBeDefined()
         expect(calls).toHaveLength(2)
         expect(calls[0]!.content.image.subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff]))
         expect(calls[0]!.content.caption).toBe('live')
         expect(calls[1]!.content.video).toBe(video)
         expect(calls[1]!.content.association).toEqual({
            type: 'MOTION_PHOTO',
            parent: photo
         })
      }
   )

   it('rejects photo_live for non-video sources', async () => {
      const { sock } = fakeSocket()
      await expect(
         sendFile(sock, CHAT, PNG, 'image.png', '', undefined, { photo_live: true })
      ).rejects.toMatchObject({ code: 'UNSUPPORTED_MEDIA' })
   })
})
