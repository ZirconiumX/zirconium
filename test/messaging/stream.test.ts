import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { WAMessage, WASocket } from 'baileys'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { sendFile } from '../../src/messaging/media/index.js'

const CHAT = '628123@s.whatsapp.net'

// A valid 1x1 transparent PNG (signature + IHDR), enough for file-type detection.
const PNG = Buffer.from(
   'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
   'base64'
)

// A JPEG header, enough for mime detection without invoking ffmpeg.
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01])

let directory: string
let pngPath: string

beforeAll(async () => {
   directory = await mkdtemp(join(tmpdir(), 'zirconium-stream-'))
   pngPath = join(directory, 'image.png')
   await writeFile(pngPath, PNG)
})

afterAll(async () => {
   await rm(directory, { recursive: true, force: true })
})

function fakeSocket() {
   const calls: { jid: string; content: any; options: any }[] = []
   const sock = {
      sendMessage: vi.fn(async (jid: string, content: any, options: any) => {
         calls.push({ jid, content, options })
         return {
            key: { remoteJid: jid, id: `SENT-${calls.length}`, fromMe: true }
         } as WAMessage
      })
   }
   return { sock: sock as unknown as WASocket, calls }
}

describe('sendFile streaming', () => {
   it('streams a path source as a URL and detects the mime type', async () => {
      const { sock, calls } = fakeSocket()
      await sendFile(sock, CHAT, pngPath, 'image.png', 'caption', undefined, { stream: true })

      expect(calls).toHaveLength(1)
      expect(calls[0]!.content.image).toEqual({ url: pngPath })
   })

   it('buffers the same path source without the stream option', async () => {
      const { sock, calls } = fakeSocket()
      await sendFile(sock, CHAT, pngPath, 'image.png', 'caption')

      expect(calls).toHaveLength(1)
      expect(Buffer.isBuffer(calls[0]!.content.image)).toBe(true)
      expect(calls[0]!.content.image).toEqual(PNG)
   })

   it('falls back to a Buffer when a thumbnail conversion is requested', async () => {
      const { sock, calls } = fakeSocket()
      await sendFile(sock, CHAT, pngPath, 'image.png', 'caption', undefined, {
         stream: true,
         thumbnail: JPEG
      })

      expect(calls).toHaveLength(1)
      expect(Buffer.isBuffer(calls[0]!.content.image)).toBe(true)
      expect(calls[0]!.content.image).toEqual(PNG)
      expect(calls[0]!.content.jpegThumbnail).toEqual(JPEG)
   })
})
