import type { WAMessage, WASocket } from 'baileys'
import { describe, expect, it, vi } from 'vitest'
import { sendAlbumMessage } from '../../src/messaging/media/index.js'
import { sendSticker } from '../../src/messaging/sticker.js'

const CHAT = '628123@s.whatsapp.net'

const PNG = Buffer.concat([
   Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
   Buffer.from([0x00, 0x00, 0x00, 0x0d]),
   Buffer.from('IHDR'),
   Buffer.alloc(13),
   Buffer.alloc(4)
])
const MP4 = Buffer.concat([
   Buffer.from([0x00, 0x00, 0x00, 0x18]),
   Buffer.from('ftypisom'),
   Buffer.from([0x00, 0x00, 0x02, 0x00]),
   Buffer.from('isomiso2mp41')
])

function minimalWebp(payload = Buffer.from('fake')) {
   const chunk = Buffer.alloc(8 + payload.length + (payload.length % 2))
   chunk.write('VP8 ', 0, 'ascii')
   chunk.writeUInt32LE(payload.length, 4)
   payload.copy(chunk, 8)
   const riff = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP'), chunk])
   riff.writeUInt32LE(riff.length - 8, 4)
   return riff
}

function fakeSocket() {
   const calls: { jid: string; content: any; options: any }[] = []
   const sock = {
      sendMessage: vi.fn(async (jid: string, content: any, options: any) => {
         calls.push({ jid, content, options })
         return { key: { remoteJid: jid, id: `SENT-${calls.length}`, fromMe: true } } as WAMessage
      })
   }
   return { sock: sock as unknown as WASocket, calls }
}

describe('sendAlbumMessage', () => {
   it('sends the album parent first, then associates each child with it', async () => {
      const { sock, calls } = fakeSocket()
      const album = await sendAlbumMessage(sock, CHAT, [
         { url: PNG, caption: 'photo' },
         { url: MP4, caption: 'clip' }
      ])

      expect(calls).toHaveLength(3)
      expect(calls[0]!.content).toEqual({ album: { expectedImageCount: 1, expectedVideoCount: 1 } })
      expect(calls[0]!.options).toEqual({})
      expect(album).toBeDefined()

      expect(calls[1]!.content.image).toBe(PNG)
      expect(calls[1]!.content.caption).toBe('photo')
      expect(calls[1]!.content.association).toEqual({ type: 'MEDIA_ALBUM', parent: album })
      expect(calls[1]!.options).toBeUndefined()

      expect(calls[2]!.content.video).toBe(MP4)
      expect(calls[2]!.content.caption).toBe('clip')
      expect(calls[2]!.content.association).toEqual({ type: 'MEDIA_ALBUM', parent: album })
   })

   it('honours an explicit item type over the detected mime type', async () => {
      const { sock, calls } = fakeSocket()
      await sendAlbumMessage(sock, CHAT, [{ url: PNG, type: 'video' }])

      expect(calls[0]!.content.album).toEqual({ expectedImageCount: 0, expectedVideoCount: 1 })
      expect(calls[1]!.content.video).toBe(PNG)
      expect(calls[1]!.content.image).toBeUndefined()
   })

   it('quotes the album parent only', async () => {
      const { sock, calls } = fakeSocket()
      const quoted = {
         key: { remoteJid: CHAT, fromMe: false, id: 'QUOTED' },
         message: { conversation: 'previous' }
      } as WAMessage
      await sendAlbumMessage(sock, CHAT, [{ url: PNG }], quoted)

      expect(calls[0]!.options.quoted).toBe(quoted)
      expect(calls[1]!.options).toBeUndefined()
   })
})

describe('sendSticker sound', () => {
   it('passes the resolved sound buffer in the sticker content', async () => {
      const { sock, calls } = fakeSocket()
      const sound = Buffer.from('OggS fake opus sound')
      await sendSticker(sock, CHAT, minimalWebp(), undefined, { sound })

      expect(calls[0]!.content.sticker).toBeInstanceOf(Buffer)
      expect(calls[0]!.content.sound).toBe(sound)
   })
})
