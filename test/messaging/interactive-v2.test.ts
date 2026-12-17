import type { WAMessage, WASocket } from 'baileys'
import { describe, expect, it, vi } from 'vitest'
import { sendIAMessage } from '../../src/messaging/interactive/buttons.js'
import type { RawButton } from '../../src/messaging/interactive/shared.js'

const JID = '628123@s.whatsapp.net'

const PNG = Buffer.concat([
   Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
   Buffer.from([0x00, 0x00, 0x00, 0x0d]),
   Buffer.from('IHDR'),
   Buffer.alloc(13),
   Buffer.alloc(4)
])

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

function quickReply(index: number): RawButton {
   return { name: 'quick_reply', text: `Quick ${index}`, params: { id: `q${index}` } }
}

describe('sendIAMessage v2 rendering', () => {
   it('sets nativeFlow.messageVersion to 2 when v2 is true', async () => {
      const { sock, calls } = fakeSocket()
      await sendIAMessage(sock, JID, [quickReply(0)], undefined, { v2: true })
      expect(calls).toHaveLength(1)
      expect(calls[0].content.interactive.nativeFlow.messageVersion).toBe(2)
   })

   it('leaves messageVersion undefined without v2', async () => {
      const { sock, calls } = fakeSocket()
      await sendIAMessage(sock, JID, [quickReply(0)])
      expect(calls).toHaveLength(1)
      expect(calls[0].content.interactive.nativeFlow.messageVersion).toBeUndefined()
   })

   it('keeps the media header when v2 is true', async () => {
      const { sock, calls } = fakeSocket()
      await sendIAMessage(sock, JID, [quickReply(0)], undefined, {
         v2: true,
         header: 'Header',
         media: PNG
      })
      expect(calls).toHaveLength(1)
      const interactive = calls[0].content.interactive
      expect(interactive.nativeFlow.messageVersion).toBe(2)
      expect(interactive.header.title).toBe('Header')
      expect(Buffer.isBuffer(interactive.header.image)).toBe(true)
   })
})
