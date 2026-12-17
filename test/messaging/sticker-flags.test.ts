import type { WASocket } from 'baileys'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
   upload: vi.fn(),
   prepare: vi.fn(async () => ({
      stickerMessage: { url: 'https://x', directPath: '/x' }
   })),
   getUpload: vi.fn()
}))

vi.mock('baileys', async (importOriginal) => {
   const actual = await importOriginal<typeof import('baileys')>()
   return {
      ...actual,
      getWAUploadToServer: mocks.getUpload,
      prepareWAMessageMedia: mocks.prepare
   }
})

const { sendSticker } = await import('../../src/messaging/sticker.js')

const CHAT = '628123@s.whatsapp.net'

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
   const sent: { jid: string; content: any; options: any }[] = []
   const relayed: { jid: string; message: any; options: any }[] = []
   const config = { logger: { level: 'silent' } }
   const sock = {
      ws: { config },
      user: { id: '628123@s.whatsapp.net' },
      refreshMediaConn: vi.fn(),
      sendMessage: vi.fn(async (jid: string, content: any, options: any) => {
         sent.push({ jid, content, options })
         return { key: { remoteJid: jid, id: 'SENT', fromMe: true } }
      }),
      relayMessage: vi.fn(async (jid: string, message: any, options: any) => {
         relayed.push({ jid, message, options })
      })
   }
   return { sock: sock as unknown as WASocket, sent, relayed, config }
}

beforeEach(() => {
   vi.clearAllMocks()
   mocks.getUpload.mockReturnValue(mocks.upload)
})

describe('sendSticker flags', () => {
   it('marks the uploaded sticker as AI generated with meta', async () => {
      const { sock, sent, relayed, config } = fakeSocket()
      await sendSticker(sock, CHAT, minimalWebp(), undefined, { meta: true })

      expect(mocks.getUpload).toHaveBeenCalledWith(config, sock.refreshMediaConn)
      expect(mocks.prepare).toHaveBeenCalledWith(
         { sticker: expect.any(Buffer) },
         expect.objectContaining({ upload: mocks.upload })
      )
      expect(relayed[0]!.message.stickerMessage.isAiSticker).toBe(true)
      expect(relayed[0]!.message.stickerMessage.premium).toBeUndefined()
      expect(sent).toHaveLength(0)
   })

   it('marks the uploaded sticker as premium', async () => {
      const { sock, sent, relayed } = fakeSocket()
      await sendSticker(sock, CHAT, minimalWebp(), undefined, { premium: true })

      expect(relayed[0]!.message.stickerMessage.premium).toBe(1)
      expect(relayed[0]!.message.stickerMessage.isAiSticker).toBeUndefined()
      expect(sent).toHaveLength(0)
   })

   it('keeps using sendMessage with the sticker buffer when no flags are set', async () => {
      const { sock, sent, relayed } = fakeSocket()
      await sendSticker(sock, CHAT, minimalWebp())

      expect(mocks.prepare).not.toHaveBeenCalled()
      expect(relayed).toHaveLength(0)
      expect(sent).toHaveLength(1)
      expect(sent[0]!.content.sticker).toBeInstanceOf(Buffer)
   })

   it('rejects the unsupported lock option', async () => {
      const { sock } = fakeSocket()
      await expect(
         sendSticker(sock, CHAT, minimalWebp(), undefined, { lock: true })
      ).rejects.toMatchObject({ code: 'NOT_SUPPORTED' })
   })
})
