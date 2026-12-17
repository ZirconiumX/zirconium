import { describe, expect, it, vi } from 'vitest'
import type { WAMessage, WASocket } from 'baileys'
import { groupStatus } from '../../src/messaging/group.js'

const PNG = Buffer.concat([
   Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
   Buffer.from([0x00, 0x00, 0x00, 0x0d]),
   Buffer.from('IHDR'),
   Buffer.alloc(13),
   Buffer.alloc(4)
])

function fakeSocket() {
   const sent: { jid: string, content: any, options: any }[] = []
   const relayed: { jid: string, message: any, options: any }[] = []
   const sock = {
      user: { id: '628111:1@s.whatsapp.net' },
      sendMessage: vi.fn(async (jid: string, content: any, options: any) => {
         sent.push({ jid, content, options })
         return { key: { remoteJid: jid, id: 'SENT', fromMe: true } } as WAMessage
      }),
      relayMessage: vi.fn(async (jid: string, message: any, options: any) => {
         relayed.push({ jid, message, options })
         return 'ACK'
      })
   }
   return { sock: sock as unknown as WASocket, sent, relayed }
}

describe('groupStatus', () => {
   it('relays text posts with background, text color and font', async () => {
      const { sock, relayed } = fakeSocket()
      await groupStatus(sock, '123@g.us', {
         text: 'Hi!',
         background: '#FF0000',
         color: '#222222',
         font: 6
      })
      const inner = relayed[0]!.message.groupStatusMessageV2.message.extendedTextMessage
      expect(inner.text).toBe('Hi!')
      expect(inner.backgroundArgb).toBe(0xffff0000)
      expect(inner.textArgb).toBe(0xff222222)
      expect(inner.font).toBe(6)
      expect(relayed[0]!.options.groupStatus).toBe(true)
   })

   it('sends image media through sendMessage with groupStatus', async () => {
      const { sock, sent } = fakeSocket()
      await groupStatus(sock, '123@g.us', { media: PNG, caption: 'pic' })
      expect(sent[0]!.content.image).toBe(PNG)
      expect(sent[0]!.content.caption).toBe('pic')
      expect(sent[0]!.options.groupStatus).toBe(true)
   })

   it('adds a close friends audience to text posts', async () => {
      const { sock, relayed } = fakeSocket()
      await groupStatus(
         sock,
         '123@g.us',
         { text: 'Hi!' },
         { private: { name: 'Inner circle', emoji: '🔥' } }
      )
      const context = relayed[0]!.message.groupStatusMessageV2.message.extendedTextMessage
         .contextInfo
      expect(context).toMatchObject({
         isGroupStatus: true,
         statusAudienceMetadata: {
            audienceType: 1, // CLOSE_FRIENDS
            listName: 'Inner circle',
            listEmoji: '🔥'
         }
      })
   })

   it('adds a close friends audience to media posts', async () => {
      const { sock, sent } = fakeSocket()
      await groupStatus(
         sock,
         '123@g.us',
         { media: PNG, caption: 'pic' },
         { private: { name: 'Inner circle' } }
      )
      expect(sent[0]!.content.contextInfo.statusAudienceMetadata).toMatchObject({
         audienceType: 1,
         listName: 'Inner circle'
      })
   })
})
