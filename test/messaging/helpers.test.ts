import type { WAMessage, WASocket } from 'baileys'
import { describe, expect, it, vi } from 'vitest'
import {
   addStickerMetadata,
   hasFfmpeg,
   sendFile,
   sendPtv,
   toJpeg
} from '../../src/messaging/media/index.js'
import { sendSticker } from '../../src/messaging/sticker.js'
import { reply, sendMessageModify, sendReact } from '../../src/messaging/text.js'

function fakeSocket() {
   const calls: { jid: string; content: any; options: any }[] = []
   const sock = {
      sendMessage: vi.fn(async (jid: string, content: any, options: any) => {
         calls.push({ jid, content, options })
         return { key: { remoteJid: jid, id: 'SENT', fromMe: true } } as WAMessage
      })
   }
   return { sock: sock as unknown as WASocket, calls }
}

const quoted = {
   key: { remoteJid: '628123@s.whatsapp.net', fromMe: false, id: 'QUOTED' },
   message: { conversation: 'previous' }
} as WAMessage

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01])
const PNG = Buffer.concat([
   Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
   Buffer.from([0x00, 0x00, 0x00, 0x0d]),
   Buffer.from('IHDR'),
   Buffer.alloc(13),
   Buffer.alloc(4)
])
const MP3 = Buffer.from([0x49, 0x44, 0x33, 0x04, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00])

function minimalWebp(payload = Buffer.from('fake')) {
   const chunk = Buffer.alloc(8 + payload.length + (payload.length % 2))
   chunk.write('VP8 ', 0, 'ascii')
   chunk.writeUInt32LE(payload.length, 4)
   payload.copy(chunk, 8)
   const riff = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP'), chunk])
   riff.writeUInt32LE(riff.length - 8, 4)
   return riff
}

function chunk(webp: Buffer, fourcc: string): Buffer | undefined {
   let offset = 12
   while (offset + 8 <= webp.length) {
      const id = webp.subarray(offset, offset + 4).toString('ascii')
      const size = webp.readUInt32LE(offset + 4)
      if (id === fourcc) return webp.subarray(offset + 8, offset + 8 + size)
      offset += 8 + size + (size % 2)
   }
   return undefined
}

function exifChunk(webp: Buffer): Buffer | undefined {
   return chunk(webp, 'EXIF')
}

describe('text helpers', () => {
   it('replies quoting the message', async () => {
      const { sock, calls } = fakeSocket()
      await reply(sock, '628123@s.whatsapp.net', 'pong', quoted)
      expect(calls[0]!.content).toEqual({ text: 'pong' })
      expect(calls[0]!.options.quoted).toBe(quoted)
   })

   it('sends reactions', async () => {
      const { sock, calls } = fakeSocket()
      const key = { remoteJid: '628123@s.whatsapp.net', id: 'X', fromMe: false }
      await sendReact(sock, '628123@s.whatsapp.net', '🔥', key)
      expect(calls[0]!.content).toEqual({ react: { text: '🔥', key } })
   })

   it('sends custom link previews', async () => {
      const { sock, calls } = fakeSocket()
      await sendMessageModify(sock, '628123@s.whatsapp.net', 'look', quoted, {
         title: 'Example',
         url: 'https://example.com',
         thumbnail: JPEG
      })
      expect(calls[0]!.content.text).toBe('look')
      expect(calls[0]!.content.linkPreview).toMatchObject({
         'canonical-url': 'https://example.com',
         'matched-text': 'https://example.com',
         title: 'Example',
         jpegThumbnail: JPEG
      })
   })
})

describe('sendFile', () => {
   it('sends images as image messages', async () => {
      const { sock, calls } = fakeSocket()
      await sendFile(sock, '628123@s.whatsapp.net', PNG, 'image.png', 'caption')
      expect(calls[0]!.content.image).toBe(PNG)
      expect(calls[0]!.content.caption).toBe('caption')
   })

   it('sends audio as audio messages', async () => {
      const { sock, calls } = fakeSocket()
      await sendFile(sock, '628123@s.whatsapp.net', MP3, 'audio.mp3', '', undefined, {
         mimetype: 'audio/mpeg'
      })
      expect(calls[0]!.content.audio).toBe(MP3)
      expect(calls[0]!.content.ptt).toBe(false)
   })

   it('forces documents with a file name', async () => {
      const { sock, calls } = fakeSocket()
      await sendFile(sock, '628123@s.whatsapp.net', PNG, 'photo.png', 'cap', undefined, {
         document: true
      })
      expect(calls[0]!.content.document).toBe(PNG)
      expect(calls[0]!.content.fileName).toBe('photo.png')
      expect(calls[0]!.content.mimetype).toBe('image/png')
   })

   it('falls back to documents for unknown types', async () => {
      const { sock, calls } = fakeSocket()
      await sendFile(sock, '628123@s.whatsapp.net', Buffer.from('plain text'), '', '', undefined, {
         mimetype: 'text/plain'
      })
      expect(calls[0]!.content.document).toBeTruthy()
      expect(calls[0]!.content.fileName).toBe('file.bin')
   })
})

describe('sendPtv', () => {
   it('rejects non-video sources', async () => {
      const { sock } = fakeSocket()
      await expect(sendPtv(sock, '628123@s.whatsapp.net', PNG)).rejects.toMatchObject({
         code: 'UNSUPPORTED_MEDIA'
      })
   })
})

describe('sticker metadata', () => {
   it('injects a readable EXIF chunk', () => {
      const webp = minimalWebp()
      const output = addStickerMetadata(webp, {
         'sticker-pack-name': 'My Pack',
         'sticker-pack-publisher': 'Me'
      })
      expect(output.subarray(0, 4).toString()).toBe('RIFF')
      expect(output.readUInt32LE(4)).toBe(output.length - 8)
      const vp8x = chunk(output, 'VP8X')
      expect(vp8x).toBeDefined()
      expect(vp8x![0]! & 0x08).toBe(0x08) // EXIF flag
      const exif = exifChunk(output)
      expect(exif).toBeDefined()
      const count = exif!.readUInt32LE(14)
      const json = JSON.parse(exif!.subarray(22, 22 + count).toString('utf-8'))
      expect(json['sticker-pack-name']).toBe('My Pack')
      expect(json['sticker-pack-publisher']).toBe('Me')
      expect(json.emojis).toEqual(['🤖'])
      expect(json['sticker-pack-id']).toBeTruthy()
   })

   it('rejects non-webp input', () => {
      expect(() => addStickerMetadata(PNG, {})).toThrow(/webp/)
   })

   it('sendSticker embeds metadata without re-encoding webp', async () => {
      const { sock, calls } = fakeSocket()
      await sendSticker(sock, '628123@s.whatsapp.net', minimalWebp(), quoted, {
         packname: 'Pack',
         author: 'Author'
      })
      const sticker = calls[0]!.content.sticker as Buffer
      expect(exifChunk(sticker)).toBeDefined()
      expect(calls[0]!.options.quoted).toBe(quoted)
   })
})

describe('ffmpeg pipeline', () => {
   it('throws NO_FFMPEG when ffmpeg is missing', async () => {
      if (await hasFfmpeg()) return
      await expect(toJpeg(PNG)).rejects.toMatchObject({ code: 'NO_FFMPEG' })
   })
})
