import { createHash } from 'node:crypto'
import type { WAMessage, WASocket } from 'baileys'
import { describe, expect, it, vi } from 'vitest'
import { sendPoll } from '../../src/messaging/poll.js'

const JID = '628123@s.whatsapp.net'

const PNG = Buffer.concat([
   Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
   Buffer.from([0x00, 0x00, 0x00, 0x0d]),
   Buffer.from('IHDR'),
   Buffer.alloc(13),
   Buffer.alloc(4)
])

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01])

const quoted = {
   key: { remoteJid: JID, fromMe: false, id: 'QUOTED' },
   message: { conversation: 'previous' }
} as WAMessage

function fakeSocket(pollKey = { remoteJid: JID, id: 'POLL', fromMe: true }) {
   const sent: { jid: string; content: any; options: any }[] = []
   const sock = {
      sendMessage: vi.fn(async (jid: string, content: any, options: any) => {
         sent.push({ jid, content, options })
         return { key: pollKey } as WAMessage
      })
   }
   return { sock: sock as unknown as WASocket, sent, pollKey }
}

function sha256(value: Buffer): Buffer {
   return createHash('sha256').update(value).digest()
}

describe('sendPoll with image options', () => {
   it('sends an image poll with hashes and attaches each option image', async () => {
      const { sock, sent, pollKey } = fakeSocket()
      const result = await sendPoll(sock, JID, 'Pick', {
         options: [{ name: 'Cat', image: PNG }, 'Dog', { name: 'Bird', image: JPEG }]
      })

      expect(result!.key).toEqual(pollKey)
      expect(sent[0]!.content.poll).toMatchObject({
         name: 'Pick',
         values: ['Cat', 'Dog', 'Bird'],
         selectableCount: 1,
         contentType: 'IMAGE'
      })
      expect(sent[0]!.content.poll.optionImageHashes).toEqual([
         sha256(PNG),
         sha256(Buffer.alloc(0)),
         sha256(JPEG)
      ])

      expect(sent).toHaveLength(3)
      expect(sent[1]!.content).toMatchObject({
         image: PNG,
         caption: 'Cat',
         association: { type: 'MEDIA_POLL', parent: pollKey }
      })
      expect(sent[2]!.content).toMatchObject({
         image: JPEG,
         caption: 'Bird',
         association: { type: 'MEDIA_POLL', parent: pollKey }
      })
   })

   it('quotes the poll but not the attached images', async () => {
      const { sock, sent } = fakeSocket()
      await sendPoll(
         sock,
         JID,
         'Pick',
         { options: [{ name: 'Cat', image: PNG }, 'Dog'], multiselect: true },
         quoted
      )

      expect(sent[0]!.options.quoted).toBe(quoted)
      expect(sent[0]!.content.poll.selectableCount).toBe(2)
      expect(sent[1]!.options).toBeUndefined()
   })

   it('does not attach images when the poll was not sent', async () => {
      const sent: any[] = []
      const sock = {
         sendMessage: vi.fn(async (jid: string, content: any, options: any) => {
            sent.push({ jid, content, options })
            return undefined
         })
      } as unknown as WASocket

      const result = await sendPoll(sock, JID, 'Pick', {
         options: [{ name: 'Cat', image: PNG }]
      })

      expect(result).toBeUndefined()
      expect(sent).toHaveLength(1)
   })
})
