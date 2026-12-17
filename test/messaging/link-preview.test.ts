import type { WASocket } from 'baileys'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
   upload: vi.fn(),
   prepare: vi.fn(async () => ({ imageMessage: { url: 'https://thumb' } })),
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

const { sendMessageModify } = await import('../../src/messaging/text.js')

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01])

function fakeSocket() {
   const sent: { jid: string; content: any; options: any }[] = []
   const config = { logger: { level: 'silent' } }
   const sock = {
      ws: { config },
      refreshMediaConn: vi.fn(),
      sendMessage: vi.fn(async (jid: string, content: any, options: any) => {
         sent.push({ jid, content, options })
         return { key: { remoteJid: jid, id: 'SENT', fromMe: true } }
      })
   }
   return { sock: sock as unknown as WASocket, sent, config }
}

beforeEach(() => {
   vi.clearAllMocks()
   mocks.getUpload.mockReturnValue(mocks.upload)
})

describe('sendMessageModify thumbnails', () => {
   it('sends the inline thumbnail by default', async () => {
      const { sock, sent } = fakeSocket()
      await sendMessageModify(sock, 'chat', 'look', undefined, {
         title: 'Example',
         url: 'https://example.com',
         thumbnail: JPEG
      })
      expect(sent[0]!.content.linkPreview.jpegThumbnail).toBe(JPEG)
      expect(sent[0]!.content.linkPreview.highQualityThumbnail).toBeUndefined()
      expect(mocks.prepare).not.toHaveBeenCalled()
   })

   it('uploads a high quality thumbnail with largeThumb', async () => {
      const { sock, sent, config } = fakeSocket()
      await sendMessageModify(sock, 'chat', 'look', undefined, {
         title: 'Example',
         url: 'https://example.com',
         thumbnail: JPEG,
         largeThumb: true
      })
      expect(mocks.getUpload).toHaveBeenCalledWith(config, sock.refreshMediaConn)
      expect(mocks.prepare).toHaveBeenCalledWith(
         { image: JPEG },
         expect.objectContaining({ upload: mocks.upload })
      )
      expect(sent[0]!.content.linkPreview.highQualityThumbnail).toEqual({
         url: 'https://thumb'
      })
   })

   it('renders an external ad reply when ads is set', async () => {
      const { sock, sent } = fakeSocket()
      await sendMessageModify(sock, 'chat', 'look', undefined, {
         title: 'Example',
         url: 'https://example.com',
         thumbnail: JPEG,
         ads: false,
         largeThumb: true
      })
      expect(sent[0]!.content.linkPreview).toBeUndefined()
      expect(sent[0]!.content.contextInfo.externalAdReply).toMatchObject({
         title: 'Example',
         body: 'look',
         sourceUrl: 'https://example.com',
         thumbnail: JPEG,
         renderLargerThumbnail: true,
         showAdAttribution: false
      })
      expect(mocks.prepare).not.toHaveBeenCalled()
   })

   it('honors type preview-link over ads', async () => {
      const { sock, sent } = fakeSocket()
      await sendMessageModify(sock, 'chat', 'look', undefined, {
         title: 'Example',
         url: 'https://example.com',
         thumbnail: JPEG,
         ads: true,
         type: 'preview-link'
      })
      expect(sent[0]!.content.linkPreview).toBeTruthy()
      expect(sent[0]!.content.contextInfo).toBeUndefined()
   })

   it('rejects unsupported ratio and icon options', async () => {
      const { sock } = fakeSocket()
      await expect(
         sendMessageModify(sock, 'chat', 'look', undefined, { ratio: 'landscape' })
      ).rejects.toMatchObject({ code: 'NOT_SUPPORTED' })
      await expect(
         sendMessageModify(sock, 'chat', 'look', undefined, { icon: 'https://icon' })
      ).rejects.toMatchObject({ code: 'NOT_SUPPORTED' })
   })
})
